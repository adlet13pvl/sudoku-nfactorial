package base

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Файловое хранилище судоку: пользователи + прогресс + сессии.
// Один JSON-файл, атомарная запись через temp + rename.
// Не претендует на «настоящую» БД (нет индексов, всё в памяти при загрузке),
// но соответствует требованию «серверное хранилище для прогресса игрока».

type SudokuUser struct {
	Email        string         `json:"email"`
	Name         string         `json:"name"`
	City         string         `json:"city"`
	PasswordHash string         `json:"password_hash"`
	CreatedAt    time.Time      `json:"created_at"`
	Progress     SudokuProgress `json:"progress"`
}

type SudokuProgress struct {
	Played        int                       `json:"played"`
	Won           int                       `json:"won"`
	BestTimeSec   map[string]int            `json:"best_time_sec"` // difficulty → seconds
	TotalSeconds  int                       `json:"total_seconds"`
	StreakDays    int                       `json:"streak_days"`
	LastPlayed    string                    `json:"last_played_date"`
	History       []SudokuHistoryEntry      `json:"history"`
}

type SudokuHistoryEntry struct {
	Date       string `json:"date"`
	Difficulty string `json:"difficulty"`
	Mode       string `json:"mode"`
	Seconds    int    `json:"seconds"`
	Mistakes   int    `json:"mistakes"`
	HintsUsed  int    `json:"hints_used,omitempty"`
}

type sudokuSession struct {
	Email     string    `json:"email"`
	Token     string    `json:"token"`
	CreatedAt time.Time `json:"created_at"`
}

type storeFile struct {
	Users    map[string]*SudokuUser    `json:"users"`    // email → user
	Sessions map[string]*sudokuSession `json:"sessions"` // token → session
}

type Store struct {
	mu   sync.Mutex
	path string
	data storeFile
}

func NewStore(dir string) *Store {
	if dir == "" {
		dir = "./storage"
	}
	_ = os.MkdirAll(dir, 0o755)
	s := &Store{
		path: filepath.Join(dir, "sudoku-users.json"),
		data: storeFile{
			Users:    make(map[string]*SudokuUser),
			Sessions: make(map[string]*sudokuSession),
		},
	}
	s.load()
	return s
}

func (s *Store) load() {
	b, err := os.ReadFile(s.path)
	if err != nil {
		return
	}
	var f storeFile
	if err := json.Unmarshal(b, &f); err != nil {
		return
	}
	if f.Users == nil {
		f.Users = make(map[string]*SudokuUser)
	}
	if f.Sessions == nil {
		f.Sessions = make(map[string]*sudokuSession)
	}
	s.data = f
}

func (s *Store) persist() error {
	b, err := json.MarshalIndent(s.data, "", "  ")
	if err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}

var (
	ErrUserExists      = errors.New("user already exists")
	ErrUserNotFound    = errors.New("user not found")
	ErrInvalidPassword = errors.New("invalid password")
	ErrInvalidSession  = errors.New("invalid session")
)

func (s *Store) Register(email, name, city, passwordHash string) (*SudokuUser, string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.data.Users[email]; ok {
		return nil, "", ErrUserExists
	}

	u := &SudokuUser{
		Email:        email,
		Name:         name,
		City:         city,
		PasswordHash: passwordHash,
		CreatedAt:    time.Now().UTC(),
		Progress: SudokuProgress{
			BestTimeSec: make(map[string]int),
			History:     []SudokuHistoryEntry{},
		},
	}
	s.data.Users[email] = u
	token := newToken()
	s.data.Sessions[token] = &sudokuSession{Email: email, Token: token, CreatedAt: time.Now().UTC()}

	if err := s.persist(); err != nil {
		return nil, "", err
	}
	return u, token, nil
}

func (s *Store) Login(email string, verify func(hash string) bool) (*SudokuUser, string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	u, ok := s.data.Users[email]
	if !ok {
		return nil, "", ErrUserNotFound
	}
	if !verify(u.PasswordHash) {
		return nil, "", ErrInvalidPassword
	}
	token := newToken()
	s.data.Sessions[token] = &sudokuSession{Email: email, Token: token, CreatedAt: time.Now().UTC()}
	if err := s.persist(); err != nil {
		return nil, "", err
	}
	return u, token, nil
}

func (s *Store) Logout(token string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.data.Sessions, token)
	_ = s.persist()
}

func (s *Store) UserByToken(token string) (*SudokuUser, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sess, ok := s.data.Sessions[token]
	if !ok {
		return nil, ErrInvalidSession
	}
	u, ok := s.data.Users[sess.Email]
	if !ok {
		return nil, ErrInvalidSession
	}
	return u, nil
}

func (s *Store) SaveProgress(token string, p SudokuProgress) (*SudokuUser, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sess, ok := s.data.Sessions[token]
	if !ok {
		return nil, ErrInvalidSession
	}
	u, ok := s.data.Users[sess.Email]
	if !ok {
		return nil, ErrInvalidSession
	}
	if p.BestTimeSec == nil {
		p.BestTimeSec = make(map[string]int)
	}
	if p.History == nil {
		p.History = []SudokuHistoryEntry{}
	}
	if len(p.History) > 100 {
		p.History = p.History[len(p.History)-100:]
	}
	u.Progress = p
	if err := s.persist(); err != nil {
		return nil, err
	}
	return u, nil
}

func (s *Store) UpdateProfile(token, name, city string) (*SudokuUser, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sess, ok := s.data.Sessions[token]
	if !ok {
		return nil, ErrInvalidSession
	}
	u, ok := s.data.Users[sess.Email]
	if !ok {
		return nil, ErrInvalidSession
	}
	if name != "" {
		u.Name = name
	}
	if city != "" {
		u.City = city
	}
	if err := s.persist(); err != nil {
		return nil, err
	}
	return u, nil
}

// LeaderboardTop возвращает топ-N по лучшему времени Daily (из истории).
func (s *Store) LeaderboardTop(n int) []LeaderboardLine {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := []LeaderboardLine{}
	for _, u := range s.data.Users {
		var best *SudokuHistoryEntry
		for i := range u.Progress.History {
			e := u.Progress.History[i]
			if e.Mode != "daily" {
				continue
			}
			if best == nil || e.Seconds < best.Seconds {
				ee := e
				best = &ee
			}
		}
		if best == nil {
			continue
		}
		out = append(out, LeaderboardLine{
			Name:      u.Name,
			City:      u.City,
			Date:      best.Date,
			Seconds:   best.Seconds,
			Mistakes:  best.Mistakes,
			HintsUsed: best.HintsUsed,
		})
	}
	// сортировка: сначала без подсказок (HintsUsed=0), потом по времени
	for i := 0; i < len(out); i++ {
		for j := i + 1; j < len(out); j++ {
			less := out[j].HintsUsed < out[i].HintsUsed ||
				(out[j].HintsUsed == out[i].HintsUsed && out[j].Seconds < out[i].Seconds)
			if less {
				out[i], out[j] = out[j], out[i]
			}
		}
	}
	if n > 0 && len(out) > n {
		out = out[:n]
	}
	return out
}

type LeaderboardLine struct {
	Name      string `json:"name"`
	City      string `json:"city"`
	Date      string `json:"date"`
	Seconds   int    `json:"seconds"`
	Mistakes  int    `json:"mistakes"`
	HintsUsed int    `json:"hints_used,omitempty"`
}

func newToken() string {
	b := make([]byte, 32)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}
