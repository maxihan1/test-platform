// 화면 기록 저장본 판정 — 바뀌지 않은 화면은 다시 훑지 않게 (도메인/작성 §3.6 「★ 역방향」 · 2026-10-04). 서버와 주고받기 · 파일 I/O 는 authoring-screens-keep-io.ts
import { createHash } from 'node:crypto';

/**
 * 로그아웃 · 로그인:<역할> — 역할마다 보이는 버튼이 달라 한 칸에 섞지 않는다 (PRD-F9-30). 역할 이름은 대상 서버 줄의 규칙(앞뒤 공백 없음 · 40자 이하)이다.
 * 크롤러 · 에이전트 · 서버 통로(prd/screens.ts)가 이 하나를 쓴다 — DB CHECK(마이그레이션 20261012000004)도 같은 형태다
 */
export type 상태 = '로그아웃' | `로그인:${string}`;
export const 상태인가 = (v: unknown): v is 상태 => v === '로그아웃' || (typeof v === 'string' && /^로그인:\S(?:.{0,38}\S)?$/su.test(v));

export interface 저장항목 {
  /** `<상태> <틀>` — 실행마다 바뀌는 크롤 번호 대신 이것으로 맞춘다 */
  키: string;
  상태: 상태;
  틀: string;
  주소: string;
  /** 구조 지문(요소 짜임) */
  지문: string;
  /** 글자 지문 — 크롤 파일 전체(입력칸 머리 포함). 이것까지 같아야 저장 기록을 그대로 쓴다 */
  글자지문: string;
  /** 저장 폴더 안 기록 파일 이름 */
  기록: string;
  /** 훑은 날 YYYY-MM-DD */
  훑은날: string;
  /** 같은 사이트 다른 애플리케이션에게서 빌린 기록(서버 `shared`) — 이번 크롤이 안 닿아도 못 본 화면으로 세지 않는다 (AFX-F6-01) */
  빌림?: true;
}

export interface 저장본 {
  판: 1;
  항목: 저장항목[];
}

export interface 목록칸 {
  주소: string;
  상태: 상태;
  틀: string;
  지문: string;
  글자지문: string;
  이름?: string;
  /** 크롤 파일(`로그인/012.yml`) — 같은 주소를 두 역할로 봤을 때 기록 이름의 번호로 가른다 */
  파일?: string;
}

/** 이 날수를 넘은 기록은 바뀐 것으로 본다 — 지문이 못 잡는 변화(팝업 안 · 오류 문구)를 언젠가는 다시 본다 */
export const 다시훑는날수 = 30;

const 기록이름형태 = /^(?:in|out)-[0-9a-f]{12}\.md$/;
const 날형태 = /^\d{4}-\d{2}-\d{2}$/;

/** 저장 폴더의 index.json 을 믿기 전에 모양을 본다 — 틀린 항목은 빼고, 판이 다르면 빈 저장본 */
export function 저장본모양(값: unknown): 저장본 {
  const 빈것: 저장본 = { 판: 1, 항목: [] };
  if (typeof 값 !== 'object' || 값 === null) return 빈것;
  const v = 값 as { 판?: unknown; 항목?: unknown };
  if (v.판 !== 1 || !Array.isArray(v.항목)) return 빈것;
  const 글 = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length < 2_000;
  const 항목 = v.항목.filter((x): x is 저장항목 => {
    if (typeof x !== 'object' || x === null) return false;
    const h = x as Record<string, unknown>;
    return (
      글(h.키) && 상태인가(h.상태) && 글(h.틀) && 글(h.주소) && 글(h.지문) && 글(h.글자지문) &&
      typeof h.기록 === 'string' && 기록이름형태.test(h.기록) && typeof h.훑은날 === 'string' && 날형태.test(h.훑은날)
    );
  });
  return { 판: 1, 항목 };
}

/** 저장본 폴더(`kept/`) 안 기록 이름 — 상태 + 틀로 정해 실행마다 같다. 영문 소문자 · 숫자만 */
export function 저장이름(상태: 상태, 틀: string): string {
  return `${상태 === '로그아웃' ? 'out' : 'in'}-${createHash('sha1').update(`${상태} ${틀}`).digest('hex').slice(0, 12)}.md`;
}

