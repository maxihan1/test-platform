// 게임 지도의 종류와 「배운 것」 칸 — 기본 종류 스물다섯 · 게임이 만든 종류(`kind:` 줄) · learned 본문 검사 (도메인/게임 §3.10 「게임에 대해 배운 것」 · §7 game-elements)
// 작성 에이전트의 지도 찾기(scripts/authoring-game-find.ts)도 읽는다 — DB 를 부르지 않는다

/** 종류의 정본 — DB 에 CHECK 가 없다(2026-11-25). KIND 는 게임이 만든 종류의 정의 줄이다 */
export const 요소종류 = {
  DATA: '게임 데이터', WORLD: '월드', STATE: '상태', MOVE: '상태 바뀜', FLOW: '재화 흐름',
  SYSTEM: '시스템', GOAL: '목표', RULE: '규칙', CALC: '계산', GROWTH: '성장', STAGE: '진행',
  INPUT: '조작', BEHAVIOR: '적 행동', MATCH: '상성', TIME: '시간', PLAY: '이기는 법', FAIL: '진 이유',
  SIGNAL: '신호', PROBE: '보는 법', MULTI: '여럿이', SAVE: '저장과 설정',
  BOUND: '경계', TRIAL: '시험', ASK: '궁금한 것', ODD: '이상한 것',
  KIND: '게임이 만든 종류',
} as const;
export type 기본종류 = keyof typeof 요소종류;

/** 기획서에서 온 다섯 — 열쇠 앞머리가 자유롭고, 케이스가 다뤘는지 세는 것도 이 다섯뿐이다 */
export const 기획서종류: ReadonlySet<string> = new Set(['DATA', 'WORLD', 'STATE', 'MOVE', 'FLOW']);

// in 은 toString 같은 물려받은 이름도 통과시킨다
export const 기본종류인가 = (v: string): v is 기본종류 => Object.hasOwn(요소종류, v);

const 만든종류형태 = /^[A-Z][A-Z_]{0,29}$/;
// 뜻이 정해진 앞머리 — 경로 검색(state: · zone: · game:)과 서버 값 대조(item: 등)가 이 글자로 가른다
const 뜻있는앞머리 = new Set(['item', 'monster', 'skill', 'shop', 'drop', 'rate', 'zone', 'spawn', 'npc', 'state', 'move', 'flow', 'game', 'kind']);

/** `kind:WEATHER` 에서 `WEATHER` — 기본 종류 이름이나 뜻이 정해진 앞머리와 겹치면 null */
export function 만든종류이름(열쇠: string): string | null {
  const 이름 = 열쇠.startsWith('kind:') ? 열쇠.slice('kind:'.length) : '';
  return 만든종류형태.test(이름) && !기본종류인가(이름) && !뜻있는앞머리.has(이름.toLowerCase()) ? 이름 : null;
}

export const 믿음 = { GUESS: '추측', SEEN: '덜 봄', CONFIRMED: '확인', GAME_TEXT: '게임 글', OVERTURNED: '뒤집힘' } as const;
export const 형태 = { FIXED: '고정', RANGE: '폭', RATE: '확률', LIST: '목록', DEPENDS: '앞에 매임', UNKNOWN: '모름' } as const;
export const 표시 = { CHEAT: '치트로 봄', SEED: '씨앗 고정', HUMAN: '사람이 바로잡음' } as const;

export interface 배운것 {
  text: string;
  /** KIND 줄(종류 정의)에는 없어도 된다 */
  belief?: keyof typeof 믿음;
  seen?: number;
  build?: string;
  shape?: keyof typeof 형태;
  marks?: (keyof typeof 표시)[];
  /** 잰 것 — 앞뒤 값 · 최소~최대 · k/n · 나온 것마다 횟수 */
  data?: unknown;
  related?: string[];
  /** 본 환경 — 적는 명령 · 에이전트가 그 작성의 값으로 채운다. 로그인 아이디는 안 적는다 (작성 §3.6 「지도 확인 기준」 6) */
  env?: 본환경;
}

export interface 본환경 { device?: string; os?: string; server?: string; account?: string }

const 상한 = { 글: 1_000, 빌드: 100, 전체: 10_000, 횟수: 1_000_000, 관련: 50, 열쇠: 200 } as const;
const 칸들 = new Set(['text', 'belief', 'seen', 'build', 'shape', 'marks', 'data', 'related', 'env']);
const 환경상한: Readonly<Record<keyof 본환경, number>> = { device: 100, os: 50, server: 50, account: 50 };
// 앱 배운 것(도메인/작성 §3.6 「★ 앱 배우기」 「배운 것 — 종류와 칸」) — 형태 · 표시는 게임 판이 맡고 앱 안 안내 글은 crawl 화면 기록에 있어 「게임 글」이 없다
const 앱칸들 = new Set(['text', 'belief', 'seen', 'build', 'data', 'related', 'env']);
const 앱믿음 = { GUESS: 믿음.GUESS, SEEN: 믿음.SEEN, CONFIRMED: 믿음.CONFIRMED, OVERTURNED: 믿음.OVERTURNED } as const;
/** 앱 배운 줄이 「확인」이 되려면 조건을 바꿔 이만큼 봐야 한다 — 첫 값이다. 실측(APP-F5-06) 뒤 고친다 (작성 §3.6 「★ 앱 배우기」 「첫 값」) */
export const 앱확인횟수 = 2;
// JSON 글에서 이스케이프된 NUL · 짝 없는 surrogate(짝이 맞으면 이스케이프되지 않는다). 글자 그대로의 역슬래시(\\\\u0000)는 지나친다
const 못담는글자 = /(?<!\\)(?:\\\\)*\\u(?:0000|d[89a-f][0-9a-f]{2})/;
// 열쇠는 「item:sword_short」 「move:성향 선량→보라」 형태 — 앞머리 뒤에 무엇이든 온다
export const 열쇠형태 = /^[a-z_]+:\S/;

