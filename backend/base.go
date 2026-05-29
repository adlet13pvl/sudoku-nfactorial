// Package base — публичный эндпоинт AI-коуча для страницы /sudoku.
// Архитектура: ВСЯ математика на бэке (решение известно), AI только пишет
// русский текст-объяснение под нужный режим. Это исключает галлюцинации.
//
// Модуль временный, под конкурс nFactorial. Удаляется одним коммитом:
// rm -rf internal/sudoku/ + 2 строки из app/app.go.
package base

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"speca/config"
	"strings"
	"sync"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v3"
	"github.com/sirupsen/logrus"
)

type Base struct {
	cfg      *config.Config
	validate *validator.Validate
	logger   *logrus.Logger
	store    *Store

	mu      sync.Mutex
	buckets map[string]*bucket
}

type bucket struct {
	tokens  int
	resetAt time.Time
}

func New(validate *validator.Validate, cfg *config.Config, logger *logrus.Logger) *Base {
	return &Base{
		cfg:      cfg,
		validate: validate,
		logger:   logger,
		store:    NewStore("./storage"),
		buckets:  make(map[string]*bucket),
	}
}

func (h *Base) Handlers(app *fiber.App) {
	api := app.Group("/api/sudoku")
	api.Post("/coach", h.Coach)
	api.Post("/register", h.Register)
	api.Post("/login", h.Login)
	api.Post("/logout", h.Logout)
	api.Get("/me", h.Me)
	api.Post("/progress", h.SaveProgress)
	api.Post("/profile", h.UpdateProfile)
	api.Get("/leaderboard", h.Leaderboard)
}

type coachRequest struct {
	Board      string `json:"board" validate:"required,len=81"`
	Solution   string `json:"solution" validate:"required,len=81"`
	Row        int    `json:"row" validate:"min=0,max=8"`
	Col        int    `json:"col" validate:"min=0,max=8"`
	Mode       string `json:"mode" validate:"required,oneof=explain direction notes mistake technique strategy"`
	Difficulty string `json:"difficulty,omitempty"`
	GameMode   string `json:"gameMode,omitempty"`  // normal | memory | minesweeper | math
	Skin       string `json:"skin,omitempty"`      // digits | food
}

// gameModeContext возвращает дополнительный контекст для AI о текущем игровом режиме.
func gameModeContext(r coachRequest) string {
	var parts []string
	if r.Skin == "food" {
		parts = append(parts, "Игрок использует скин «Еда» — цифры заменены едой: 1=🍎 2=🍌 3=🍇 4=🍒 5=🍋 6=🥕 7=🍑 8=🍓 9=🌽. ОБЯЗАТЕЛЬНО используй только эмодзи вместо цифр — никогда не пиши цифры отдельно. Например: «Поставь сюда 🍒» вместо «Поставь 4».")
	}
	switch r.GameMode {
	case "math":
		parts = append(parts, "Режим «Математика»: цифры показаны как математические формулы (например 4=2², 9=3², 8=2³). Когда называешь цифру — можешь добавить пример формулы.")
	case "minesweeper":
		parts = append(parts, "Режим «Сапёр»: неверный ход вызывает взрыв 💥 и цифра стирается автоматически. В совете предупреди быть внимательным — цена ошибки высока.")
	case "memory":
		parts = append(parts, "Режим «Память»: часть цифр на доске периодически блюрится, игрок должен их запоминать. Если уместно — подбодри, что это нормально.")
	}
	if len(parts) == 0 {
		return ""
	}
	return "\n\nКонтекст режима: " + strings.Join(parts, " ")
}

type visualHint struct {
	Text         string    `json:"text"`
	FocusRow     int       `json:"focusRow"`
	FocusCol     int       `json:"focusCol"`
	HighlightRow int       `json:"highlightRow"`
	HighlightCol int       `json:"highlightCol"`
	HighlightBox int       `json:"highlightBox"`
	Blockers     []blocker `json:"blockers"`
	AnswerValue  int       `json:"answerValue"`
	Technique    string    `json:"technique"`
	PencilMarks  []int     `json:"pencilMarks,omitempty"` // для режима notes
	HideAnswer   bool      `json:"hideAnswer,omitempty"`  // для режима direction
}

type blocker struct {
	Row    int    `json:"row"`
	Col    int    `json:"col"`
	Value  int    `json:"value"`
	Reason string `json:"reason"`
}

type coachResponse struct {
	Hint visualHint `json:"hint"`
}

