// 앱 준비 도우미 검사 — 케이스가 부르는 준비 도우미는 불러 본 기록이나 확인된 데이터 세팅 행이 있고, 도우미가 부르는 경로는 애플리케이션 가이드 · 앱 조작 맵에 있다 (도메인/작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10 · 2026-12-04 PRP-F3-01)
// 지침만 있던 동안 앱 작성 AI 는 불러 보지 않은 준비 도우미를 케이스에 넣고 가이드에 없는 경로를 짐작했다(2026-12-03 사용자 "검사도구도 있어야해")
// 어느 도우미가 API 를 부르는지 · 어떤 경로를 부르는지는 도우미 코드를 읽어 가린다(authoring-check-app-helpers.ts)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { 맵읽기 } from './authoring-app-route.js';
import { 앱맵파일 } from './authoring-app-screen.js';
import { 도우미찾기, 앱기록자리 } from './authoring-app-state.js';
import { type 바뀐글, 도우미읽기, 앱부르는경로들, 준비부름들 } from './authoring-check-app-helpers.js';
import { 제외안내 } from './authoring-check-precondition.js';
import { 가이드폴더 } from './authoring-guide.js';
import { 옛판으로 } from './authoring-phone-split.js';
import { 폰판정들 } from './authoring-run3-env.js';
import { 보류번호들, 파일글, 폰기록 } from './authoring-run3-phone-base.js';
import { 케이스세기 } from './authoring-proc-run.js';
import { 케이스파일읽기 } from './authoring-gate3.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

const 읽기상한 = 8_000_000;
const 맵이름 = basename(앱맵파일('.'));

const 도우미이름 = (글: string): string => 글.split('(')[0]!.trim();

/**
 * 근거가 되는 도우미 이름 — 받은 맵의 확인된 데이터 세팅 행(괄호 앞까지) · 이번 작성의 불러 본 기록 가운데 실패(던짐 · 4xx · 5xx)로 남지 않은 것. 해 본 기록 명령이 부른 불러 보기도 같은 기록을 남긴다.
 * 이번 작성이 app-route.json 에 적은 데이터 세팅 행은 AI 가 직접 적은 글이라 근거가 아니다. 체크포인트가 올려 받은 맵에 들어와도 뺀다(2026-12-04 LEFT-F1-26)
 */
export function 근거도우미들(자료: string): Set<string> {
  const 이름들 = new Set<string>();
  let 이번: Set<string>;
  try {
    const rows = (JSON.parse(안전히읽기(자료, 'app-route.json', 4_000_000) ?? '{}') as { rows?: { kind?: unknown; helper?: unknown }[] }).rows ?? [];
    이번 = new Set(rows.filter((r) => r.kind === 'SETUP' && typeof r.helper === 'string').map((r) => 도우미이름(String(r.helper))));
  } catch {
    // 이번 줄 파일이 깨졌으면 체크포인트도 못 올렸다
    이번 = new Set();
  }
  for (const r of 맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '')) {
    if (r.kind === 'SETUP' && r.status === 'OK' && r.도우미 !== null && !이번.has(도우미이름(r.도우미))) 이름들.add(도우미이름(r.도우미));
  }
  const 폴더 = join(자료, 앱기록자리);
  let 파일들: string[] = [];
  try {
    파일들 = readdirSync(폴더).filter((f) => f.endsWith('.json'));
  } catch {
    // 불러 본 적이 없다
  }
  for (const f of 파일들) {
    try {
      const 몸 = JSON.parse(안전히읽기(폴더, f, 1_000_000) ?? 'null') as { 함수?: unknown; 오류?: unknown } | null;
      if (typeof 몸?.함수 === 'string' && 몸.오류 === undefined) 이름들.add(몸.함수);
    } catch {
      // 깨진 기록은 근거가 아니다
    }
  }
  return 이름들;
}

/**
 * 이번에 바뀐 케이스 파일이 부르는 준비 도우미 가운데 근거가 없는 것. 도우미인가는 그 이름을 helpers/*.helper.ts 가 내보내나다 —
 * kit 부품 · 케이스 안 함수는 불러 보기 명령이 못 불러 근거를 만들 수 없어 안 본다.
 * 기준 글에 이미 있던 부르기는 앞 작성 것이라 안 본다. 파일을 조금 손봤다고 그 파일의 옛 도우미를 다 불러 보게 하지 않는다
 */
