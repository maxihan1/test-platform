// fun QA 리포트(끝내기 result.funQa)의 모양 검사 — 서버 끝내기 · 리포트 읽기 · 작성 에이전트가 같은 함수를 쓴다 (SPEC 도메인/작성 §7 finish · 도메인/게임 §3.10 결정 42)
// DB · 서버 틀을 import 하지 않는다 — 에이전트가 올리기 전에 같은 검사로 보고, 틀리면 그 이유로 AI 에게 다시 묻는다

import { type 시뮬상세, 시뮬검사 } from './funQaSim.js';

export interface 리포트막대 {
  label: string;
  value: number;
  text: string;
  hot?: true;
}

export interface 리포트로그 {
  head: string[];
  rows: string[][];
}

export interface 리포트스테이지 {
  key: string;
  name: string;
  plays: number;
  cleared: number;
  line?: string;
  note?: string;
  /** 맵의 기획 난이도(지도 글의 괄호 마지막 조각) — 난이도 곡선의 띠. 시뮬 리포트만 (결정 47 · 2026-12-08 사용자) */
  level?: string;
  /** 요구 전력(Required Power) — 이 칸을 클리어하는 가장 작은 설치물 발사 속도 배수(설치물이 없는 게임은 캐릭터 공격 · 스킬 · 아이템 재사용 속도 배수), 128× 로도 못 하면 null. 시뮬한 칸만 있다 */
  power?: number | null;
}

export interface 리포트항목 {
  id: string;
  stage: string;
  name: string;
  value: string;
  sub?: string;
  plays: number;
  ai: string;
  where: string;
  unit: string;
  span: string;
  agg: string;
  bars?: 리포트막대[];
  log?: 리포트로그;
}

export interface 펀QA리포트 {
  summary: string;
  caveat?: string;
  build?: string;
  stages: 리포트스테이지[];
  items: 리포트항목[];
  /** 시뮬 리포트(결정 47)의 상세 — [fun QA] 화면이 시안대로 그린다. 옛 AI 플레이 리포트에는 없다 (funQaSim.ts) */
  sim?: 시뮬상세;
}

// 상한은 명세 §7 finish 줄과 같다 — 무엇을 잴지는 AI 가 정하고 서버는 모양만 본다
const 상한 = { 스테이지: 100, 항목: 200, 막대: 30, 로그머리: 8, 로그줄: 200, 요약: 2000, 해석: 2000 } as const;
/** 리포트 JSON 의 UTF-8 바이트 상한 — 끝내기 본문은 작전(`funQaPlan.ts` `작전바이트상한`)과 같이 `끝내기몸상한` 까지라 넘으면 몇 시간 돈 리포트가 413 으로 사라진다 */
export const 리포트바이트상한 = 800_000;

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const 글인가 = (v: unknown, 끝: number, 빈것 = false): v is string => typeof v === 'string' && (빈것 || v.length > 0) && v.length <= 끝;
const 없거나글 = (v: unknown, 끝: number): boolean => v === undefined || 글인가(v, 끝);
const 정수인가 = (v: unknown, 처음: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 처음;
const 키만 = (o: Record<string, unknown>, 키들: readonly string[]): string | null => Object.keys(o).find((k) => !키들.includes(k)) ?? null;

function 막대검사(v: unknown): string | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > 상한.막대) return `bars 는 1~${상한.막대}개다`;
  for (const b of v) {
    if (!객체인가(b) || 키만(b, ['label', 'value', 'text', 'hot']) !== null) return 'bars 줄의 칸은 label · value · text · hot 뿐이다';
    if (!글인가(b.label, 50) || typeof b.value !== 'number' || !Number.isFinite(b.value) || b.value < 0 || !글인가(b.text, 100, true)) return 'bars 줄은 label(1~50자) · value(0 이상 수) · text(~100자)다';
    if (b.hot !== undefined && b.hot !== true) return 'bars 의 hot 은 true 이거나 없다';
  }
  return null;
}

function 로그검사(v: unknown): string | null {
  if (!객체인가(v) || 키만(v, ['head', 'rows']) !== null) return 'log 는 { head, rows } 다';
  const { head, rows } = v;
  if (!Array.isArray(head) || head.length === 0 || head.length > 상한.로그머리 || !head.every((h) => 글인가(h, 50))) return `log.head 는 1~${상한.로그머리}개 · 각 1~50자다`;
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 상한.로그줄) return `log.rows 는 1~${상한.로그줄}줄이다`;
  if (!rows.every((r) => Array.isArray(r) && r.length === head.length && r.every((c) => 글인가(c, 300, true)))) return 'log.rows 줄마다 head 와 같은 개수의 글(~300자)이다';
  return null;
}

