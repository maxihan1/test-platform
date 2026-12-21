// fun QA 작성의 DB 질의와 끝내기 검사 — 시작 문턱 · 가장 늦게 끝난 리포트 · result.funQa 판정 (도메인/작성 §7 · 도메인/게임 §3.10 결정 42)

import { type 펀QA리포트, 리포트검사, 저장된리포트, 펀QA인가 } from './funQa.js';
import { type 펀QA선택지, 선택맞나, 펀QA선택지만들기 } from './funQaOptions.js';
import { type 펀QA작전, 다시플레이인원, 원래측정, 작전검사, 저장된작전, 칸키 } from './funQaPlan.js';

export { 저장된리포트 } from './funQa.js';
import { db, 이어받기되나 } from './store.js';

/** 게임 애플리케이션인가 — fun QA 는 게임만 받는다 */
export async function 게임인가(서비스: number): Promise<boolean> {
  const r = await (await db()).query<{ game: boolean }>(`SELECT kind = 'GAME' AS game FROM service WHERE id = $1`, [서비스]);
  return r.rows[0]?.game === true;
}

/**
 * fun QA 를 시작할 수 있나 — 끝난 게임 기능 작성(AUTHOR · RERUN · DONE · 폐기 안 됨 · funQa 도 edits 도 없는 행)이 있나.
 * 폐기는 뿌리 통째로 찍히므로(`stop.ts`) 행의 discarded_at 으로 본다. 요청과 `GET /api/authoring/funqa` 의 canStart 가 같이 쓴다
 */
export async function 시작할수있나(서비스: number): Promise<boolean> {
  const r = await (await db()).query(
    `SELECT 1 FROM authoring_request
      WHERE service_id = $1 AND kind IN ('AUTHOR', 'RERUN') AND status = 'DONE' AND discarded_at IS NULL
        AND NOT (params ? 'funQa') AND NOT (params ? 'edits')
      LIMIT 1`,
    [서비스],
  );
  return r.rowCount === 1;
}

export interface 최신펀QA {
  id: number;
  finishedAt: string | null;
  requestedByName: string;
  /** 서버가 내준 게임 빌드 — 빌드 없이 앱 파일 경로로 갔으면 null */
  buildNo: string | null;
  result: unknown;
}

/** 원래 측정(번호 글 식)을 replayOf 로 건 측정 가운데 가장 늦게 끝난 것의 리포트 — 없으면 NULL */
const 덧붙인리포트 = (번호: string) => `(SELECT b.result->'funQa' FROM authoring_request b
    WHERE b.service_id = a.service_id AND b.params->>'replayOf' = ${번호} AND b.status = 'DONE' AND b.discarded_at IS NULL
    ORDER BY b.finished_at DESC NULLS LAST, b.id DESC LIMIT 1)`;

/**
 * 그 애플리케이션에서 가장 늦게 끝난 원래 측정(fun QA DONE · 폐기 안 됨 · 실제 플레이만 한 측정이 아님) 하나. result 는 그 측정의 지금 리포트(실제 플레이만 한 측정이 덧붙인 것)다.
 * 옛 측정을 나중에 다시 플레이해도 최신이 그 옛 측정으로 바뀌지 않고, 번호는 늘 [리포트] 상세로 열리는 원래 측정 번호다 (게임-플레이 "fun QA 작성" "작전 저장 · 실제 플레이만 다시")
 */
export async function 최신펀QA읽기(서비스: number): Promise<최신펀QA | null> {
  const r = await (await db()).query<{ id: string; finished_at: Date | null; requested_by_name: string; build_no: string | null; result: unknown }>(
    `SELECT a.id, a.finished_at, a.requested_by_name, a.build_no, jsonb_build_object('funQa', COALESCE(${덧붙인리포트('a.id::text')}, a.result->'funQa')) AS result
       FROM authoring_request a
      WHERE a.service_id = $1 AND a.params->>'funQa' = 'true' AND a.status = 'DONE' AND a.discarded_at IS NULL AND NOT (a.params ? 'replayOf')
      ORDER BY a.finished_at DESC NULLS LAST, a.id DESC LIMIT 1`,
    [서비스],
  );
  const 줄 = r.rows[0];
  return 줄 === undefined ? null : { id: Number(줄.id), finishedAt: 줄.finished_at?.toISOString() ?? null, requestedByName: 줄.requested_by_name, buildNo: 줄.build_no, result: 줄.result };
}


