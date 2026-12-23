// 비전 ui-check.json 을 읽고, 찍힌 화면마다 화면 열쇠와 단계를 찾는다 (도메인/호환성 §3.13 「화면 찾기」 · 비전 안내서 10절 「UI 점검」)

import { 주소틀 } from '../../../../scripts/authoring-crawl-rules.js';

export type 점검상태 = 'checking' | 'done' | 'failed' | 'limit';

export interface 의심 {
  kind: string;
  box: number[];
  note: string;
}

export interface 점검화면 {
  before: string;
  at: string;
  status: 'done' | 'failed' | 'skipped';
  issues: 의심[];
  file?: string;
  locator?: { using: string; value: string };
  url?: string;
  /**
   * scene · paths 는 PC 게임만 — 찍을 때 SDK 가 알려 준 장면 이름과, 보이는 글자나 조작 요소가 자기나 그 아래에 있는 오브젝트 경로(루트에서 4단계 이하) (§3.13 "화면 찾기" "PC 장면 단서").
   * visibleOnly 는 paths 가 이미 보이는 경로뿐일 때 true 다(새 SDK). 없으면 옛 SDK 라 숨긴 창도 들어 있다 (결정 19)
   */
  game?: { target?: string; scene?: string; paths?: string[]; visibleOnly?: boolean };
  /** 두 번째 그림 — 찍은 시각과, 의심이 나온 줄만 남긴 그림 ui-NNN-b.png (§3.13 "두 장 판정") */
  second?: { at: string; file?: string };
}

export interface 점검파일 {
  status: 점검상태;
  /** 연결 하나의 화면 수 상한에 걸렸을 때만 — at 은 처음 버린 화면의 때다 (비전 안내서 10절) */
  capped?: { max: number; at: string };
  screens: 점검화면[];
}

const 글자 = (v: unknown): v is string => typeof v === 'string';
const 객체 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
// 비전이 남긴 그림만 내준다 — 파일 이름으로 폴더 밖을 가리키지 못하게 형태를 못 박는다 (러너 farmUiCheck.ts 점검화면이름과 같다)
export const 그림이름 = /^ui-[\w-]+\.png$/;

function 게임단서(v: unknown): 점검화면['game'] | undefined {
  if (!객체(v)) return undefined;
  const paths = Array.isArray(v.paths) ? v.paths.filter(글자) : undefined;
  const g = {
    ...(글자(v.target) && { target: v.target }),
    ...(글자(v.scene) && { scene: v.scene }),
    ...(paths !== undefined && { paths }),
    ...(v.visibleOnly === true && { visibleOnly: true }),
  };
  return Object.keys(g).length === 0 ? undefined : g;
}

function 화면하나(v: unknown): 점검화면 | null {
  if (!객체(v) || !글자(v.at) || Number.isNaN(Date.parse(v.at))) return null;
  const status = v.status === 'done' || v.status === 'failed' || v.status === 'skipped' ? v.status : null;
  if (status === null) return null;
  const issues = (Array.isArray(v.issues) ? v.issues : []).flatMap((i): 의심[] =>
    객체(i) && 글자(i.kind) ? [{ kind: i.kind, box: Array.isArray(i.box) ? i.box.filter((n): n is number => typeof n === 'number') : [], note: 글자(i.note) ? i.note : '' }] : [],
  );
  return {
    before: 글자(v.before) ? v.before : '',
    at: v.at,
    status,
    issues,
    ...(글자(v.file) && 그림이름.test(v.file) && { file: v.file }),
    ...(객체(v.locator) && 글자(v.locator.using) && 글자(v.locator.value) && { locator: { using: v.locator.using, value: v.locator.value } }),
    ...(글자(v.url) && { url: v.url }),
    ...(게임단서(v.game) !== undefined && { game: 게임단서(v.game) }),
    ...(객체(v.second) && 글자(v.second.at) && !Number.isNaN(Date.parse(v.second.at)) && {
      second: { at: v.second.at, ...(글자(v.second.file) && 그림이름.test(v.second.file) && { file: v.second.file }) },
    }),
  };
}