/** 리포트를 본다. 맞으면 리포트, 틀리면 사람이(AI 가) 고칠 수 있는 이유 한 줄. 접두사를 주면 항목 번호가 그 접두사로 시작해야 한다 */
export function 리포트검사(v: unknown, 접두사?: string): { 리포트: 펀QA리포트 } | { 이유: string } {
  const 틀림 = (이유: string) => ({ 이유 });
  if (!객체인가(v)) return 틀림('리포트는 JSON 객체다');
  const 남 = 키만(v, ['summary', 'caveat', 'build', 'stages', 'items', 'sim']);
  if (남 !== null) return 틀림(`모르는 칸 ${남}`);
  if (!글인가(v.summary, 상한.요약)) return 틀림(`summary 는 1~${상한.요약}자다`);
  if (!없거나글(v.caveat, 1000) || !없거나글(v.build, 100)) return 틀림('caveat 는 ~1000자 · build 는 ~100자다');
  if (!Array.isArray(v.stages) || v.stages.length === 0 || v.stages.length > 상한.스테이지) return 틀림(`stages 는 1~${상한.스테이지}개다`);
  const 곳 = new Set<string>();
  for (const x of v.stages) {
    if (!객체인가(x) || 키만(x, ['key', 'name', 'plays', 'cleared', 'line', 'note', 'level', 'power']) !== null) return 틀림('stages 줄의 칸은 key · name · plays · cleared · line · note · level · power 뿐이다');
    if (!글인가(x.key, 100) || 곳.has(x.key)) return 틀림(`stages 의 key 는 1~100자이고 겹치지 않는다(${String(x.key)})`);
    곳.add(x.key);
    if (!글인가(x.name, 200)) return 틀림(`stages ${x.key} 의 name 은 1~200자다`);
    if (!정수인가(x.plays, 0) || !정수인가(x.cleared, 0) || x.cleared > x.plays) return 틀림(`stages ${x.key} 의 plays · cleared 는 0 이상 정수이고 cleared ≤ plays 다`);
    if (!없거나글(x.line, 300) || !없거나글(x.note, 300)) return 틀림(`stages ${x.key} 의 line · note 는 ~300자다`);
    if (!없거나글(x.level, 20)) return 틀림(`stages ${x.key} 의 level 은 1~20자다`);
    if (x.power !== undefined && x.power !== null && !(typeof x.power === 'number' && Number.isFinite(x.power) && x.power > 0)) return 틀림(`stages ${x.key} 의 power 는 0 보다 큰 수이거나 null 이다`);
  }
  if (!Array.isArray(v.items) || v.items.length > 상한.항목) return 틀림(`items 는 0~${상한.항목}개다`);
  const 번호 = new Set<string>();
  const 번호형태 = new RegExp(`^${접두사 === undefined ? '[A-Z][A-Z0-9]*' : 접두사.replace(/[^A-Za-z0-9]/g, '')}-FQ-\\d{3}$`);
  for (const it of v.items) {
    if (!객체인가(it)) return 틀림('items 줄은 객체다');
    const 모름 = 키만(it, ['id', 'stage', 'name', 'value', 'sub', 'plays', 'ai', 'where', 'unit', 'span', 'agg', 'bars', 'log']);
    if (모름 !== null) return 틀림(`items 줄의 모르는 칸 ${모름}`);
    if (typeof it.id !== 'string' || !번호형태.test(it.id) || 번호.has(it.id)) return 틀림(`items 의 id 는 <접두사>-FQ-<3자리> 이고 겹치지 않는다(${String(it.id)})`);
    번호.add(it.id);
    if (typeof it.stage !== 'string' || !곳.has(it.stage)) return 틀림(`${it.id} 의 stage 가 stages 에 없다`);
    if (!글인가(it.name, 200) || !글인가(it.value, 100) || !없거나글(it.sub, 200)) return 틀림(`${it.id} 의 name(1~200자) · value(1~100자) · sub(~200자)`);
    if (!정수인가(it.plays, 1)) return 틀림(`${it.id} 의 plays 는 1 이상 정수다(그 값을 낸 플레이 횟수)`);
    if (!글인가(it.ai, 상한.해석)) return 틀림(`${it.id} 의 ai 는 1~${상한.해석}자다`);
    for (const k of ['where', 'unit', 'span', 'agg'] as const) if (!글인가(it[k], 300)) return 틀림(`${it.id} 의 ${k} 는 1~300자다`);
    if (it.bars !== undefined) {
      const 왜 = 막대검사(it.bars);
      if (왜 !== null) return 틀림(`${it.id} — ${왜}`);
    }
    if (it.log !== undefined) {
      const 왜 = 로그검사(it.log);
      if (왜 !== null) return 틀림(`${it.id} — ${왜}`);
    }
  }
  if (v.sim !== undefined) {
    const 왜 = 시뮬검사(v.sim, 곳);
    if (왜 !== null) return 틀림(왜);
    // 몬테카를로가 있는 칸은 클리어 매트릭스 · 난이도 곡선이 읽는 stages 숫자가 그 회차 수여야 한다 — 둘이 다르면 화면마다 클리어율이 갈린다
    const 줄 = new Map((v.stages as { key: string; plays: number; cleared: number }[]).map((x) => [x.key, x]));
    for (const c of (v.sim as 시뮬상세).cells) {
      const s = 줄.get(c.stage)!;
      if (c.mc !== undefined && (s.plays !== c.mc.runs || s.cleared !== c.mc.wins)) return 틀림(`stages ${c.stage} 의 plays · cleared 는 sim 의 mc.runs · mc.wins 와 같다`);
    }
  }
  const 크기 = new TextEncoder().encode(JSON.stringify(v)).length;
  if (크기 > 리포트바이트상한) return 틀림(`리포트가 ${크기}바이트다 — ${리포트바이트상한}바이트까지다(log 줄을 줄인다)`);
  return { 리포트: v as unknown as 펀QA리포트 };
}