/**
 * 끝내기 result.funQa 가 맞나 — fun QA 행이 아니면 없어야 하고, fun QA 행의 DONE 에는 있어야 하며, 있으면 모양이 맞아야 한다.
 * 정본 모양 검사는 `리포트검사` 다. 틀리면 에이전트는 이 칸만 고쳐 다시 보낸다
 */
export function 끝내기펀QA맞나(params: unknown, status: string, v: unknown, 접두사: string): boolean {
  if (!펀QA인가(params)) return v === undefined;
  if (v === undefined) return status !== 'DONE';
  return '리포트' in 리포트검사(v, 접두사);
}

/** 끝내기 result.funQaPlans 가 맞나 — 없어도 된다. 있으면 실제 플레이만 하는 측정이 아닌 fun QA DONE 이고 모양이 맞아야 한다 */
export function 끝내기작전맞나(params: unknown, status: string, v: unknown): boolean {
  if (v === undefined) return true;
  return 펀QA인가(params) && 원래측정(params) === null && status === 'DONE' && 작전검사(v) !== null;
}

/** 리포트 상세 — 원래 측정 하나와, 실제 플레이만 한 측정이 있으면 그중 가장 늦게 끝난 것의 리포트(원래 리포트에 결과를 덧붙인 것)다 */
export interface 측정리포트 extends 최신펀QA {
  report: 펀QA리포트 | null;
  /** 최선 작전이 저장된 칸 키(`<맵>@<n>P`) — 이 칸만 실제 플레이만 다시 할 수 있다 */
  plans: string[];
}

/** 원래 측정과 지금 리포트 — 실제 플레이만 하는 측정의 원래 번호가 아니면(다른 애플리케이션 · 끝나지 않음 · 그 자체가 다시 플레이) null */
async function 원래측정읽기(서비스: number, 번호: number): Promise<(최신펀QA & { report: unknown; plans: 펀QA작전 | null }) | null> {
  const r = await (await db()).query<{ id: string; finished_at: Date | null; requested_by_name: string; build_no: string | null; result: unknown; report: unknown }>(
    `SELECT a.id, a.finished_at, a.requested_by_name, a.build_no, a.result, COALESCE(${덧붙인리포트('a.id::text')}, a.result->'funQa') AS report
       FROM authoring_request a WHERE a.service_id = $1 AND a.id = $2 AND a.params->>'funQa' = 'true' AND a.status = 'DONE' AND a.discarded_at IS NULL AND NOT (a.params ? 'replayOf')`,
    [서비스, 번호],
  );
  const 줄 = r.rows[0];
  if (줄 === undefined) return null;
  return { id: Number(줄.id), finishedAt: 줄.finished_at?.toISOString() ?? null, requestedByName: 줄.requested_by_name, buildNo: 줄.build_no, result: 줄.result, report: 줄.report, plans: 저장된작전(줄.result) };
}

/** 실제 플레이는 Windows PC 게임만 한다 — 다른 게임은 작전이 있어도 다시 플레이할 맵이 없다(늘 none 으로 끝나 앞 결과만 덮는다) */
async function 윈도우게임인가(서비스: number): Promise<boolean> {
  const r = await (await db()).query<{ win: boolean }>(`SELECT game_platform = 'windows' AS win FROM service WHERE id = $1`, [서비스]);
  return r.rows[0]?.win === true;
}

