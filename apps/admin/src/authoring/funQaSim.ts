// fun QA 시뮬 리포트의 상세(sim) 모양과 검사. [fun QA] 화면이 시안대로 그리는 재료다: 클리어 매트릭스 · 팀 구성 티어 · 웨이브별 거점 HP · 최적 배치 · 역할 분담 · 로드아웃 순위 · 자원 공유 비교 (결정 47 · 2026-12-08 사용자 "시안대로")
// DB · 서버 틀을 import 하지 않는다. 작성 에이전트와 화면이 같이 부른다

/** 모델 좌표 [x, z] */
export type 시뮬점 = [number, number];

export interface 시뮬맵 {
  /** stages key 의 앞부분(`<맵 키>@NP` 의 맵 키) */
  key: string;
  /** 지킬 대상 최대 체력 — 웨이브별 거점 HP 세로축 */
  baseHp: number;
  base: 시뮬점 | null;
  /** 적이 오는 길 */
  paths: { name: string; points: 시뮬점[] }[];
}

export interface 시뮬팀 {
  team: string[];
  /** skip 은 더 작은 인원이 클리어율 문턱 이상으로 클리어해 건너뛴 팀(클리어 추정) */
  result: 'clear' | 'fail' | 'skip';
  /** 클리어율 % */
  rate: number;
  /** 최선 작전이 넘긴 웨이브 수 */
  reached: number;
  power: number | null;
}

export interface 시뮬칸 {
  /** stages 의 key */
  stage: string;
  waves: number;
  reached: number;
  /** 최선 작전에서 웨이브마다 끝난 때의 거점 HP(설치물이 없는 게임은 팀 HP) */
  hp: number[];
  teams: 시뮬팀[];
  /** 최선 작전이 심은 설치물. cat 은 0 부터인 캐릭터 번호 */
  plants: { cat: number; kind: string; level: number; at: 시뮬점 }[];
  actions: { cat: number; name: string; role: string; lane: string; attack: number; plant: number; grow: number; feed: number; pick: number }[];
  loadouts: { cat: number; name: string; ranks: { loadout: string; clear: boolean; rate: number; reached: number }[] }[];
  /** 같은 최선 작전을 재화를 팀이 같이 쓰게 다시 실행한 결과. 1P 는 null */
  shared: { clear: boolean; reached: number } | null;
  /** 최선 작전을 디바이스에서 실제로 한 번 플레이한 결과. 플레이한 칸만 있다(2026-12-14 전은 시뮬이 클리어한 칸만 · 2026-12-13 전은 1P 칸만)(none 은 플레이하지 못한 칸 · why 가 이유) */
  actual?: 시뮬실제;
  /** 최선 작전을 도우미 실력 분포에서 뽑아 실행한 몬테카를로. 있으면 stages 줄의 plays · cleared 가 runs · wins 다(결정 48) */
  mc?: 시뮬몬테;
}

export interface 시뮬몬테 {
  runs: number;
  wins: number;
  /** 웨이브마다 그 웨이브에서 진 회차 비율 0~1 */
  waveLoss: number[];
}

/** fun QA 가 스스로 배운 것 — 게임 규칙 · 도우미 실력 · 엔진 싱크와 사람 정답지 비교 (게임-결정 48) */
export interface 시뮬배움 {
  /** map 이 null 이면 모든 맵에 같은 규칙 */
  rules: { map: string | null; text: string; source: string; status: 'code' | 'measured' | 'assumed' }[];
  /** 행동 종류마다 된 비율(ok / tries)과 손 시간 가운데값(초) */
  hand: { action: string; tries: number; ok: number; sec: number }[];
  /** sync 는 측정 기록이 없으면 null 이고 그때만 why 가 있다. refSync 는 사람 실제 플레이 기록을 AI 세계 코드로 재현한 엔진 싱크 */
  maps: { map: string; sync: number | null; why: string | null; refSync: number | null }[];
  /** 칸마다 사람 최선 작전의 클리어율. 사람 데이터가 없으면 빈 배열 */
  reference: { stage: string; clear: number; plan: string }[];
}