export function 근거없는준비(
  케이스들: readonly 바뀐글[],
  근거: ReadonlySet<string>,
  폴더: string,
  도우미인가: (이름: string) => boolean,
  API이름들: ReadonlySet<string> = new Set(),
  기준글들: ReadonlyMap<string, string> | null = null,
  갈린: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
): string[] {
  // 도우미 하나는 처음 부른 자리 한 번만 짚는다. 한 번 불러 보면 다른 파일의 부르기도 풀린다
  const 짚은 = new Set<string>();
  return 케이스들.flatMap((c) => {
    const 기준글 = 기준글들?.get(c.경로);
    const 있던 = new Set(기준글 === undefined ? [] : 준비부름들(기준글, API이름들, 갈린, c.경로).map((b) => b.이름));
    return 준비부름들(c.글, API이름들, 갈린, c.경로).flatMap(({ 이름, 줄 }) => {
      if (근거.has(이름) || 있던.has(이름) || 짚은.has(이름) || !(API이름들.has(이름) || 도우미인가(이름))) return [];
      짚은.add(이름);
      return [`${c.경로}:${String(줄)} ${이름} — 불러 본 기록도 확인된 데이터 세팅 행도 없다. npx tsx scripts/authoring-app-state.ts ${폴더} ${이름} '<인자 JSON 배열>' 로 불러 본 뒤 쓴다(인자는 작은따옴표로 감싸고 계정 값은 "$loginId" · "$loginPassword" 로 적는다)`];
    });
  });
}

/** 앱 디바이스 실행 기록(`AUTHORING_GATE3_DIR`)에서 지금 내용으로 Pass 한 케이스 파일(저장소 기준 경로). 내용이 바뀌기 전 판은 안 센다. 이전 내용으로 복원했으면 그 내용일 때 판을 센다. 기록 자리가 없으면 빈 목록 */
export function 앱Pass파일들(결과폴더: string | undefined, 트리: string, 폴더: string): Set<string> {
  if (!결과폴더) return new Set();
  const 판들 = 폰기록(결과폴더, '앱').판들;
  const 읽은 = 케이스파일읽기(트리, 폴더, 결과폴더).filter((f) => 판들.has(f.경로));
  const 그때 = 옛판으로(Object.fromEntries(읽은.map((f) => [f.경로, f.때])), 판들, Object.fromEntries(읽은.map((f) => [f.경로, f.옛 ?? []])));
  return new Set(폰판정들(그때.대상, 그때.판들, [], [1], () => [], 케이스세기((f) => 파일글(트리, f)).목록, (f) => 보류번호들(트리, f)).filter(([, p]) => p.상태 === '초록').map(([f]) => `tests/${f}`));
}

/**
 * 디바이스에서 Pass 한 케이스가 이번에 넣은 준비 도우미 부르기 가운데 데이터 세팅 줄이 없는 것과, 이번에 적은 그 줄에 화면 키를 단 것.
 * 줄은 이번 작성 `app-route.json` 의 확인(OK) 줄이나 받은 맵의 확인 줄이다. 화면 키는 그 데이터가 없으면 화면이 안 뜨는 준비에만 달아 막지 않고 경고로 낸다
 * (작성 §3.6 "★ 앱 탐색" 결정 3 · 2026-12-04 LEFT-F1-34 — 지침에만 있던 규칙이다)
 */