export async function 측정리포트읽기(서비스: number, 번호: number, 접두사: string): Promise<측정리포트 | null> {
  const 원래 = await 원래측정읽기(서비스, 번호);
  if (원래 === null) return null;
  const plans = (await 윈도우게임인가(서비스)) ? Object.keys(원래.plans?.maps ?? {}) : [];
  return { ...원래, report: 저장된리포트({ funQa: 원래.report }, 접두사), plans };
}

/** 실제 플레이만 하는 측정의 에이전트 부분 — 원래 측정의 지금 리포트와 고른 맵 × 인원 칸의 작전(칸 키) */
export async function 다시플레이자료(서비스: number, 번호: number, 맵들: readonly string[], 인원: number, 접두사: string): Promise<{ report: 펀QA리포트; plans: 펀QA작전 } | null> {
  const 원래 = await 원래측정읽기(서비스, 번호);
  const report = 원래 === null ? null : 저장된리포트({ funQa: 원래.report }, 접두사);
  const 키들 = 맵들.map((m) => 칸키(m, 인원));
  if (원래?.plans == null || report === null || !키들.every((k) => 원래.plans!.maps[k] !== undefined)) return null;
  return { report, plans: { world: 원래.plans.world, maps: Object.fromEntries(키들.map((k) => [k, 원래.plans!.maps[k]!])) } };
}

export interface 원래빌드 { buildNo: string; buildEnv: string }

/**
 * 실제 플레이만 하는 측정 요청이 맞나 — Windows PC 게임이고, 원래 측정이 이 애플리케이션의 끝난 fun QA 이고, 인원은 1~4 하나이며, 맵마다 그 인원 칸에 작전이 저장돼 있다.
 * 맞으면 원래 측정의 빌드(같은 빌드로 플레이한다 · 없으면 null), 틀리면 undefined
 */
async function 다시플레이맞나(서비스: number, 값: Record<string, unknown>): Promise<원래빌드 | null | undefined> {
  const 번호 = 원래측정(값);
  const 맵 = 값.maps;
  if (번호 === null || Object.hasOwn(값, 'play') || !Array.isArray(맵) || 맵.length === 0 || new Set(맵).size !== 맵.length) return undefined;
  const 인원 = 다시플레이인원(값);
  if (인원 === null || !(await 윈도우게임인가(서비스))) return undefined;
  const 원래 = await 원래측정읽기(서비스, 번호);
  if (원래?.plans == null || !맵.every((m) => typeof m === 'string' && 원래.plans!.maps[칸키(m, 인원)] !== undefined)) return undefined;
  const r = await (await db()).query<{ build_env: string | null }>('SELECT build_env FROM authoring_request WHERE id = $1', [번호]);
  const env = r.rows[0]?.build_env ?? null;
  return 원래.buildNo === null || env === null ? null : { buildNo: 원래.buildNo, buildEnv: env };
}

/**
 * fun QA 새 작성 요청 판정(자료 · 대조 · 패드 검사 뒤) — 막히면 응답 코드와 오류, 아니면 실제 플레이만 하는 측정이 새 행에 적을 원래 빌드(아니면 null).
 * 시작 문턱은 GET /authoring/funqa 의 canStart 와 같은 함수다 (작성-통로 §7 params.funQa · 게임-플레이 "fun QA 작성")
 */
export async function 펀QA요청판정(서비스: number, 값: Record<string, unknown>): Promise<{ code: 400 | 409; error: string } | { 빌드: 원래빌드 | null }> {
  if (!(await 게임인가(서비스))) return { code: 400, error: 'NOT_GAME_SERVICE' };
  if (!(await 시작할수있나(서비스))) return { code: 409, error: 'FUNQA_NEEDS_FEATURE' };
  if (Object.hasOwn(값, 'replayOf')) {
    const 빌드 = await 다시플레이맞나(서비스, 값);
    return 빌드 === undefined ? { code: 400, error: 'BAD_FUNQA' } : { 빌드 };
  }
  if ((Object.hasOwn(값, 'play') && 값.play !== false) || !선택맞나(값, await 선택지읽기(서비스))) return { code: 400, error: 'BAD_FUNQA' };
  return { 빌드: null };
}