export interface 시뮬실제 {
  result: 'clear' | 'fail' | 'none';
  reached: number;
  /** 웨이브마다 끝난 때의 거점 HP. 무너진 웨이브는 0 */
  hp: number[];
  /** 게임에 들어간 때부터 끝날 때까지 초 */
  sec: number;
  /** 실패 · 못 한 이유. 클리어면 null */
  why: string | null;
  /**
   * Device VISION PC 녹화 번호와 그 녹화 시작부터 이 칸 시작 · 끝까지 초. 녹화는 3분 조각(video-1.mp4 …)이라 화면이 조각을 찾아 그 안의 초로 간다.
   * to 는 마지막 조각이 끝난 때다. 부르기 사이에 게임이 일시정지된 채 녹화가 흘러 to - from 이 sec 보다 길다
   */
  video?: { session: string; from: number; to: number };
}

export interface 시뮬상세 {
  maps: 시뮬맵[];
  cells: 시뮬칸[];
  learn?: 시뮬배움;
}

/**
 * 설치물이 없는 게임(보스전처럼 캐릭터가 쓰러지면 지는 게임)인가. 리포트에 게임 종류 필드가 없어 어느 칸에도 심은 자리 · 로드아웃 비교가 없는지로 판단한다.
 * 화면과 실제 플레이만 다시 하는 측정이 HP 를 "팀 HP" 로 부를지 정한다(2026-12-20 사용자). 설계서가 있는 곳은 설계서 설치물 목록으로 정한다
 */
export const 설치물없음 = (sim: 시뮬상세): boolean => sim.cells.every((c) => c.plants.length === 0 && c.loadouts.length === 0);