const 글인가 = (v: unknown, 최대: number): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= 최대;
const 하나인가 = (v: unknown, 목록: object): boolean => typeof v === 'string' && Object.hasOwn(목록, v);

// 빈 객체는 「모른다」와 같아 받지 않는다 — 안 적을 때는 칸을 뺀다
function 환경인가(v: unknown): boolean {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const 칸 = Object.entries(v);
  return 칸.length > 0 && 칸.every(([k, x]) => Object.hasOwn(환경상한, k) && 글인가(x, 환경상한[k as keyof 본환경]));
}

/**
 * 버그 후보(ODD)를 AI 가 뒤집음으로 올렸나 — 사람만 뒤집는다(작성 §3.6 「지도 확인 기준」 5).
 * 이 약속 전에 뒤집혀 저장된 같은 열쇠 줄은 그대로 받는다 — 옛 줄을 다시 올린 본문 전체가 거절되지 않게
 */
export const 버그후보를뒤집었나 = (종류: string, 열쇠: string, 배움: 배운것 | null | undefined, 이미뒤집힌: ReadonlySet<string>): boolean =>
  종류 === 'ODD' && 배움?.belief === 'OVERTURNED' && !이미뒤집힌.has(열쇠);

/**
 * learned 본문을 본다. 맞으면 null, 틀리면 그 칸 이름(전체가 틀렸으면 빈 글).
 * 앱 부분(app_learned)는 칸 · 믿음이 더 좁고, 확인 줄은 잰 값 · 본 횟수 · 빌드가 있어야 한다 — 게임은 PRD 로 옮길 때만 본다(작성 §3.6 「★ 앱 배우기」 「막는 장치」 ④)
 */
export function 배운것틀림(v: unknown, 종류: string, 분류: '게임' | '앱' = '게임'): string | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return '';
  const l = v as Record<string, unknown>;
  const 앱 = 분류 === '앱';
  // 모르는 칸을 버리면 AI 가 잘못 적은 이름(confidence 같은)이 조용히 사라진다
  const 모름 = Object.keys(l).find((k) => !(앱 ? 앱칸들 : 칸들).has(k));
  if (모름 !== undefined) return 모름.slice(0, 50);
  if (!글인가(l.text, 상한.글)) return 'text';
  if (l.belief === undefined ? 앱 || 종류 !== 'KIND' : !하나인가(l.belief, 앱 ? 앱믿음 : 믿음)) return 'belief';
  if (l.seen !== undefined && !(Number.isInteger(l.seen) && (l.seen as number) >= 0 && (l.seen as number) <= 상한.횟수)) return 'seen';
  if (l.build !== undefined && !글인가(l.build, 상한.빌드)) return 'build';
  if (앱 && l.belief === 'CONFIRMED') {
    // 화면 줄은 정적 줄이라 한 번 본 것이 확인이다 — 동작 줄만 조건을 바꾼 두 번이다(작성 §3.6 「지도 확인 기준」 1 · 2)
    if (l.seen === undefined || (l.seen as number) < (종류 === 'SCREEN' ? 1 : 앱확인횟수)) return 'seen';
    if (l.build === undefined) return 'build';
    // 빈 값은 잰 것이 아니다 — {} · [] · '' 로 확인을 달면 장치 ④ 가 뚫린다
    if (l.data === undefined || l.data === null || l.data === '' || (typeof l.data === 'object' && Object.keys(l.data).length === 0)) return 'data';
  }
  if (l.shape !== undefined && !하나인가(l.shape, 형태)) return 'shape';
  if (l.marks !== undefined && !(Array.isArray(l.marks) && new Set(l.marks).size === l.marks.length && l.marks.every((m) => 하나인가(m, 표시)))) return 'marks';
  if (l.env !== undefined && !환경인가(l.env)) return 'env';
  if (l.related !== undefined && !(Array.isArray(l.related) && l.related.length <= 상한.관련 && l.related.every((k) => 글인가(k, 상한.열쇠) && 열쇠형태.test(k)))) return 'related';
  const 글 = JSON.stringify(l);
  // jsonb 는 NUL 과 짝 없는 surrogate 를 못 담는다 — 그대로 넣으면 500 이 난다
  return 글.length > 상한.전체 || 못담는글자.test(글) ? '' : null;
}
