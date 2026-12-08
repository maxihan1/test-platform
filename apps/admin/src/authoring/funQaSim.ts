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
  /** 최선 작전에서 웨이브마다 끝난 때의 거점 HP */
  hp: number[];
  teams: 시뮬팀[];
  /** 최선 작전이 심은 설치물. cat 은 0 부터인 캐릭터 번호 */
  plants: { cat: number; kind: string; level: number; at: 시뮬점 }[];
  actions: { cat: number; name: string; role: string; lane: string; attack: number; plant: number; grow: number; feed: number; pick: number }[];
  loadouts: { cat: number; name: string; ranks: { loadout: string; clear: boolean; rate: number; reached: number }[] }[];
  /** 같은 최선 작전을 재화를 팀이 같이 쓰게 다시 실행한 결과. 1P 는 null */
  shared: { clear: boolean; reached: number } | null;
  /** 최선 작전을 디바이스에서 실제로 한 번 플레이한 결과. 1P 로 클리어한 칸만 있다(none 은 플레이하지 못한 칸 · why 가 이유) */
  actual?: 시뮬실제;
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
}

export interface 시뮬상세 {
  maps: 시뮬맵[];
  cells: 시뮬칸[];
}

/** 시뮬상세만들기가 같은 상한으로 자른다. 하나라도 넘으면 리포트 전체가 거절된다 */
export const 시뮬상한 = { 맵: 100, 길: 20, 점: 300, 칸: 100, 팀: 100, 설치: 120, 캐릭터: 8, 순위: 30, 웨이브: 100, 글: 100, 이유: 300 } as const;
const 상한 = 시뮬상한;
const 객체 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** 정한 칸만 — 리포트의 다른 객체처럼 모르는 칸을 거절한다 */
const 칸만 = (o: Record<string, unknown>, 키들: readonly string[]): boolean => Object.keys(o).every((k) => 키들.includes(k));
const 수 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 정수 = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const 글 = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 상한.글;
const 점 = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && v.every(수);
const 목록 = (v: unknown, 끝: number): v is unknown[] => Array.isArray(v) && v.length <= 끝;

/** 맞으면 null, 틀리면 이유 한 줄. stages 의 key 목록을 받아 칸이 가리키는 stage 가 있는지 본다 */
export function 시뮬검사(v: unknown, 칸키들: ReadonlySet<string>): string | null {
  if (!객체(v) || !칸만(v, ['maps', 'cells']) || !목록(v.maps, 상한.맵) || !목록(v.cells, 상한.칸)) return `sim 은 { maps(~${상한.맵}), cells(~${상한.칸}) } 다`;
  for (const m of v.maps) {
    if (!객체(m) || !칸만(m, ['key', 'baseHp', 'base', 'paths']) || !글(m.key) || !수(m.baseHp) || m.baseHp <= 0 || !(m.base === null || 점(m.base)) || !목록(m.paths, 상한.길)) return 'sim.maps 줄은 key · baseHp(0 보다 큰 수) · base([x, z] | null) · paths 다';
    if (!m.paths.every((p) => 객체(p) && 칸만(p, ['name', 'points']) && 글(p.name) && 목록(p.points, 상한.점) && p.points.every(점))) return `sim.maps ${m.key} 의 paths 는 { name, points: [x, z][] } 다`;
  }
  const 본칸 = new Set<string>();
  for (const c of v.cells) {
    if (!객체(c) || !칸만(c, ['stage', 'waves', 'reached', 'hp', 'teams', 'plants', 'actions', 'loadouts', 'shared', 'actual']) || typeof c.stage !== 'string' || !칸키들.has(c.stage) || 본칸.has(c.stage)) return `sim.cells 의 stage 는 stages 의 key 이고 겹치지 않는다(${객체(c) ? String(c.stage) : '?'})`;
    본칸.add(c.stage);
    const 왜 = 칸검사(c);
    if (왜 !== null) return `sim.cells ${c.stage} — ${왜}`;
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
  if (a !== undefined && !(객체(a) && 칸만(a, ['result', 'reached', 'hp', 'sec', 'why']) && ['clear', 'fail', 'none'].includes(a.result as string) && 정수(a.reached) && 목록(a.hp, 상한.웨이브) && a.hp.every(수) && 수(a.sec) && a.sec >= 0 && (a.why === null || (typeof a.why === 'string' && a.why.length > 0 && a.why.length <= 상한.이유)))) return `actual 은 { result(clear|fail|none), reached, hp, sec(0 이상), why(~${상한.이유}자 | null) } 이다`;
  return null;
}
