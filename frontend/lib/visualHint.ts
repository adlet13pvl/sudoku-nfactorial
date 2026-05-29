// Тип ответа от AI Coach — структурированный «визуальный совет».
// Бэк возвращает JSON ровно с этими полями.

export type HintMode = 'explain' | 'direction' | 'notes' | 'mistake' | 'technique' | 'strategy';

export type Blocker = {
  row: number;
  col: number;
  value: number;
  reason: 'row' | 'col' | 'box';
};

// Унифицированная запись в фиде помощи.
// kind: 'ai' — текст из AI Coach (был запрос к серверу);
// kind: 'algo' — наш локальный ход «Поставь ход» (без сети, мгновенно).
export type FeedKind = 'ai' | 'algo';

export type VisualHint = {
  id: string;
  ts: number;
  kind: FeedKind;
  mode: HintMode;

  text: string;
  focusRow: number;
  focusCol: number;
  highlightRow: number;
  highlightCol: number;
  highlightBox: number;
  blockers: Blocker[];
  answerValue: number;
  technique: string;
  // Кандидаты-заметки (для режима notes).
  pencilMarks?: number[];
  // Скрывать ответ (для режима direction).
  hideAnswer?: boolean;
  // Скин в момент создания подсказки — чтобы иконки не менялись при смене скина.
  skin?: 'digits' | 'food';
};

export function emptyVisualHint(): VisualHint {
  return {
    id: '',
    ts: 0,
    kind: 'ai',
    mode: 'explain',
    text: '',
    focusRow: -1,
    focusCol: -1,
    highlightRow: -1,
    highlightCol: -1,
    highlightBox: -1,
    blockers: [],
    answerValue: -1,
    technique: '',
  };
}

// Какой шаг анимации сейчас активен (0..6, 6 = всё показано).
export type AnimStep = 0 | 1 | 2 | 3 | 4 | 5;

// Карта длительностей шагов (мс).
export const STEP_DURATION_MS = 900;