/** 저장된 result 에서 리포트를 다시 읽는다 — 모양이 틀리면 null (옛 형태 · 손댄 값이 화면 · 리포트를 깨뜨리지 않게) */
export function 저장된리포트(result: unknown, 접두사?: string): 펀QA리포트 | null {
  const v = typeof result === 'object' && result !== null ? (result as { funQa?: unknown }).funQa : undefined;
  const 읽음 = 리포트검사(v, 접두사);
  return '리포트' in 읽음 ? 읽음.리포트 : null;
}

/** 시뮬레이션 근거 — 리포트 summary 첫 문장(scripts/authoring-funqa-report.ts 근거)과 같은 기준. 대시보드 카드가 요약과 다른 말을 하지 않게 (LEFT-F1-95 · 2026-12-14 사용자)
 *  map: 규칙 확인 결과(sim.learn) 없음 · rules: 있지만 몬테카를로 없음 · skill: 둘 다 있음.
 *  sim 이 없으면(크기 상한 · 검사로 상세를 뺀 리포트 — authoring-funqa-report.ts 상한맞추기 · 상세) 코드가 쓴 summary 첫 문장의 근거 문구로 읽는다 */
export type 시뮬근거 = 'map' | 'rules' | 'skill';
export function 시뮬근거읽기(r: 펀QA리포트): 시뮬근거 {
  if (r.sim === undefined) return r.summary.includes('측정한 도우미 실력으로') ? 'skill' : r.summary.includes('지도 값과 게임 규칙으로') ? 'rules' : 'map';
  return r.sim.learn === undefined ? 'map' : r.sim.cells.some((c) => c.mc !== undefined) ? 'skill' : 'rules';
}

/** 설치물이 없는 게임의 HP 항목 이름. 리포트 생성 스크립트가 설계서 설치물 목록으로 정해 적는다(authoring-funqa-report.ts · 2026-12-20 사용자) */
export const 팀HP항목 = '웨이브별 팀 HP (Team HP per Wave)';
/**
 * 설치물이 없는 게임(보스전처럼 캐릭터가 쓰러지면 지는 게임)의 리포트인가. 화면과 실제 플레이만 다시 하는 측정이 HP 를 "팀 HP" 로 부를지 정한다.
 * 리포트에 게임 종류 필드가 없어 스크립트가 설계서로 정해 적은 HP 항목 이름을 읽는다. 칸 데이터(심은 자리 · 로드아웃)로 짐작하면 디펜스 게임에서 둘 다 빈 칸(2P 순위 팀이 없고 아무것도 안 심은 칸)이나 칸이 없는 리포트에서 어긋난다
 */
export const 설치물없음 = (r: 펀QA리포트): boolean => r.items.some((x) => x.name === 팀HP항목);

/** params 가 fun QA 요청인가 — 요청 · 제출 · 열린 작성 · 끝내기가 같은 뜻으로 읽는다 */
export const 펀QA인가 = (params: unknown): boolean => 객체인가(params) && params.funQa === true;