func (h *Base) Coach(c fiber.Ctx) error {
	if strings.TrimSpace(h.cfg.ChatGPT.SudokuKey) == "" {
		return fiber.NewError(fiber.StatusServiceUnavailable, "Sudoku AI coach is not configured")
	}
	if !h.allow(c.IP()) {
		return fiber.NewError(fiber.StatusTooManyRequests, "Slow down — try again in a minute")
	}

	var body coachRequest
	if err := json.Unmarshal(c.Body(), &body); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "invalid JSON")
	}
	if err := h.validate.Struct(&body); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, err.Error())
	}

	var hint visualHint
	var err error

	switch body.Mode {
	case "explain":
		hint, err = h.modeExplain(body)
	case "direction":
		hint, err = h.modeDirection(body)
	case "notes":
		hint, err = h.modeNotes(body)
	case "mistake":
		hint, err = h.modeMistake(body)
	case "technique":
		hint, err = h.modeTechnique(body)
	case "strategy":
		hint, err = h.modeStrategy(body)
	default:
		return fiber.NewError(fiber.StatusBadRequest, "unknown mode")
	}

	if err != nil {
		h.logger.WithError(err).WithField("mode", body.Mode).Warn("sudoku coach: mode handler failed")
		return fiber.NewError(fiber.StatusBadGateway, err.Error())
	}

	return c.JSON(coachResponse{Hint: hint})
}

// ──────────────── MODE: explain ────────────────
// Объясняет почему в выбранной клетке стоит конкретная цифра.
func (h *Base) modeExplain(r coachRequest) (visualHint, error) {
	focus := r.Row*9 + r.Col
	if r.Board[focus] != '0' && r.Board[focus] != '.' {
		return visualHint{}, fmt.Errorf("выбери пустую клетку для объяснения")
	}
	answer := int(r.Solution[focus] - '0')
	if answer < 1 || answer > 9 {
		return visualHint{}, fmt.Errorf("invalid solution at focus")
	}

	boxIdx := (r.Row/3)*3 + r.Col/3
	rowD := digitsInRow(r.Board, r.Row)
	colD := digitsInCol(r.Board, r.Col)
	boxD := digitsInBox(r.Board, boxIdx)
	blockers := computeBlockers(r.Board, r.Row, r.Col, boxIdx)

	prompt := fmt.Sprintf(`Игрок выбрал клетку (строка %d, колонка %d). Правильная цифра здесь: %d.
В строке уже стоят: %s. В колонке: %s. В квадрате: %s.
Объясни в 2-3 предложениях почему именно %d. Ссылайся на конкретные цифры контекста. До 60 слов.%s`,
		r.Row+1, r.Col+1, answer,
		formatDigits(rowD), formatDigits(colD), formatDigits(boxD),
		answer, gameModeContext(r),
	)

	text, err := h.askAI(promptSystemBase, prompt)
	if err != nil {
		text = fmt.Sprintf("В клетке (%d, %d) должно стоять %d.", r.Row+1, r.Col+1, answer)
	}

	return visualHint{
		Text: text, FocusRow: r.Row, FocusCol: r.Col,
		HighlightRow: r.Row, HighlightCol: r.Col, HighlightBox: boxIdx,
		Blockers: blockers, AnswerValue: answer,
	}, nil
}

// ──────────────── MODE: direction ────────────────
// Подсказывает направление БЕЗ выдачи ответа.
// Находит лёгкое место (naked single), подсвечивает строку/колонку/квадрат,
// AI задаёт наводящий вопрос.
func (h *Base) modeDirection(r coachRequest) (visualHint, error) {
	cell, value, technique := findEasySpot(r.Board, r.Solution)
	if cell < 0 {
		// нет «лёгких» мест — пробуем найти любую пустую с одним кандидатом
		return visualHint{}, fmt.Errorf("сейчас нет очевидных подсказок — попробуй проверить ошибки")
	}
	row, col := cell/9, cell%9
	box := (row/3)*3 + col/3

	prompt := fmt.Sprintf(`Не выдавай ответ! Дай игроку наводящий вопрос для клетки (%d, %d).
Используй технику «%s», но НЕ называй цифру. Заверни в форму вопроса. До 50 слов на русском.
Пример формы: «Посмотри на строку 5 — какая цифра может стоять только в одном месте?»%s`,
		row+1, col+1, technique, gameModeContext(r))

	text, err := h.askAI(promptSystemBase, prompt)
	if err != nil {
		text = fmt.Sprintf("Посмотри внимательно на строку %d и колонку %d — там можно поставить одну цифру.", row+1, col+1)
	}

	_ = value // знаем но не используем
	return visualHint{
		Text: text, FocusRow: row, FocusCol: col,
		HighlightRow: row, HighlightCol: col, HighlightBox: box,
		Blockers:    computeBlockers(r.Board, row, col, box),
		AnswerValue: -1, // не показываем
		Technique:   technique,
		HideAnswer:  true,
	}, nil
}