/** 시뮬상세만들기가 같은 상한으로 자른다. 하나라도 넘으면 리포트 전체가 거절된다 */
export const 시뮬상한 = { 맵: 100, 길: 20, 점: 300, 칸: 100, 팀: 100, 설치: 120, 캐릭터: 8, 순위: 30, 웨이브: 100, 글: 100, 이유: 300, 규칙: 300, 행동: 30 } as const;
const 상한 = 시뮬상한;
const 객체 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** 정한 칸만 — 리포트의 다른 객체처럼 모르는 칸을 거절한다 */
const 칸만 = (o: Record<string, unknown>, 키들: readonly string[]): boolean => Object.keys(o).every((k) => 키들.includes(k));
const 수 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 정수 = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const 글 = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 상한.글;
const 점 = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && v.every(수);
const 목록 = (v: unknown, 끝: number): v is unknown[] => Array.isArray(v) && v.length <= 끝;
const 비율 = (v: unknown): v is number => 수(v) && v >= 0 && v <= 1;
const 긴글 = (v: unknown, 끝: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= 끝;
/** VISION 녹화 번호(hold-<uuid>) — 서버가 VISION 주소에 그대로 넣어 / · . 은 받지 않는다 */
export const 녹화번호 = /^[A-Za-z0-9-]{1,80}$/;

/** 맞으면 null, 틀리면 이유 한 줄. stages 의 key 목록을 받아 칸이 가리키는 stage 가 있는지 본다 */
export function 시뮬검사(v: unknown, 칸키들: ReadonlySet<string>): string | null {
  if (!객체(v) || !칸만(v, ['maps', 'cells', 'learn']) || !목록(v.maps, 상한.맵) || !목록(v.cells, 상한.칸)) return `sim 은 { maps(~${상한.맵}), cells(~${상한.칸}), learn? } 다`;
  for (const m of v.maps) {
    if (!객체(m) || !칸만(m, ['key', 'baseHp', 'base', 'paths']) || !글(m.key) || !수(m.baseHp) || m.baseHp <= 0 || !(m.base === null || 점(m.base)) || !목록(m.paths, 상한.길)) return 'sim.maps 줄은 key · baseHp(0 보다 큰 수) · base([x, z] | null) · paths 다';
    if (!m.paths.every((p) => 객체(p) && 칸만(p, ['name', 'points']) && 글(p.name) && 목록(p.points, 상한.점) && p.points.every(점))) return `sim.maps ${m.key} 의 paths 는 { name, points: [x, z][] } 다`;
  }
  const 본칸 = new Set<string>();
  for (const c of v.cells) {
    if (!객체(c) || !칸만(c, ['stage', 'waves', 'reached', 'hp', 'teams', 'plants', 'actions', 'loadouts', 'shared', 'actual', 'mc']) || typeof c.stage !== 'string' || !칸키들.has(c.stage) || 본칸.has(c.stage)) return `sim.cells 의 stage 는 stages 의 key 이고 겹치지 않는다(${객체(c) ? String(c.stage) : '?'})`;
    본칸.add(c.stage);
    const 왜 = 칸검사(c);
    if (왜 !== null) return `sim.cells ${c.stage} — ${왜}`;
  }
  if (v.learn !== undefined) {
    const 왜 = 배움검사(v.learn, new Set(v.maps.map((m) => (m as { key: string }).key)), 칸키들);
    if (왜 !== null) return `sim.learn — ${왜}`;
  }
  return null;
}

function 배움검사(v: unknown, 맵키들: ReadonlySet<string>, 칸키들: ReadonlySet<string>): string | null {
  if (!객체(v) || !칸만(v, ['rules', 'hand', 'maps', 'reference']) || !목록(v.rules, 상한.규칙) || !목록(v.hand, 상한.행동) || !목록(v.maps, 상한.맵) || !목록(v.reference, 상한.칸)) return `{ rules(~${상한.규칙}), hand(~${상한.행동}), maps(~${상한.맵}), reference(~${상한.칸}) } 다`;
  if (!v.rules.every((r) => 객체(r) && 칸만(r, ['map', 'text', 'source', 'status']) && (r.map === null || 맵키들.has(r.map as string)) && 긴글(r.text, 상한.이유) && 긴글(r.source, 상한.이유) && ['code', 'measured', 'assumed'].includes(r.status as string))) return `rules 줄은 map(sim.maps 의 key | null) · text · source(1~${상한.이유}자) · status(code|measured|assumed) 다`;
  if (!v.hand.every((h) => 객체(h) && 칸만(h, ['action', 'tries', 'ok', 'sec']) && 긴글(h.action, 50) && 정수(h.tries) && 정수(h.ok) && h.ok <= h.tries && 수(h.sec) && h.sec >= 0)) return 'hand 줄은 action(1~50자) · tries · ok(0 ~ tries 정수) · sec(0 이상) 다';
  const 본맵 = new Set<string>();
  for (const m of v.maps) {
    if (!객체(m) || !칸만(m, ['map', 'sync', 'why', 'refSync']) || typeof m.map !== 'string' || !맵키들.has(m.map) || 본맵.has(m.map)) return `maps 의 map 은 sim.maps 의 key 이고 겹치지 않는다(${객체(m) ? String(m.map) : '?'})`;
    본맵.add(m.map);
    const 이유맞음 = m.sync === null ? 긴글(m.why, 상한.이유) : 비율(m.sync) && m.why === null;
    if (!이유맞음 || !(m.refSync === null || 비율(m.refSync))) return `maps ${m.map} 의 sync · refSync 는 0~1 | null 이고 why(1~${상한.이유}자)는 sync 가 null 일 때만 있다`;
  }
  const 본칸 = new Set<string>();
  for (const r of v.reference) {
    if (!객체(r) || !칸만(r, ['stage', 'clear', 'plan']) || typeof r.stage !== 'string' || !칸키들.has(r.stage) || 본칸.has(r.stage) || !비율(r.clear) || !긴글(r.plan, 100)) return `reference 줄은 stage(stages 의 key · 겹치지 않음) · clear(0~1) · plan(1~100자) 다(${객체(r) ? String(r.stage) : '?'})`;
    본칸.add(r.stage);
  }
  return null;
}

function 칸검사(c: Record<string, unknown>): string | null {
  if (!정수(c.waves) || !정수(c.reached) || !목록(c.hp, 상한.웨이브) || !c.hp.every(수)) return 'waves · reached 는 0 이상 정수, hp 는 수 목록이다';
  if (!목록(c.teams, 상한.팀) || !c.teams.every((t) => 객체(t) && 칸만(t, ['team', 'result', 'rate', 'reached', 'power']) && 목록(t.team, 상한.캐릭터) && t.team.every(글) && ['clear', 'fail', 'skip'].includes(t.result as string) && 수(t.rate) && 정수(t.reached) && (t.power === null || (수(t.power) && t.power > 0)))) return 'teams 줄은 team · result(clear|fail|skip) · rate · reached · power(수 | null) 다';
  if (!목록(c.plants, 상한.설치) || !c.plants.every((p) => 객체(p) && 칸만(p, ['cat', 'kind', 'level', 'at']) && 정수(p.cat) && 글(p.kind) && 정수(p.level) && 점(p.at))) return 'plants 줄은 cat · kind · level · at([x, z]) 다';
  if (!목록(c.actions, 상한.캐릭터) || !c.actions.every((a) => 객체(a) && 칸만(a, ['cat', 'name', 'role', 'lane', 'attack', 'plant', 'grow', 'feed', 'pick']) && 정수(a.cat) && 글(a.name) && 글(a.role) && 글(a.lane) && ['attack', 'plant', 'grow', 'feed', 'pick'].every((k) => 정수(a[k])))) return 'actions 줄은 cat · name · role · lane · attack · plant · grow · feed · pick 이다';
  if (!목록(c.loadouts, 상한.캐릭터) || !c.loadouts.every((l) => 객체(l) && 칸만(l, ['cat', 'name', 'ranks']) && 정수(l.cat) && 글(l.name) && 목록(l.ranks, 상한.순위) && l.ranks.every((r) => 객체(r) && 칸만(r, ['loadout', 'clear', 'rate', 'reached']) && 글(r.loadout) && typeof r.clear === 'boolean' && 수(r.rate) && 정수(r.reached)))) return 'loadouts 줄은 cat · name · ranks[{ loadout, clear, rate, reached }] 다';
  if (!(c.shared === null || (객체(c.shared) && 칸만(c.shared, ['clear', 'reached']) && typeof c.shared.clear === 'boolean' && 정수(c.shared.reached)))) return 'shared 는 { clear, reached } | null 이다';
  const a = c.actual;
  if (a !== undefined && !(객체(a) && 칸만(a, ['result', 'reached', 'hp', 'sec', 'why', 'video']) && ['clear', 'fail', 'none'].includes(a.result as string) && 정수(a.reached) && 목록(a.hp, 상한.웨이브) && a.hp.every(수) && 수(a.sec) && a.sec >= 0 && (a.why === null || (typeof a.why === 'string' && a.why.length > 0 && a.why.length <= 상한.이유)) && (a.video === undefined || (객체(a.video) && 칸만(a.video, ['session', 'from', 'to']) && typeof a.video.session === 'string' && 녹화번호.test(a.video.session) && 수(a.video.from) && a.video.from >= 0 && 수(a.video.to) && a.video.to >= a.video.from)))) return `actual 은 { result(clear|fail|none), reached, hp, sec(0 이상), why(~${상한.이유}자 | null), video?({ session, from(0 이상), to(from 이상) }) } 이다`;
  const m = c.mc;
  // 진 회차는 한 웨이브에서만 지므로 웨이브별 패배 비율의 합은 진 비율(1 - wins / runs)을 넘지 않는다. 소수 오차만 봐준다
  if (m !== undefined && !(객체(m) && 칸만(m, ['runs', 'wins', 'waveLoss']) && 정수(m.runs) && m.runs >= 1 && 정수(m.wins) && m.wins <= m.runs && 목록(m.waveLoss, 상한.웨이브) && m.waveLoss.length === c.waves && m.waveLoss.every(비율) && m.waveLoss.reduce((a, x) => a + x, 0) <= 1 - m.wins / m.runs + 1e-9)) return `mc 는 { runs(1 이상 정수), wins(0 ~ runs), waveLoss(웨이브 수만큼 0~1 · 합은 진 비율 이하) } 이다`;
  return null;
}