export function 세팅줄없는준비(
  케이스들: readonly 바뀐글[],
  Pass파일들: ReadonlySet<string>,
  자료: string,
  도우미인가: (이름: string) => boolean,
  API이름들: ReadonlySet<string> = new Set(),
  기준글들: ReadonlyMap<string, string> | null = null,
  갈린: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
): { 없음: string[]; 화면키: string[] } {
  const 이번 = new Map<string, string | null>();
  try {
    const rows = (JSON.parse(안전히읽기(자료, 'app-route.json', 4_000_000) ?? '{}') as { rows?: { kind?: unknown; status?: unknown; helper?: unknown; toKey?: unknown }[] }).rows ?? [];
    for (const r of rows) if (r.kind === 'SETUP' && r.status === 'OK' && typeof r.helper === 'string') 이번.set(도우미이름(r.helper), typeof r.toKey === 'string' && r.toKey !== '' ? r.toKey : null);
  } catch {
    // 이번 줄 파일이 깨졌으면 받은 맵으로만 본다
  }
  const 받은 = new Set(맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '').flatMap((r) => (r.kind === 'SETUP' && r.status === 'OK' && r.도우미 !== null ? [도우미이름(r.도우미)] : [])));
  const 짚은 = new Set<string>();
  const 없음: string[] = [];
  const 화면키: string[] = [];
  for (const c of 케이스들) {
    if (!Pass파일들.has(c.경로)) continue;
    const 기준글 = 기준글들?.get(c.경로);
    const 있던 = new Set(기준글 === undefined ? [] : 준비부름들(기준글, API이름들, 갈린, c.경로).map((b) => b.이름));
    for (const { 이름, 줄 } of 준비부름들(c.글, API이름들, 갈린, c.경로, true)) {
      if (있던.has(이름) || 짚은.has(이름) || !(API이름들.has(이름) || 도우미인가(이름))) continue;
      짚은.add(이름);
      const 키 = 이번.get(이름);
      if (키 === undefined && !받은.has(이름)) {
        없음.push(`${c.경로}:${String(줄)} ${이름} — 디바이스에서 Pass 한 케이스의 준비 도우미인데 데이터 세팅 줄이 없다. app-route.json 에 SETUP 줄(helper "${이름}" · status "OK" · 화면 키 없이)을 더한다. 시작 상태를 만들지 않는 확인용 읽기면 verify 인자 안에서 부른다`);
      } else if (typeof 키 === 'string') {
        화면키.push(`${이름} — 이번에 적은 데이터 세팅 줄에 화면 키(${키})가 있다. 케이스 준비 도우미는 화면 키 없이 적는다. 그 데이터가 없으면 ${키} 가 안 뜰 때만 그대로 둔다`);
      }
    }
  }
  return { 없음, 화면키 };
}

const 동적칸 = /\*|^:|^\{.*\}$|^<.*>$|^\d+$|^[0-9a-f]{16,}$|^[0-9a-f-]{36}$/i;

/** 경로를 칸 목록으로 — 바뀌는 칸(`${…}` · `:id` · `{id}` · 숫자 · 긴 16진 · uuid)은 * 다. 앱 조작 맵 API 줄의 주소 틀(apiMap.ts API틀)과 같이 물음표 뒤는 뺀다 */
export function 경로칸(주소: string): string[] | null {
  // 앞머리가 `${base}` 인 주소는 그 뒤가 경로다
  const 길 = 주소.replace(/^\$\{[^}]*\}(?=\/)/, '').replace(/\$\{[^}]*\}/g, '*').replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]!;
  if (!길.startsWith('/')) return null;
  return 길.split('/').filter((x) => x !== '').map((x) => (동적칸.test(x) ? '*' : x));
}

export const 같은길 = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((x, i) => x === '*' || b[i] === '*' || x === b[i]);

/**
 * 가이드 · 기획서 글 속 경로. 글에는 날짜(2026/12/04) · and/or 같은 잡음이 섞인다. 칸 둘 이상(메서드를 앞에 적은 `POST /reset` 은 한 칸도)이고 첫 칸이 고정 글자인 것만 경로로 친다.
 * 끝의 `/*` 는 한 칸이다. 그 아래 전부로 읽으면 "/api/* 는 토큰을 싣는다" 같은 한 줄이 짐작한 경로까지 모두 연다(AHI-F2-06 리뷰)
 */