// ──────────────── MODE: notes ────────────────
// Возвращает валидных кандидатов для выбранной клетки.
// Фронт автоматически ставит их как pencil marks.
func (h *Base) modeNotes(r coachRequest) (visualHint, error) {
	focus := r.Row*9 + r.Col
	if r.Board[focus] != '0' && r.Board[focus] != '.' {
		return visualHint{}, fmt.Errorf("выбери пустую клетку для заметок")
	}
	candidates := validCandidates(r.Board, r.Row, r.Col)
	if len(candidates) == 0 {
		return visualHint{}, fmt.Errorf("в этой клетке нет валидных цифр — проверь ошибки")
	}
	boxIdx := (r.Row/3)*3 + r.Col/3

	prompt := fmt.Sprintf(`В клетке (%d, %d) валидны только цифры: %s.
В строке %d уже стоят: %s. В колонке %d: %s. В квадрате: %s.
Объясни в 2 предложениях почему именно эти цифры подходят. На русском, до 50 слов.%s`,
		r.Row+1, r.Col+1, formatDigits(candidates),
		r.Row+1, formatDigits(digitsInRow(r.Board, r.Row)),
		r.Col+1, formatDigits(digitsInCol(r.Board, r.Col)),
		formatDigits(digitsInBox(r.Board, boxIdx)),
		gameModeContext(r),
	)

	text, err := h.askAI(promptSystemBase, prompt)
	if err != nil {
		text = fmt.Sprintf("В клетку (%d, %d) подходят цифры: %s. Поставлю их как заметки.", r.Row+1, r.Col+1, formatDigits(candidates))
	}

	return visualHint{
		Text: text, FocusRow: r.Row, FocusCol: r.Col,
		HighlightRow: r.Row, HighlightCol: r.Col, HighlightBox: boxIdx,
		Blockers:    computeBlockers(r.Board, r.Row, r.Col, boxIdx),
		PencilMarks: candidates,
		AnswerValue: -1,
	}, nil
}

// ──────────────── MODE: mistake ────────────────
// Находит первую ошибочную клетку, объясняет конфликт.
func (h *Base) modeMistake(r coachRequest) (visualHint, error) {
	target := -1
	for i := 0; i < 81; i++ {
		if r.Board[i] != '0' && r.Board[i] != '.' && r.Board[i] != r.Solution[i] {
			target = i
			break
		}
	}
	if target < 0 {
		return visualHint{}, fmt.Errorf("ошибок не найдено — у тебя всё правильно!")
	}
	row, col := target/9, target%9
	box := (row/3)*3 + col/3
	wrongValue := int(r.Board[target] - '0')
	correctValue := int(r.Solution[target] - '0')

	// найдём какая клетка-конфликт делает wrongValue невозможным
	conflictBlockers := findConflictForDigit(r.Board, row, col, wrongValue)

	prompt := fmt.Sprintf(`Игрок ошибся: поставил %d в клетку (%d, %d), но правильная цифра %d.
Объясни доброжелательно в 2 предложениях почему %d не подходит (какая клетка-конфликт мешает).
На русском, до 50 слов. Не нравоучительно — как друг.%s`,
		wrongValue, row+1, col+1, correctValue, wrongValue, gameModeContext(r))

	text, err := h.askAI(promptSystemBase, prompt)
	if err != nil {
		text = fmt.Sprintf("Цифра %d в клетке (%d, %d) не подходит. Правильная — %d.", wrongValue, row+1, col+1, correctValue)
	}

	return visualHint{
		Text: text, FocusRow: row, FocusCol: col,
		HighlightRow: row, HighlightCol: col, HighlightBox: box,
		Blockers:    conflictBlockers,
		AnswerValue: correctValue,
		Technique:   fmt.Sprintf("Ошибка: %d → %d", wrongValue, correctValue),
	}, nil
}