/** 형태가 틀린 파일은 null, 형태가 틀린 화면 줄은 버린다 */
export function 점검읽기(raw: unknown): 점검파일 | null {
  if (!객체(raw)) return null;
  const status = raw.status;
  if (status !== 'checking' && status !== 'done' && status !== 'failed' && status !== 'limit') return null;
  const c = raw.capped;
  const 걸림 = 객체(c) && Number.isInteger(c.max) && (c.max as number) > 0 && 글자(c.at) && !Number.isNaN(Date.parse(c.at));
  return { status, ...(걸림 && { capped: { max: c.max as number, at: c.at as string } }), screens: (Array.isArray(raw.screens) ? raw.screens : []).flatMap((s) => { const x = 화면하나(s); return x === null ? [] : [x]; }) };
}

/**
 * 찍은 시각(at)과 상한에 걸린 시각을 VISION 시계에서 이 서버 시계로 옮긴다. 단계 시작 시각은 서버 시계라 그대로 비교하면 VISION 시계가 늦은 만큼 앞 단계 · 앞 케이스로 밀린다
 * (실행 21269 는 4.3초 늦어 [게임 가이드] 그림이 앞 케이스의 메뉴 화면으로 저장됐다). second.at 은 at 과의 차이로만 쓰여(runView 두번째읽기) 그대로 둔다
 */
export function 시각맞추기(점검: 점검파일, 시계차: number): 점검파일 {
  const 옮김 = (at: string) => new Date(Date.parse(at) + 시계차).toISOString();
  return { ...점검, ...(점검.capped !== undefined && { capped: { ...점검.capped, at: 옮김(점검.capped.at) } }), screens: 점검.screens.map((s) => ({ ...s, at: 옮김(s.at) })) };
}

/** 그 케이스가 쓰는 화면 파일 하나 — key 는 화면 주소를 주소틀로 바꾼 것, 글은 파일 내용 */
export interface 화면파일 {
  file: string;
  key: string;
  글: string;
}

const 이스케이프 = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// 짧은 id(title)가 긴 id(sub_title) 안에서 맞지 않게 앞뒤가 단어 글자가 아니어야 한다
const 담았나 = (글: string, 값: string) => 값 !== '' && new RegExp(`(^|[^\\w])${이스케이프(값)}($|[^\\w])`).test(글);

/** 둘 이상이면 앞 화면 줄의 파일을 따르고, 그래도 둘이면 모른다 */
function 하나로(후보: 화면파일[], 앞파일: string | null): 화면파일 | null {
  if (후보.length === 1) return 후보[0]!;
  return 후보.find((f) => f.file === 앞파일) ?? null;
}

/**
 * 찍힌 화면의 열쇠. 웹은 주소, 앱은 누른 요소의 locator 를 가진 화면 파일, 게임은 대상 경로 아래 창 · 대상 이름을 가진 파일이다.
 * 앱은 그 케이스의 화면 파일에 하나도 없으면 같은 애플리케이션의 다른 화면 파일(앱파일들)에서 한 번 더 찾는다 —
 * 헬퍼(로그인 등)로만 지나는 화면은 지도 ② 가 케이스에 안 잇는다(작성 §3.6 「지도」).
 * 못 찾으면 key 가 null 이다. file 은 다음 화면 줄이 「앞 화면 줄과 같은 파일」을 고를 때 쓴다
 */