/** 실제 플레이만 하는 측정의 빌드를 세울 때 적는다 — 원래 측정과 같은 빌드로 플레이하고 그 빌드의 QA 리포트에 든다 */
export async function 펀QA빌드미리적기(번호: number, 빌드: 원래빌드): Promise<void> {
  await (await db()).query('UPDATE authoring_request SET build_no = $2, build_env = $3 WHERE id = $1', [번호, 빌드.buildNo, 빌드.buildEnv]);
}

/**
 * 실제 플레이만 하는 측정이 설치할 빌드 — 원래 측정(params.replayOf)의 빌드 파일이 남았으면 그 app_build 번호. 지워졌으면 undefined 라 최신 빌드로 간다.
 * 이 행이 아니라 원래 측정을 본다 — 다시 실행(RERUN) 행은 빌드를 미리 적지 않는다
 */
export async function 다시플레이빌드(번호: number): Promise<number | undefined> {
  const r = await (await db()).query<{ id: string }>(
    `SELECT b.id FROM authoring_request a
       JOIN authoring_request o ON o.id::text = a.params->>'replayOf' AND o.service_id = a.service_id
       JOIN app_build b ON b.service_id = o.service_id AND b.env = o.build_env AND b.build_no = o.build_no AND b.file_path IS NOT NULL
      WHERE a.id = $1 ORDER BY b.id DESC LIMIT 1`,
    [번호],
  );
  return r.rows[0] === undefined ? undefined : Number(r.rows[0].id);
}

/**
 * 빌드 이름으로 그 줄의 빌드 파일 번호 — fun QA 가 게임 파일(시뮬 입력 · 심기 지도)을 만든 빌드를 설치하게 한다.
 * 그 이름의 파일이 없으면 undefined 라 지금처럼 최신 빌드로 가고, 에이전트의 시작 검사가 게임 파일 없음으로 닫는다 (게임-플레이 "fun QA 작성" "받는 것")
 */
export async function 이름빌드번호(서비스: number, env: string, 이름: string): Promise<number | undefined> {
  const r = await (await db()).query<{ id: string }>(
    'SELECT id FROM app_build WHERE service_id = $1 AND env = $2 AND build_no = $3 AND file_path IS NOT NULL ORDER BY uploaded_at DESC, id DESC LIMIT 1',
    [서비스, env, 이름],
  );
  return r.rows[0] === undefined ? undefined : Number(r.rows[0].id);
}

/** [측정] 기록 한 줄 — 진행 중이면 stage 가 지금 단계다. 혼자(1P) 클리어 · 인원별 실제 플레이는 끝난 원래 측정만 센다(1P 클리어는 시뮬레이션 전 버전이면 null, 인원별은 빈 목록) */
export interface 측정줄 {
  id: number;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  buildNo: string | null;
  maps: string[];
  players: number[];
  replayOf: number | null;
  play: boolean;
  requestedByName: string;
  stage: string | null;
  /** 실패한 측정의 이유 한 문장 — [측정] 기록이 [테스트 작성] 상세로 가지 않고 보인다(2026-12-09 사용자) */
  error: string | null;
  /** 이어서 측정할 수 있나 — 실패 · 중단 뒤 7일 안이고 아직 안 이어받음(store.ts 이어받기되나 · #16824) */
  canResume: boolean;
  cleared1P: number | null;
  /** 인원마다 지금 리포트(덧붙인 것이 없으면 원래 리포트)의 칸 수와 그중 실제로 플레이한(clear · fail) 칸 수. sim 이 없는 리포트 · 끝난 원래 측정이 아닌 줄은 빈 목록이다 */
  playedByPlayers: { players: number; played: number; cells: number }[];
}