// ──────────────── MODE: technique ────────────────
// Находит технику применимую к доске: Naked Single или Hidden Single.
func (h *Base) modeTechnique(r coachRequest) (visualHint, error) {
	cell, value, technique := findEasySpot(r.Board, r.Solution)
	if cell < 0 {
		return visualHint{}, fmt.Errorf("базовые техники тут не сработают — попробуй продвинутые в Pro")
	}
	row, col := cell/9, cell%9
	box := (row/3)*3 + col/3

	prompt := fmt.Sprintf(`Нашлась техника «%s» в клетке (%d, %d), цифра %d.
Объясни ученику что такое «%s» в 2-3 предложениях, и почему она тут срабатывает.
На русском, до 70 слов.%s`,
		technique, row+1, col+1, value, technique, gameModeContext(r))

	text, err := h.askAI(promptSystemBase, prompt)
	if err != nil {
		text = fmt.Sprintf("В клетке (%d, %d) работает техника «%s» — здесь стоит цифра %d.", row+1, col+1, technique, value)
	}

	return visualHint{
		Text: text, FocusRow: row, FocusCol: col,
		HighlightRow: row, HighlightCol: col, HighlightBox: box,
		Blockers:    computeBlockers(r.Board, row, col, box),
		AnswerValue: value,
		Technique:   technique,
	}, nil
}

// ──────────────── MODE: strategy ────────────────
// Анализирует «самое заполненное» направление и советует с него начать.
func (h *Base) modeStrategy(r coachRequest) (visualHint, error) {
	bestRow, bestRowFill := bestUnit("row", r.Board)
	bestCol, bestColFill := bestUnit("col", r.Board)
	bestBox, bestBoxFill := bestUnit("box", r.Board)

	// выбираем наиболее заполненный
	var bestKind string
	var bestIdx, bestFill int
	if bestRowFill >= bestColFill && bestRowFill >= bestBoxFill {
		bestKind, bestIdx, bestFill = "row", bestRow, bestRowFill
	} else if bestColFill >= bestBoxFill {
		bestKind, bestIdx, bestFill = "col", bestCol, bestColFill
	} else {
		bestKind, bestIdx, bestFill = "box", bestBox, bestBoxFill
	}

	highlightRow, highlightCol, highlightBox := -1, -1, -1
	switch bestKind {
	case "row":
		highlightRow = bestIdx
	case "col":
		highlightCol = bestIdx
	case "box":
		highlightBox = bestIdx
	}

	prompt := fmt.Sprintf(`Дай стратегический совет игроку. Самое выгодное направление — %s %d, там %d из 9 уже заполнено.
В 2-3 предложениях посоветуй с чего начать. На русском, до 60 слов. Дружелюбно.%s`,
		bestKind, bestIdx+1, bestFill, gameModeContext(r))

	text, err := h.askAI(promptSystemBase, prompt)
	if err != nil {
		text = fmt.Sprintf("Лучшее направление сейчас — это %s %d, там осталось всего %d клеток.", bestKind, bestIdx+1, 9-bestFill)
	}

	return visualHint{
		Text: text, FocusRow: -1, FocusCol: -1,
		HighlightRow: highlightRow, HighlightCol: highlightCol, HighlightBox: highlightBox,
		AnswerValue: -1,
		Technique:   "Стратегия",
	}, nil
}

// ──────────────── ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ────────────────

// validCandidates — цифры 1..9 которые можно поставить в клетку без нарушения правил.
func validCandidates(board string, row, col int) []int {
	rowD := digitsInRow(board, row)
	colD := digitsInCol(board, col)
	boxD := digitsInBox(board, (row/3)*3+col/3)
	used := make(map[int]bool)
	for _, n := range rowD {
		used[n] = true
	}
	for _, n := range colD {
		used[n] = true
	}
	for _, n := range boxD {
		used[n] = true
	}
	var out []int
	for n := 1; n <= 9; n++ {
		if !used[n] {
			out = append(out, n)
		}
	}
	return out
}