function 글경로들(글들: readonly string[]): string[][] {
  const 길들 = 글들.flatMap((g) => [...g.matchAll(/(?:\b(GET|POST|PUT|PATCH|DELETE|HEAD)\s+)?(?:https?:\/\/[^\s/'"`)]+)?(\/[\w\-./:{}<>$*%]+)/g)].map((m) => ({ 메서드: m[1] !== undefined, 길: m[2]! })));
  return 길들.flatMap(({ 메서드, 길 }) => {
    const 칸 = 경로칸(길.replace(/[.,:;)]+$/, ''));
    return 칸 !== null && (칸.length >= 2 || (메서드 && 칸.length === 1)) && 칸[0] !== '*' ? [칸] : [];
  });
}

/** 애플리케이션 가이드 요약 · 자료 폴더 가이드 원본(첨부 글자본 포함) 글의 경로. 웹 준비 도우미 검사도 같이 쓴다 */
export function 가이드경로들(자료: string, 가이드글: string | null): string[][] {
  const 글들: string[] = 가이드글 === null ? [] : [가이드글];
  const 가이드 = 가이드폴더(자료);
  try {
    for (const f of readdirSync(가이드)) {
      const 글 = 안전히읽기(가이드, f, 읽기상한);
      if (글 !== null) 글들.push(글);
    }
  } catch {
    // 가이드 원본이 없다
  }
  return 글경로들(글들);
}

/**
 * 기획서 확정 항목(사람이 확정한 요구사항의 문장 · 근거 인용)에 글자로 적은 경로 (작성-케이스 "★ 준비 경로 요청").
 * 에이전트가 서버의 현재 버전으로 써 둔 prd-current.json 만 읽는다. 이번 옮기기 결과(out/prd.json)와 그것으로 다시 만든 요구사항 목록 사본은 자식이 쓴 글이고,
 * 현재 동작(observed)은 사람이 확정한 말이 아니다. 짐작한 경로를 거기 적어 검사를 넘기지 못하게 뺀다(AHI-F2-06 리뷰).
 * MDI 는 기획서에 적힌 관리 경로 11곳을 API 정의서에 없다며 보류했고, 같은 경로를 부른 403 짝 케이스 11건은 모두 Pass 했다(AHI-F2-06)
 */
export function 기획서경로들(자료: string): string[][] {
  try {
    const 몸 = JSON.parse(안전히읽기(자료, 'prd-current.json', 읽기상한) ?? '{}') as { items?: unknown };
    const 항목들 = (Array.isArray(몸.items) ? 몸.items : []) as { status?: unknown; text?: unknown; basis?: unknown }[];
    const 글들 = 항목들.filter((x) => x?.status === 'CONFIRMED').flatMap((x) => [x.text, ...(Array.isArray(x.basis) ? x.basis.map((b: { quote?: unknown } | null) => b?.quote) : [])]);
    return 글경로들(글들.filter((g): g is string => typeof g === 'string'));
  } catch {
    // 깨진 파일이면 기획서 경로 없이 본다(막는 쪽이다)
    return [];
  }
}

/** 아는 경로 — 애플리케이션 가이드 경로와 앱 조작 맵 API 줄(받은 맵 · 이번 줄) */
export function 아는경로들(자료: string, 가이드글: string | null): string[][] {
  const 맵 = 맵읽기(안전히읽기(자료, 맵이름, 읽기상한) ?? '').filter((r) => r.kind === 'API').map((r) => r.action.split(' ')[1] ?? '');
  let 이번: string[] = [];
  try {
    const rows = (JSON.parse(안전히읽기(자료, 'app-route.json', 4_000_000) ?? '{}') as { rows?: { kind?: unknown; action?: unknown }[] }).rows ?? [];
    이번 = rows.filter((r) => r.kind === 'API' && typeof r.action === 'string').map((r) => String(r.action).split(' ')[1] ?? '');
  } catch {
    // 이번 줄 파일이 깨졌으면 받은 맵 · 가이드로만 본다
  }
  return [...가이드경로들(자료, 가이드글), ...[...맵, ...이번].map(경로칸).filter((x): x is string[] => x !== null && x.length > 0)];
}

/**
 * 이번에 바뀐 도우미 파일이 부르는 경로 가운데 가이드 · 맵에 없는 것. 기준 글에 이미 있던 경로는 앞 작성 것이라 안 본다.
 * 칸이 없는 경로(`new URL('/', base)`)는 무엇과도 맞출 수 없어 안 본다
 */
export function 가이드밖경로(
  도우미들: readonly 바뀐글[],
  아는: readonly string[][],
  기준글들: ReadonlyMap<string, string> | null = null,
  API함수들: ReadonlySet<string> = new Set(),
): string[] {
  return 도우미들.flatMap((d) => {
    const 기준글 = 기준글들?.get(d.경로);
    const 있던 = 기준글 === undefined ? [] : 앱부르는경로들(기준글, API함수들).map((p) => 경로칸(p.주소)).filter((x): x is string[] => x !== null);
    return 앱부르는경로들(d.글, API함수들).flatMap(({ 주소, 줄 }) => {
      const 칸 = 경로칸(주소);
      if (칸 === null || 칸.length === 0 || 아는.some((a) => 같은길(칸, a)) || 있던.some((a) => 같은길(칸, a))) return [];
      return [`${d.경로}:${String(줄)} ${주소.slice(0, 80)} — 애플리케이션 가이드에도 앱 조작 맵 API 줄에도 기획서 확정 항목에도 없는 경로다. 경로를 짐작하지 않는다. 가이드 · 맵 · 기획서에 있는 경로로 변경하거나, 만들 경로가 없으면 ${제외안내}`];
    });
  });
}

interface 결과 {
  이름: string;
  ok: boolean;
  줄들: string[];
  경고?: boolean;
}

/**
 * 빠른 검사 `마지막` 의 앱 준비 도우미 줄. 이번에 바뀐 케이스가 부르는 준비 도우미의 근거, 바뀐 도우미 · 케이스가 부르는 경로, 디바이스에서 Pass 한 케이스(`Pass파일들` · 저장소 기준 경로)의 준비 도우미 데이터 세팅 줄이다 (작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10).
 * 바뀐 파일을 못 읽으면 앞 작성 케이스 · 도우미가 섞여 건너뛴다. 기준 글을 못 읽으면 앞 작성 부르기를 못 가려 경고로만 낸다. 아는 경로가 하나도 없으면(가이드가 그림 첨부뿐) 경로 대조도 경고로만 낸다
 */
export function 앱준비결과(
  트리: string,
  바뀐: string[] | { 이유: string } | null,
  폴더: string,
  접두사: string,
  자료: string,
  기준읽기: (경로들: string[]) => Map<string, string> | { 이유: string },
  Pass파일들: ReadonlySet<string> = new Set(),
): 결과[] {
  if (바뀐 === null || '이유' in 바뀐) return [{ 이름: '앱 준비 도우미', ok: true, 경고: true, 줄들: [`바뀐 파일을 못 읽어 건너뛰었다${바뀐 === null ? '' : ` — ${바뀐.이유}`}`] }];
  const 읽기 = (경로들: readonly string[]): 바뀐글[] => 경로들.filter((f) => existsSync(join(트리, f))).map((f) => ({ 경로: f, 글: readFileSync(join(트리, f), 'utf8') }));
  const 도우미폴더 = join('tests', 폴더, 'helpers');
  const 도우미파일인가 = (f: string): boolean => f.startsWith(`${도우미폴더}/`) && f.endsWith('.ts') && !f.endsWith('.test.ts');
  const 케이스경로 = 바뀐.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts'));
  const 도우미경로 = 바뀐.filter(도우미파일인가);
  const 기준 = 기준읽기([...케이스경로, ...도우미경로]);
  const 못가림 = !(기준 instanceof Map);
  const 기준글 = 기준 instanceof Map ? 기준 : null;
  // API 를 부르는 도우미는 폴더의 도우미 전부에서 가린다. 앞 작성이 쓴 도우미를 이번 케이스가 부른다
  const 읽은 = 도우미읽기(existsSync(join(트리, 도우미폴더)) ? 읽기(readdirSync(join(트리, 도우미폴더)).map((f) => join(도우미폴더, f)).filter(도우미파일인가)) : []);
  // 디바이스 객체를 받는 도우미는 첫 인자가 request 여도 불러 보기 명령이 못 불러 근거를 만들 수 없다
  const 도우미인가 = (이름: string): boolean => !읽은.디바이스.has(이름) && 도우미찾기(트리, 폴더, 이름) !== null;
  const 케이스글 = 읽기(케이스경로);
  const 근거없음 = 근거없는준비(케이스글, 근거도우미들(자료), 폴더, 도우미인가, 읽은.대상, 기준글, 읽은.갈린);
  const 세팅 = 세팅줄없는준비(케이스글, Pass파일들, 자료, 도우미인가, 읽은.대상, 기준글, 읽은.갈린);
  const 가이드 = join(트리, 'docs', 'cases', `${접두사}.guide.md`);
  const 아는 = 아는경로들(자료, existsSync(가이드) ? readFileSync(가이드, 'utf8') : null);
  // 케이스 파일이 감싼 함수 · request 메서드에 직접 넘긴 경로도 본다(2026-12-04 LEFT-F1-34). 기획서 확정 항목 경로도 아는 경로지만, 가이드 · 맵이 비면 지금처럼 경고로만 낸다
  const 경로밖 = 가이드밖경로([...읽기(도우미경로), ...케이스글], [...아는, ...기획서경로들(자료)], 기준글, 읽은.부른다);
  const 경로경고 = 아는.length === 0 || 못가림;
  return [
    { 이름: '앱 준비 도우미 근거', ok: 근거없음.length === 0 || 못가림, 경고: 근거없음.length > 0 && 못가림, 줄들: 근거없음 },
    { 이름: '앱 준비 도우미 경로', ok: 경로밖.length === 0 || 경로경고, 경고: 경로밖.length > 0 && 경로경고, 줄들: 경로밖 },
    { 이름: '앱 준비 도우미 세팅 줄', ok: 세팅.없음.length === 0 || 못가림, 경고: 세팅.없음.length > 0 && 못가림, 줄들: 세팅.없음 },
    ...(세팅.화면키.length === 0 ? [] : [{ 이름: '앱 준비 도우미 세팅 줄 화면 키', ok: true, 경고: true, 줄들: 세팅.화면키 }]),
  ];
}
