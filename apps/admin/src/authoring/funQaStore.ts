// fun QA 작성의 DB 질의와 끝내기 검사 — 시작 문턱 · 가장 늦게 끝난 리포트 · result.funQa 판정 (도메인/작성 §7 · 도메인/게임 §3.10 결정 42)

import { 리포트검사, 펀QA인가 } from './funQa.js';
import { type 펀QA선택지, 펀QA선택지만들기 } from './funQaOptions.js';

export { 저장된리포트 } from './funQa.js';
import { db } from './store.js';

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

/** 그 애플리케이션에서 가장 늦게 끝난 fun QA DONE(폐기 안 됨) 하나 */
export async function 최신펀QA읽기(서비스: number): Promise<최신펀QA | null> {
  const r = await (await db()).query<{ id: string; finished_at: Date | null; requested_by_name: string; build_no: string | null; result: unknown }>(
    `SELECT id, finished_at, requested_by_name, build_no, result FROM authoring_request
      WHERE service_id = $1 AND params->>'funQa' = 'true' AND status = 'DONE' AND discarded_at IS NULL
      ORDER BY finished_at DESC NULLS LAST, id DESC LIMIT 1`,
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

/** 시뮬레이션에서 고를 수 있는 맵 · 인원 — 게임 지도(game_element)의 배운 것에서 뽑는다 */
export async function 선택지읽기(서비스: number): Promise<펀QA선택지> {
  const r = await (await db()).query<{ kind: string; key: string; learned: unknown }>(
    `SELECT kind, key, learned FROM game_element WHERE service_id = $1 AND kind IN ('STAGE', 'MULTI') AND learned IS NOT NULL ORDER BY key COLLATE "C"`,
    [서비스],
  );
  return 펀QA선택지만들기(r.rows);
}