// findEasySpot — ищет клетку решаемую базовыми техниками.
// Сначала Naked Single, потом Hidden Single.
func findEasySpot(board, solution string) (cell int, value int, technique string) {
	// Naked Single: пустая клетка с одним кандидатом.
	for i := 0; i < 81; i++ {
		if board[i] != '0' && board[i] != '.' {
			continue
		}
		row, col := i/9, i%9
		cands := validCandidates(board, row, col)
		if len(cands) == 1 {
			return i, cands[0], "Naked Single"
		}
	}

	// Hidden Single: в строке/колонке/квадрате цифра помещается только в одну клетку.
	// row
	for r := 0; r < 9; r++ {
		for n := 1; n <= 9; n++ {
			possible := -1
			count := 0
			for c := 0; c < 9; c++ {
				idx := r*9 + c
				if board[idx] != '0' && board[idx] != '.' {
					continue
				}
				if isValidPlacement(board, r, c, n) {
					possible = idx
					count++
					if count > 1 {
						break
					}
				}
			}
			if count == 1 {
				return possible, n, "Hidden Single (строка)"
			}
		}
	}
	// col
	for c := 0; c < 9; c++ {
		for n := 1; n <= 9; n++ {
			possible := -1
			count := 0
			for r := 0; r < 9; r++ {
				idx := r*9 + c
				if board[idx] != '0' && board[idx] != '.' {
					continue
				}
				if isValidPlacement(board, r, c, n) {
					possible = idx
					count++
					if count > 1 {
						break
					}
				}
			}
			if count == 1 {
				return possible, n, "Hidden Single (колонка)"
			}
		}
	}
	// box
	for b := 0; b < 9; b++ {
		br, bc := (b/3)*3, (b%3)*3
		for n := 1; n <= 9; n++ {
			possible := -1
			count := 0
			for r := br; r < br+3; r++ {
				for c := bc; c < bc+3; c++ {
					idx := r*9 + c
					if board[idx] != '0' && board[idx] != '.' {
						continue
					}
					if isValidPlacement(board, r, c, n) {
						possible = idx
						count++
					}
				}
			}
			if count == 1 {
				return possible, n, "Hidden Single (квадрат)"
			}
		}
	}

	return -1, 0, ""
}

// isValidPlacement — можно ли поставить n в (row, col).
func isValidPlacement(board string, row, col, n int) bool {
	ch := byte('0' + n)
	for c := 0; c < 9; c++ {
		if board[row*9+c] == ch && c != col {
			return false
		}
	}
	for r := 0; r < 9; r++ {
		if board[r*9+col] == ch && r != row {
			return false
		}
	}
	br, bc := (row/3)*3, (col/3)*3
	for r := br; r < br+3; r++ {
		for c := bc; c < bc+3; c++ {
			if board[r*9+c] == ch && (r != row || c != col) {
				return false
			}
		}
	}
	return true
}

// findConflictForDigit — клетки которые делают digit невозможным в (row, col).
func findConflictForDigit(board string, row, col, digit int) []blocker {
	ch := byte('0' + digit)
	var out []blocker
	for c := 0; c < 9; c++ {
		if board[row*9+c] == ch && c != col {
			out = append(out, blocker{Row: row, Col: c, Value: digit, Reason: "row"})
		}
	}
	for r := 0; r < 9; r++ {
		if board[r*9+col] == ch && r != row {
			out = append(out, blocker{Row: r, Col: col, Value: digit, Reason: "col"})
		}
	}
	br, bc := (row/3)*3, (col/3)*3
	for r := br; r < br+3; r++ {
		for c := bc; c < bc+3; c++ {
			if board[r*9+c] == ch && (r != row || c != col) {
				out = append(out, blocker{Row: r, Col: c, Value: digit, Reason: "box"})
			}
		}
	}
	return out
}

// bestUnit — самый заполненный unit указанного вида ("row" | "col" | "box").
func bestUnit(kind, board string) (idx int, fill int) {
	best := -1
	bestFill := -1
	for i := 0; i < 9; i++ {
		count := 0
		switch kind {
		case "row":
			for c := 0; c < 9; c++ {
				if board[i*9+c] != '0' && board[i*9+c] != '.' {
					count++
				}
			}
		case "col":
			for r := 0; r < 9; r++ {
				if board[r*9+i] != '0' && board[r*9+i] != '.' {
					count++
				}
			}
		case "box":
			br, bc := (i/3)*3, (i%3)*3
			for r := br; r < br+3; r++ {
				for c := bc; c < bc+3; c++ {
					if board[r*9+c] != '0' && board[r*9+c] != '.' {
						count++
					}
				}
			}
		}
		// исключаем уже заполненные unit'ы
		if count == 9 {
			continue
		}
		if count > bestFill {
			bestFill = count
			best = i
		}
	}
	if best < 0 {
		return 0, 0
	}
	return best, bestFill
}