export function 열쇠찾기(s: 점검화면, 파일들: readonly 화면파일[], 앞파일: string | null, 앱파일들: readonly 화면파일[] = []): { key: string | null; file: string | null } {
  if (s.url !== undefined) return { key: 주소틀(s.url), file: null };
  let 고른: 화면파일 | null = null;
  if (s.locator !== undefined) {
    // 팜은 짧은 id 에 패키지를 붙여 보낸다(com.x:id/cart) — 화면 파일에는 짧은 쪽(id=cart)이 적힌다
    const 값들 = [s.locator.value, s.locator.value.replace(/^.*:id\//, '')];
    const 맞나 = (f: 화면파일) => 값들.some((v) => 담았나(f.글, v));
    const 케이스쪽 = 파일들.filter(맞나);
    고른 = 하나로(케이스쪽.length > 0 ? 케이스쪽 : 앱파일들.filter(맞나), 앞파일);
  } else if (s.game !== undefined) {
    const t = s.game.target;
    if (t === undefined) {
      // 대상이 없는 명령(키 · 포인터) — 아래 장면 단서로만 찾는다
    } else if (t.startsWith('/')) {
      // 경로면 그 아래인 창 가운데 가장 깊은 것 — 창 열쇠는 game:<장면>/<창 경로> 다
      const 아래 = 파일들
        .map((f) => ({ f, 길: f.key.startsWith('game:') ? f.key.replace(/^game:[^/]*/, '') : '' }))
        .filter((x) => x.길 !== '' && (t === x.길 || t.startsWith(`${x.길}/`)))
        .sort((a, b) => b.길.length - a.길.length);
      고른 = 아래.length === 0 ? null : 하나로(아래.filter((x) => x.길.length === 아래[0]!.길.length).map((x) => x.f), 앞파일);
    } else {
      고른 = 하나로(파일들.filter((f) => 담았나(f.글, t)), 앞파일);
    }
    // target 으로 못 정하면 PC 장면 단서로 정한다. 케이스 화면 파일에 맞는 것이 없으면 앱과 같이 같은 애플리케이션 화면 파일에서 한 번 더 찾는다
    if (고른 === null && s.game.scene !== undefined) {
      const 케이스쪽 = 장면후보(s.game.scene, s.game.paths ?? [], 파일들);
      고른 = 하나로(케이스쪽.length > 0 ? 케이스쪽 : 장면후보(s.game.scene, s.game.paths ?? [], 앱파일들), 앞파일);
    }
  }
  return 고른 === null ? { key: null, file: null } : { key: 고른.key, file: 고른.file };
}

// VISION 이 오브젝트 경로를 루트에서 4단계까지만 싣는다 — 더 깊은 창은 앞 4단계로 비교한다
const 단서깊이 = 4;

/**
 * 장면이 같거나 * 인 창(game:<장면>/<창 경로>) 가운데 창 경로가 paths 에 든 가장 깊은 것들. 없으면 장면만인 화면 파일(game:<장면>)이다.
 * 켜져 있지만 속이 빈 창은 VISION 이 paths 에서 뺀다. 전투 그림은 3D 오브젝트 경로가 상한 500개를 채워 창 아래 경로가 실리지 않아(실행 21269) 여기서는 빈 창과 열린 창을 구분할 수 없었다.
 * ponytail: 늘 떠 있는 HUD 가 열린 팝업보다 깊으면 HUD 가 선택된다. 첫 실측(CUX-F5-01)에서 보고 정한다
 */
function 장면후보(scene: string, paths: readonly string[], 파일들: readonly 화면파일[]): 화면파일[] {
  const 보임 = new Set(paths);
  const 창들 = 파일들.flatMap((f) => {
    const m = /^game:([^/]*)(\/.*)?$/.exec(f.key);
    if (m === null || (m[1] !== scene && m[1] !== '*')) return [];
    if (m[2] === undefined) return [{ f, 깊이: 0 }];
    const 마디 = m[2].split('/').slice(1, 단서깊이 + 1);
    // 장소(game:World/zone:…)는 창이 아니다 — 찍힌 화면은 창으로만 찾는다 (§3.13 "자동 선택")
    if (마디[0]?.startsWith('zone:') === true || !보임.has(`/${마디.join('/')}`)) return [];
    return [{ f, 깊이: 마디.length }];
  });
  const 가장 = Math.max(-1, ...창들.map((x) => x.깊이));
  return 창들.filter((x) => x.깊이 === 가장).map((x) => x.f);
}

export interface 단계시간 {
  seq: number;
  durationMs: number;
  startedAt?: string;
}

/**
 * 찍은 시각이 든 단계(1부터). kit 이 단계마다 시작 시각을 실으면 그것으로 찾는다. 시각이 없는 옛 결과는 항목이 끝난 때에서
 * 거꾸로 걸린 시간을 빼 놓는다 — 끝난 때에 세션 정리가 끼어 단계가 앞으로 밀리는 근사다(2026-11-07 COMPAT-F1-08 시험).
 * 첫 단계보다 앞이면 첫 단계다. 단계가 없으면 null
 */
export function 단계찾기(at: number, 끝: number, 단계들: readonly 단계시간[]): number | null {
  if (단계들.length === 0) return null;
  let 든 = 단계들[0]!.seq;
  // 건너뛴 단계(E2E 체크를 푼 「만들기」)는 시각이 없지만 시간도 안 든다 — 시각 있는 단계만으로 찾는다
  const 시각단계 = 단계들.flatMap((s) => { const t = s.startedAt === undefined ? Number.NaN : Date.parse(s.startedAt); return Number.isNaN(t) ? [] : [{ seq: s.seq, t }]; });
  if (시각단계.length > 0) {
    든 = 시각단계[0]!.seq;
    for (const s of 시각단계) if (at >= s.t) 든 = s.seq;
    return 든;
  }
  let 시작 = 끝 - 단계들.reduce((a, s) => a + s.durationMs, 0);
  for (const s of 단계들) {
    if (at >= 시작) 든 = s.seq;
    시작 += s.durationMs;
  }
  return 든;
}

export interface 화면줄 {
  key: string;
  step: number | null;
  at: string;
  before: string;
  status: 점검화면['status'];
  issues: 의심[];
  file: string | null;
}

/**
 * 옛 SDK 로 빌드한 PC 게임의 장면 단서에서 숨긴 창으로 보이는 경로를 뺀다 (§3.13 "PC 장면 단서" · 결정 19).
 * 같은 점검 파일에서 장면이 같은 PC 화면 줄이 둘 이상이면 그 줄 모두의 paths 에 든 2단계 이상 경로를 뺀다. 루트 바로 아래 캔버스 · HUD(1단계)는 남긴다.
 * 실행 21266 에서 늘 켜져 있는 EndingUI(속이 빈 창) · SettingPanel(화면 밖에 둔 창)이 모든 그림의 paths 에 있어 전투 · 메뉴 그림이 거기 붙었다. 빈 창은 이제 VISION 이 뺀다.
 * ponytail: 한 연결 내내 열려 있던 팝업은 위 창으로, 숨긴 채 켜 둔 창은 실제로 열렸을 때도 빠진다. 게임을 새 SDK(visibleOnly)로 다시 빌드하면 이 규칙을 안 탄다
 */
export function 숨긴창빼기(점검: 점검파일): 점검파일 {
  const 장면줄 = new Map<string, Set<string>[]>();
  for (const s of 점검.screens) {
    const g = s.game;
    // 단서가 빈 줄(로딩 중 · SDK tree 실패)까지 넣으면 늘 있는 경로가 하나도 없어 규칙 전체가 꺼진다
    if (g?.scene === undefined || g.paths === undefined || g.paths.length === 0 || g.visibleOnly === true) continue;
    장면줄.set(g.scene, [...(장면줄.get(g.scene) ?? []), new Set(g.paths)]);
  }
  const 뺄것 = new Map<string, Set<string>>();
  for (const [장면, 줄들] of 장면줄) {
    if (줄들.length < 2) continue;
    const [첫, ...나머지] = 줄들;
    뺄것.set(장면, new Set([...첫!].filter((p) => p.split('/').length > 2 && 나머지.every((x) => x.has(p)))));
  }
  if (뺄것.size === 0) return 점검;
  return {
    ...점검,
    screens: 점검.screens.map((s) => {
      const g = s.game;
      const 뺄 = g?.scene === undefined || g.visibleOnly === true ? undefined : 뺄것.get(g.scene);
      return 뺄 === undefined || g?.paths === undefined ? s : { ...s, game: { ...g, paths: g.paths.filter((p) => !뺄.has(p)) } };
    }),
  };
}

/** 파일 하나의 화면 줄을 저장할 형태로. 못 찾은 화면은 unknown:<tcId>#<단계> 다 */
export function 화면줄들(점검: 점검파일, tcId: string, 파일들: readonly 화면파일[], 끝: number, 단계들: readonly 단계시간[], 앱파일들: readonly 화면파일[] = []): 화면줄[] {
  let 앞파일: string | null = null;
  return 숨긴창빼기(점검).screens.map((s) => {
    const 찾음 = 열쇠찾기(s, 파일들, 앞파일, 앱파일들);
    if (찾음.file !== null) 앞파일 = 찾음.file;
    const step = 단계찾기(Date.parse(s.at), 끝, 단계들);
    return { key: 찾음.key ?? `unknown:${tcId}#${step ?? 0}`, step, at: s.at, before: s.before, status: s.status, issues: s.issues, file: s.file ?? null };
  });
}

/** 프로시저의 절차 하나 — 절차 번호는 프로시저 전체에서 이어지고 tcId 는 그 절차가 든 케이스다 */
export interface 케이스단계 extends 단계시간 {
  tcId: string;
}

/** 화면 수 상한에 걸린 때 돌던 케이스 — 그 케이스의 남은 화면과 같은 연결의 뒤 케이스 화면은 점검하지 못했다. 안 걸렸으면 null */
export function 한도케이스(점검: 점검파일, 케이스들: readonly string[], 끝: number, 단계들: readonly 케이스단계[]): { tcId: string; max: number } | null {
  if (점검.capped === undefined) return null;
  const step = 단계찾기(Date.parse(점검.capped.at), 끝, 단계들);
  const 든 = 단계들.find((x) => x.seq === step)?.tcId;
  // 실행에 안 든 케이스(지운 케이스)의 절차면 첫 케이스다 — 프로시저화면줄들과 같은 고르기라야 표시가 사라지지 않는다
  const tcId = 케이스들.find((x) => x === 든) ?? 케이스들[0];
  return tcId === undefined ? null : { tcId, max: 점검.capped.max };
}

/**
 * 프로시저 하나의 점검 파일을 케이스마다 나눈다. 찍은 시각이 든 절차의 케이스 것이고, 열쇠는 그 케이스의 화면 파일에서 찾는다.
 * 절차가 없으면 첫 케이스 것이다. 못 찾은 화면은 unknown:<그 케이스>#<단계> 다
 */
export function 프로시저화면줄들(
  점검: 점검파일,
  케이스들: readonly { tcId: string; 파일들: readonly 화면파일[] }[],
  끝: number,
  단계들: readonly 케이스단계[],
  앱파일들: readonly 화면파일[] = [],
): Map<string, 화면줄[]> {
  const 나눔 = new Map<string, 화면줄[]>(케이스들.map((c) => [c.tcId, []]));
  let 앞파일: string | null = null;
  for (const s of 숨긴창빼기(점검).screens) {
    const step = 단계찾기(Date.parse(s.at), 끝, 단계들);
    const 든 = 단계들.find((x) => x.seq === step)?.tcId;
    const c = 케이스들.find((x) => x.tcId === 든) ?? 케이스들[0];
    if (c === undefined) break;
    const 찾음 = 열쇠찾기(s, c.파일들, 앞파일, 앱파일들);
    if (찾음.file !== null) 앞파일 = 찾음.file;
    나눔.get(c.tcId)?.push({ key: 찾음.key ?? `unknown:${c.tcId}#${step ?? 0}`, step, at: s.at, before: s.before, status: s.status, issues: s.issues, file: s.file ?? null });
  }
  return 나눔;
}