/**
 * 기록 첫 줄 `# <크롤 주소>` — 이름이 아니라 이것으로 목록과 맞춘다(이어하기에서 크롤 번호가 바뀌어도 안 섞인다).
 * Android 앱은 appium-cli crawl 의 화면 열쇠(`app:<activity>/<이름표>` — 이름표에 띄어쓰기가 든다)가 주소 자리다 (§3.6 「앱 · 게임 역방향」 4)
 */
export function 기록주소(글: string): string | null {
  const 첫줄 = 글.split('\n', 1)[0] ?? '';
  const m = /^#\s+(https?:\/\/\S+|app:\S(?:.*\S)?)\s*$/.exec(첫줄);
  return m === null ? null : m[1]!;
}

export const 날수 = (앞: string, 뒤: string): number => Math.round((Date.parse(뒤) - Date.parse(앞)) / 86_400_000);

/** 표시 · 맞추기의 키 — 같은 주소가 두 상태(시작 화면 · 대조의 기획서 화면)로 목록에 있어 상태까지 붙인다 */
export const 줄키 = (x: { 상태: 상태; 주소: string }): string => `${x.상태} ${x.주소}`;

/** 이번 크롤 목록을 저장본과 비교한다 — 글자 지문까지 같고(번호로 묶인 상세는 구조 지문) 30일 안이면 같음(저장 기록을 그대로 쓴다) */
export function 비교하기(
  목록: 목록칸[],
  저장: 저장본,
  오늘: string,
  한도 = 다시훑는날수,
): { 표시: Map<string, { 저장본: '같음' | '바뀜' | '새 화면'; 저장기록?: string }>; 못본: 저장항목[]; 가장오래된: number | null } {
  const 저장키 = new Map(저장.항목.map((x) => [x.키, x]));
  const 본키 = new Set<string>();
  const 표시 = new Map<string, { 저장본: '같음' | '바뀜' | '새 화면'; 저장기록?: string }>();
  let 가장오래된: number | null = null;
  for (const x of 목록) {
    const 키 = `${x.상태} ${x.틀}`;
    본키.add(키);
    const 옛 = 저장키.get(키);
    if (옛 === undefined) {
      표시.set(줄키(x), { 저장본: '새 화면' });
      continue;
    }
    const 지난 = 날수(옛.훑은날, 오늘);
    // 번호로 묶인 상세(틀에 `:n`)는 저장 때와 다른 글을 봤을 수 있어 구조 지문으로, 그 밖은 글자 지문까지 비교한다
    // 앱 · 게임 키는 웹 번호 마디가 없고 appium-cli 0.20.0 부터 툴바 제목이 들어가 `:n` 글자가 우연히 나올 수 있다
    const 번호상세 = !/^(?:app|game):/.test(x.틀) && x.틀.includes(':n');
    const 그대로 = 번호상세 ? 옛.지문 === x.지문 : 옛.글자지문 === x.글자지문;
    if (그대로 && 지난 <= 한도) {
      표시.set(줄키(x), { 저장본: '같음', 저장기록: 옛.기록 });
      가장오래된 = Math.max(가장오래된 ?? 0, 지난);
    } else {
      표시.set(줄키(x), { 저장본: '바뀜' });
    }
  }
  // 빌린 기록은 빌려 준 애플리케이션이 훑은 화면이라 이번 크롤 시작점에서 안 닿는 것이 보통이다 — 세면 요약 수가 부푼다
  const 못본 = 저장.항목.filter((x) => !본키.has(x.키) && x.빌림 !== true);
  return { 표시, 못본, 가장오래된 };
}

/**
 * 이번에 쓴 화면 기록을 목록과 맞춰 저장할 항목으로 — 로그아웃 · 로그인은 기록 이름 머리(`out-` · `in-`), 주소는 첫 줄.
 * 같은 주소를 두 역할로 봤으면 기록 이름의 크롤 번호(`in-012.md` ↔ `로그인/012.yml`)로 가른다 — 못 가르면 저장하지 않는다.
 * 목록에 없는 기록(더 갈 곳 `extra-` · 손 목록)은 저장하지 않는다
 */