/**
 * 측정 목록 — 최근 것부터 50개. playedByPlayers 는 sim 칸을 인원(stage 키의 @nP)마다 묶어 실제로 플레이한 칸을 센다([리포트] 목록이 1P 3/10 · 4P 10/10 으로 보인다).
 * 시뮬이 클리어하지 못한 칸 · 실제로 진 칸도 플레이한 칸이다. 플레이하지 못한 칸(none)은 세지 않는다. 크기 상한으로 sim 을 뺀 리포트는 빈 목록이다.
 * 초안(DRAFT) · 폐기한 측정은 뺀다. 리포트만이면 끝난 원래 측정만 50개다([리포트] 목록 · 다시 플레이 · 실패가 자리를 먹지 않게).
 */
export async function 측정목록(서비스: number, 리포트만 = false): Promise<측정줄[]> {
  const r = await (await db()).query<{
    id: string; status: string; created_at: Date; finished_at: Date | null; build_no: string | null; params: Record<string, unknown>; requested_by_name: string; stage: string | null; error: string | null; resumable: boolean;
    cleared1p: string | null; by_players: { players: number; played: number; cells: number }[] | null;
  }>(
    `SELECT a.id, a.status, a.created_at, a.finished_at, a.build_no, a.params, a.requested_by_name, a.stage, a.error, ${이어받기되나('a')} AS resumable,
            CASE WHEN jsonb_typeof(x.rep->'stages') = 'array' THEN (SELECT count(*) FROM jsonb_array_elements(x.rep->'stages') s WHERE s->>'key' LIKE '%@1P' AND jsonb_typeof(s->'cleared') = 'number' AND (s->>'cleared')::numeric > 0) END AS cleared1p,
            CASE WHEN jsonb_typeof(x.rep->'sim'->'cells') = 'array' THEN (
              SELECT jsonb_agg(jsonb_build_object('players', g.players, 'played', g.played, 'cells', g.cells) ORDER BY g.players)
                FROM (SELECT substring(c->>'stage' from '@([1-9])P$')::int AS players, count(*) AS cells, count(*) FILTER (WHERE c->'actual'->>'result' IN ('clear', 'fail')) AS played
                        FROM jsonb_array_elements(x.rep->'sim'->'cells') c WHERE c->>'stage' ~ '@[1-9]P$' GROUP BY 1) g) END AS by_players
       FROM authoring_request a
       LEFT JOIN LATERAL (SELECT COALESCE(${덧붙인리포트('a.id::text')}, a.result->'funQa') AS rep) x
              ON a.status = 'DONE' AND a.params ? 'maps' AND NOT (a.params ? 'replayOf')
      WHERE a.service_id = $1 AND a.params->>'funQa' = 'true' AND a.status <> 'DRAFT' AND a.discarded_at IS NULL
        ${리포트만 ? `AND a.status = 'DONE' AND NOT (a.params ? 'replayOf')` : ''}
      ORDER BY a.id DESC LIMIT 50`,
    [서비스],
  );
  const 글들 = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  const 수들 = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
  return r.rows.map((줄) => ({
    id: Number(줄.id),
    status: 줄.status,
    createdAt: 줄.created_at.toISOString(),
    finishedAt: 줄.finished_at?.toISOString() ?? null,
    buildNo: 줄.build_no,
    maps: 글들(줄.params.maps),
    players: 수들(줄.params.players),
    replayOf: 원래측정(줄.params),
    play: 줄.params.play !== false,
    requestedByName: 줄.requested_by_name,
    stage: 줄.stage,
    error: 줄.error,
    canResume: 줄.resumable,
    cleared1P: 줄.cleared1p === null ? null : Number(줄.cleared1p),
    playedByPlayers: 줄.by_players ?? [],
  }));
}

/** 시뮬레이션에서 고를 수 있는 맵 · 인원 — 게임 지도(game_element)의 배운 것에서 뽑는다 */
export async function 선택지읽기(서비스: number): Promise<펀QA선택지> {
  const r = await (await db()).query<{ kind: string; key: string; learned: unknown }>(
    `SELECT kind, key, learned FROM game_element WHERE service_id = $1 AND kind IN ('STAGE', 'MULTI') AND learned IS NOT NULL ORDER BY key COLLATE "C"`,
    [서비스],
  );
  return 펀QA선택지만들기(r.rows);
}