func digitsInRow(board string, row int) []int {
	var out []int
	for c := 0; c < 9; c++ {
		ch := board[row*9+c]
		if ch >= '1' && ch <= '9' {
			out = append(out, int(ch-'0'))
		}
	}
	return out
}

func digitsInCol(board string, col int) []int {
	var out []int
	for r := 0; r < 9; r++ {
		ch := board[r*9+col]
		if ch >= '1' && ch <= '9' {
			out = append(out, int(ch-'0'))
		}
	}
	return out
}

func digitsInBox(board string, box int) []int {
	br := (box / 3) * 3
	bc := (box % 3) * 3
	var out []int
	for r := br; r < br+3; r++ {
		for c := bc; c < bc+3; c++ {
			ch := board[r*9+c]
			if ch >= '1' && ch <= '9' {
				out = append(out, int(ch-'0'))
			}
		}
	}
	return out
}

func computeBlockers(board string, row, col, box int) []blocker {
	br := (box / 3) * 3
	bc := (box % 3) * 3
	seen := make(map[int]bool)
	var out []blocker
	add := func(r, c int, reason string) {
		idx := r*9 + c
		if seen[idx] {
			return
		}
		ch := board[idx]
		if ch < '1' || ch > '9' {
			return
		}
		seen[idx] = true
		out = append(out, blocker{Row: r, Col: c, Value: int(ch - '0'), Reason: reason})
	}
	for c := 0; c < 9; c++ {
		add(row, c, "row")
	}
	for r := 0; r < 9; r++ {
		add(r, col, "col")
	}
	for r := br; r < br+3; r++ {
		for c := bc; c < bc+3; c++ {
			add(r, c, "box")
		}
	}
	return out
}

func formatDigits(d []int) string {
	if len(d) == 0 {
		return "(пусто)"
	}
	parts := make([]string, len(d))
	for i, n := range d {
		parts[i] = fmt.Sprintf("%d", n)
	}
	return strings.Join(parts, ", ")
}

// ──────────────── AI ВЫЗОВ ────────────────

const promptSystemBase = `Ты — наставник по судоку для приложения Morning Sudoku.
Отвечаешь ВСЕГДА только на русском, в 2-3 предложениях, до 70 слов.
Возвращаешь СТРОГО JSON {"text": "..."}.
Не вычисляй ничего сам — тебе уже даны все данные. Просто доброжелательно объясняй.`

func (h *Base) askAI(systemMsg, userMsg string) (string, error) {
	type chatMessage struct {
		Role    string `json:"role"`
		Content string `json:"content"`
	}
	body := map[string]any{
		"model": "gpt-5.2-2025-12-11",
		"messages": []chatMessage{
			{Role: "system", Content: systemMsg},
			{Role: "user", Content: userMsg},
		},
		"response_format": map[string]string{"type": "json_object"},
	}
	raw, err := json.Marshal(body)
	if err != nil {
		return "", err
	}
	req, err := http.NewRequest("POST", "https://api.openai.com/v1/chat/completions", bytes.NewReader(raw))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+h.cfg.ChatGPT.SudokuKey)
	client := &http.Client{Timeout: 60 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	data, err := io.ReadAll(res.Body)
	if err != nil {
		return "", err
	}
	if res.StatusCode >= 400 {
		return "", fmt.Errorf("openai %d: %s", res.StatusCode, string(data))
	}
	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(data, &parsed); err != nil {
		return "", err
	}
	if len(parsed.Choices) == 0 {
		return "", fmt.Errorf("openai: empty choices")
	}
	var inner struct {
		Text string `json:"text"`
	}
	if err := json.Unmarshal([]byte(parsed.Choices[0].Message.Content), &inner); err != nil {
		return "", fmt.Errorf("invalid AI JSON: %w", err)
	}
	t := strings.TrimSpace(inner.Text)
	if t == "" {
		return "", fmt.Errorf("empty text from AI")
	}
	return t, nil
}

func (h *Base) allow(ip string) bool {
	const limit = 10
	const window = time.Minute
	h.mu.Lock()
	defer h.mu.Unlock()
	now := time.Now()
	b, ok := h.buckets[ip]
	if !ok || now.After(b.resetAt) {
		h.buckets[ip] = &bucket{tokens: limit - 1, resetAt: now.Add(window)}
		if len(h.buckets) > 1000 {
			for k, v := range h.buckets {
				if now.After(v.resetAt) {
					delete(h.buckets, k)
				}
			}
		}
		return true
	}
	if b.tokens <= 0 {
		return false
	}
	b.tokens--
	return true
}