export function 이번것들(목록: 목록칸[], 기록들: { 이름: string; 글: string }[], 오늘: string): (저장항목 & { 원본: string; 이름: string; 글: string })[] {
  const 고른: (저장항목 & { 원본: string; 이름: string; 글: string })[] = [];
  for (const r of 기록들) {
    const 주소 = 기록주소(r.글);
    const 로그아웃 = r.이름.startsWith('out-') ? true : r.이름.startsWith('in-') ? false : null;
    if (주소 === null || 로그아웃 === null) continue;
    const 후보 = 목록.filter((x) => x.주소 === 주소 && (x.상태 === '로그아웃') === 로그아웃);
    const 번호 = /^(?:in|out)-(\d+)\.md$/.exec(r.이름)?.[1];
    const x = 후보.length === 1 ? 후보[0] : 후보.find((y) => 번호 !== undefined && y.파일?.split('/').at(-1) === `${번호}.yml`);
    if (x === undefined) continue;
    고른.push({
      키: `${x.상태} ${x.틀}`, 상태: x.상태, 틀: x.틀, 주소: x.주소, 지문: x.지문, 글자지문: x.글자지문, 기록: 저장이름(x.상태, x.틀), 훑은날: 오늘,
      원본: r.이름, 이름: typeof x.이름 === 'string' ? x.이름 : '', 글: r.글,
    });
  }
  return 고른;
}

// 훑기 보조가 기록 글 안에서 다른 기록 파일을 이름(`in-031.md` · `extra-A-login.md`)으로 가리킨다
const 기록이름언급 = /\b(?:(?:in|out)-\d+|extra-[\w-]+)\.md\b/gu;

/**
 * 기록 글 안의 다른 기록 파일 이름을 그 화면의 열쇠(`<상태> <틀>`)로 바꾼다.
 * 서버에 저장되는 이름은 상태 + 틀의 해시(`저장이름`)로 다시 정해져 올릴 때 크롤 번호 이름이 사라지므로, 이름으로 가리키면 서버 저장본에서 못 찾는다.
 * 이번에 같이 본 기록 이름만 바꾼다 — 모르는 이름은 그대로 둔다
 */
export function 이름을열쇠로(글: string, 열쇠: ReadonlyMap<string, string>): string {
  return 글.replace(기록이름언급, (이름) => 열쇠.get(이름) ?? 이름);
}

/**
 * 서버 화면 기록(`GET …/:id/screens` 의 screens)을 자료 폴더 `kept/` 의 저장본으로 — 서버의 url 칸이 같은 틀이다(PRD-F6-01).
 * 주소는 기록 첫 줄에서 읽고, 첫 줄이 주소가 아니거나 모양이 틀린 행은 뺀다. 기록들은 `kept/` 안 파일 이름 → 글
 */
export function 받은저장본(몸: unknown): { 저장: 저장본; 기록들: Map<string, string> } {
  const 행들 = typeof 몸 === 'object' && 몸 !== null ? (몸 as { screens?: unknown }).screens : undefined;
  const 항목: unknown[] = [];
  const 기록들 = new Map<string, string>();
  for (const 행 of Array.isArray(행들) ? 행들 : []) {
    const x = (typeof 행 === 'object' && 행 !== null ? 행 : {}) as Record<string, unknown>;
    if (!상태인가(x.state) || typeof x.url !== 'string' || typeof x.record !== 'string' || typeof x.crawledAt !== 'string') continue;
    const 주소 = 기록주소(x.record);
    if (주소 === null) continue;
    const 기록 = 저장이름(x.state, x.url);
    항목.push({ 키: `${x.state} ${x.url}`, 상태: x.state, 틀: x.url, 주소, 지문: x.structFp, 글자지문: x.textFp, 기록, 훑은날: x.crawledAt.slice(0, 10), ...(x.shared === true ? { 빌림: true } : {}) });
    기록들.set(기록, x.record);
  }
  return { 저장: 저장본모양({ 판: 1, 항목 }), 기록들 };
}
