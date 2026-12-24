// 작성 대기줄 표를 읽고 쓴다. 표 주인은 SPEC §6 이고 여기서는 상태 전이만 지킨다 (도메인/작성 §3.6)

import type { Pool, PoolClient } from 'pg';

import { 고치기실행식 } from './edit.js';

// DATABASE_URL이 없으면 db/index.ts가 import 시점에 던진다. check:tests와 CI는 DB 없이 돌아야 하므로
// 풀은 실제로 쓸 때 가져온다 (catalog/store.ts와 같은 방식)
export async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

// NOTE 는 프로젝트 노트 고치기 — 애플리케이션 대신 프로젝트를 가리킨다 · PRD_DRAFT 는 배포가 맡은 이슈로 쓰는 PRD 초안 · BUGFIX 는 「개발 요청」 이슈를 고치는 수정 AI (도메인/BTS 결정 19)
// EXPLORE 는 탐색적 테스트 한 번이다. 테스트를 쓰지 않고, 목표와 결과는 explore/ 가 맡는다 (도메인/탐색적테스트 결정 14)
export type 종류 = 'AUTHOR' | 'RERUN' | 'MERGE' | 'EDIT' | 'NOTE' | 'PRD_DRAFT' | 'BUGFIX' | 'EXPLORE';
// DRAFT 는 자료를 올리는 중이라 아직 줄에 안 섰다. 줄에 세우기는 assetStore.ts 의 `제출` 이 한다
export type 상태 = 'DRAFT' | 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'STOPPED';

/**
 * 상태 전이는 셋뿐이다 (2026-09-23 에 `DRAFT→PENDING` 이 늘었다 — 자료를 다 올리기 전에는 줄에 안 선다).
 *
 * ```
 *   DRAFT ──줄에 세우기──▶ PENDING ──집기──▶ RUNNING ──끝내기──▶ DONE
 *                            │                  │                FAILED
 *                            └── 그 밖의 전이는 전부 409 ─────────┘
 * ```
 *
 * 줄에 세우기는 `assetStore.ts` 의 `제출` 이다.
 * **뒤의 둘이 셋을 닫는다** — 끝난 행에 「끝났다」가 또 와서 판정이 덮어써지는 것 ·
 * 집기가 `PENDING` 만 집으므로 `claimed_by` 가 덮어써질 일이 구조적으로 없는 것 ·
 * 머지가 아직 안 끝난 요청을 가리키는 것.
 *
 * **표로 따로 두지 않는다** (2026-09-22 검토가 잡았다). 실제 판정은 아래 UPDATE 넷의
 * `WHERE ... AND status = ...` 가 한다. 표를 또 만들면 **그것만 고치고 「닫았다」고 여기는**
 * 자리가 생기는데, 실제 동작은 하나도 안 바뀐다.
 */

export interface 요청 {
  id: number;
  // NOTE 와 그 RERUN 만 비고 projectId 가 찬다 — 둘 중 하나만 찬다(authoring_request_scope_check)
  serviceId: number | null;
  projectId: number | null;
  kind: 종류;
  sourceId: number | null;
  // 옛 행만 찬다. 2026-09-23 부터 기획서는 자료(authoring_asset)로 온다
  specText: string | null;
  params: Record<string, unknown>;
  requestedBy: string;
  requestedByName: string;
  claimedBy: string | null;
  status: 상태;
  stage: string | null;
  stageAt: string | null;
  result: unknown;
  testSource: unknown;
  screenshotDir: string | null;
  prUrl: string | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  // 역방향 칸 (§3.6). 계정은 여기 없다 — 대상 서버 줄에 있고 집기 응답에만 나간다
  compare: boolean;
  env: string | null;
  startUrl: string | null;
  // 중단·폐기 (§7 「중단 · 폐기 · 진척」). 목록에도 실린다 — 에이전트의 재시작 닫기가 목록의 stopRequestedAt 을 본다
  stopReason: string | null;
  stopRequestedAt: string | null;
  discardedAt: string | null;
  // 이어받은 중단 요청 (§7 「이어하기」). 에이전트는 이 번호로 보관 폴더를 찾는다
  resumeFrom: number | null;
  // 남은 요구를 이어 작성한 원본 뿌리 (§3.6 「★ 원장」). 작성 요청에만 찬다 — 에이전트는 이것으로 남은 번호만 맡는다
  continueFrom: number | null;
}

/** 애플리케이션 줄 — 서비스 칸이 찬 줄. 애플리케이션 자료(판 · 가이드 · 화면)를 읽는 통로가 이것만 받는다 */
export type 앱요청 = 요청 & { serviceId: number };

export interface 행 {
  id: string;
  service_id: string | null;
  project_id: string | null;
  kind: 종류;
  source_id: string | null;
  spec_text: string | null;
  params: Record<string, unknown>;
  requested_by: string;
  requested_by_name: string;
  claimed_by: string | null;
  status: 상태;
  stage: string | null;
  stage_at: Date | null;
  result: unknown;
  test_source: unknown;
  screenshot_dir: string | null;
  pr_url: string | null;
  error: string | null;
  created_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
  compare: boolean;
  env: string | null;
  start_url: string | null;
  stop_reason: string | null;
  stop_requested_at: Date | null;
  discarded_at: Date | null;
  resume_from: string | null;
  continue_from: string | null;
}

// BIGSERIAL 은 pg 가 문자열로 준다. 화면과 라우트는 숫자로 다루므로 여기서 한 번만 바꾼다
export function 빚기(r: 행): 요청 {
  return {
    id: Number(r.id),
    serviceId: r.service_id === null ? null : Number(r.service_id),
    projectId: r.project_id === null ? null : Number(r.project_id),
    kind: r.kind,
    sourceId: r.source_id === null ? null : Number(r.source_id),
    specText: r.spec_text,
    params: r.params,
    requestedBy: r.requested_by,
    requestedByName: r.requested_by_name,
    claimedBy: r.claimed_by,
    status: r.status,
    stage: r.stage,
    stageAt: r.stage_at === null ? null : r.stage_at.toISOString(),
    result: r.result,
    testSource: r.test_source,
    screenshotDir: r.screenshot_dir,
    prUrl: r.pr_url,
    error: r.error,
    createdAt: r.created_at.toISOString(),
    startedAt: r.started_at === null ? null : r.started_at.toISOString(),
    finishedAt: r.finished_at === null ? null : r.finished_at.toISOString(),
    compare: r.compare,
    env: r.env,
    startUrl: r.start_url,
    stopReason: r.stop_reason,
    stopRequestedAt: r.stop_requested_at?.toISOString() ?? null,
    discardedAt: r.discarded_at?.toISOString() ?? null,
    resumeFrom: r.resume_from === null ? null : Number(r.resume_from),
    continueFrom: r.continue_from === null ? null : Number(r.continue_from),
  };
}

export const 칸들 = `id, service_id, project_id, kind, source_id, spec_text, params, requested_by, requested_by_name,
              claimed_by, status, stage, stage_at, result, test_source, screenshot_dir, pr_url,
              error, created_at, started_at, finished_at, compare, env, start_url,
              stop_reason, stop_requested_at, discarded_at, resume_from, continue_from`;

/** 멈춘 요청의 작업 폴더를 보관하는 날 수. 에이전트는 이 판정을 서버에 물어 따른다 — 사본을 두지 않는다 (§7 「이어하기」) */
export const 보관일 = 7;

/** `별칭` 행이 보관 기간 안의 살아 있는 중단인가 — 아래 두 식의 바탕 */
function 보관중(별칭: string): string {
  // 고치기 실행은 자식 없이 main 사본에서 돌아 넘겨받을 작업 폴더가 없다 (§3.6 「★ 케이스 고치기」).
  // fun QA 측정은 실패도 남긴다 — 몇 시간 돈 맵 결과가 폴더에 있어 남은 맵만 이어서 측정한다(#16824). 실제 플레이만 하는 측정은 다시 쓸 결과가 없어 뺀다
  return `((${별칭}.status = 'STOPPED' OR (${별칭}.status = 'FAILED' AND ${별칭}.params->>'funQa' = 'true' AND ${별칭}.params->>'replayOf' IS NULL)) AND ${별칭}.kind IN ('AUTHOR', 'RERUN') AND ${별칭}.discarded_at IS NULL
           AND NOT ${고치기실행식(별칭)}
           AND ${별칭}.finished_at > now() - interval '${보관일} days')`;
}

/**
 * `별칭` 행의 작업 폴더를 남기나 — SQL 참거짓 식. 에이전트가 훑을 때 상세의 keepWorkspace 로 묻는다.
 * 이어받은 줄이 아직 대기 중이면 기간 · 폐기와 상관없이 참이다 — 넘겨받기 전에 지우면 조용히 처음부터 돈다 (2026-09-28 코드 검사)
 */
export function 폴더남기나(별칭: string): string {
  return `(${보관중(별칭)}
           OR EXISTS (SELECT 1 FROM authoring_request 이을것 WHERE 이을것.resume_from = ${별칭}.id AND 이을것.status = 'PENDING'))`;
}

/**
 * `별칭` 행을 지금 이어받을 수 있나 — SQL 참거짓 식. 상세의 canResume 과 이어서 작성 통로가 같이 쓴다.
 * 이미 이어받은 줄이 있으면 거짓이다(폴더는 하나). 유일 색인이 동시 누름을 한 번 더 막는다
 */
export function 이어받기되나(별칭: string): string {
  return `(${보관중(별칭)}
           AND NOT EXISTS (SELECT 1 FROM authoring_request 이은것 WHERE 이은것.resume_from = ${별칭}.id))`;
}

/**
 * 이 요청의 사진이 들어갈 폴더.
 *
 * **대기줄 행 번호로 가른다** (2026-09-22 결정). 러너는 `runs/{runId}/{historyId}` 로 가르는데
 * 머지 전 실행에는 그 행이 없다. 안 가르면 모든 요청이 같은 폴더에 겹쳐 쓰고 직전 요청 사진을 덮는다.
 */
export function 사진자리(id: number): string {
  return `authoring/${id}`;
}

export async function 줄세우기(입력: {
  서비스: number;
  kind: 종류;
  원본?: number | null;
  // 옛 행 모양을 만드는 검사와 머지 행 자리표시만 채운다. 새 작성 요청은 자료로 온다
  기획서: string | null;
  값?: Record<string, unknown>;
  누가: string;
  이름: string;
  // 대조 원본의 재실행만 채운다 (DB CHECK 가 AUTHOR·RERUN 에만 허락한다)
  대조?: { env: string; startUrl: string | null };
  // 이어서 작성만 채운다 — 넘겨받을 작업 폴더의 중단 요청 (DB CHECK 가 RERUN 에만 허락한다)
  이어받기?: number;
  // 정방향 머지만 채운다 — 보류를 3회 돌릴 대상 서버 (DB CHECK 가 대조 아닌 행 중 MERGE 에만 허락한다)
  머지대상?: string | null;
  // API 애플리케이션 작성의 재실행만 채운다 — 원본에서 물려받은 대상 서버 (도메인/작성 §7 「AUTHOR API 문서 버전」)
  apiEnv?: string;
}, 손?: PoolClient): Promise<number> {
  const r = await (손 ?? (await db())).query<{ id: string }>(
    `INSERT INTO authoring_request
       (service_id, kind, source_id, spec_text, params, requested_by, requested_by_name, status,
        compare, env, start_url, resume_from)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8, $9, $10, $11)
     RETURNING id`,
    [
      입력.서비스,
      입력.kind,
      입력.원본 ?? null,
      입력.기획서,
      JSON.stringify(입력.값 ?? {}),
      입력.누가,
      입력.이름,
      입력.대조 !== undefined,
      입력.대조?.env ?? 입력.apiEnv ?? 입력.머지대상 ?? null,
      입력.대조?.startUrl ?? null,
      입력.이어받기 ?? null,
    ],
  );
  return Number(r.rows[0]!.id);
}

/**
 * 그 서비스의 테스트 저장소 주소. **병합될 PR 주소가 정말 그 저장소 것인지** 보는 데 쓴다.
 *
 * `catalog/store.ts` 의 `ServiceRow` 에는 이 칸이 없어 여기서 따로 읽는다 —
 * 그 타입을 넓히면 남의 컨텍스트 파일이 바뀐다.
 */
export async function 서비스저장소(서비스: number): Promise<string> {
  const pool = await db();
  const r = await pool.query<{ tests_repo: string }>(
    'SELECT tests_repo FROM service WHERE id = $1',
    [서비스],
  );
  return r.rows[0]?.tests_repo ?? '';
}

/**
 * 병합될 PR 주소로 받아들일 모양인가.
 *
 * **맥이 보낸 값을 그대로 믿으면 안 된다** (2026-09-22 보안 검토가 잡았다). 안 보면 둘이 난다 —
 * ⒜ **다른 저장소의 PR** 을 병합 대상으로 앉힐 수 있다 ⒝ 맥이 이 값을 명령줄에 끼워 넣으면
 * 따옴표·세미콜론 같은 글자가 **맥에서 임의 명령 실행**이 된다. 맥에는 사람의 GitHub 로그인이 살아 있다.
 *
 * **저장소 주소가 안 적힌 서비스는 통과시키지 않는다** — 대조할 기준이 없으면 「아무 주소나 좋다」가
 * 되어 ⒜ 가 그대로 살아난다. 설정 화면에서 저장소를 적으면 풀린다 (§8.8).
 */
export function 병합주소인가(주소: unknown, 저장소: string): boolean {
  if (typeof 주소 !== 'string' || 저장소 === '') return false;
  const 뿌리 = 저장소.replace(/\.git$/, '').replace(/\/$/, '');
  if (!뿌리.startsWith('https://')) return false;
  return new RegExp(`^${뿌리.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/pull/\\d{1,10}$`).test(주소);
}

/**
 * 그 서비스의 피그마 토큰. 없으면 null.
 *
 * **집기 라우트와 요청 만들기의 미리 열어 보기(`figmaCheck.ts`)만 부른다.** 비밀값이라 설정 API 는 있는지만 알려 주고 값은 안 준다 (도메인/인증 §8.8).
 * 이 값이 서버 밖으로 나가는 길은 둘이다 — 맥의 집기 응답, 그리고 `api.figma.com` 으로 보내는 열어 보기 요청(도메인/작성 §7 「자료」).
 */
export async function 피그마토큰(서비스: number): Promise<string | null> {
  const pool = await db();
  const r = await pool.query<{ figma_token: string | null }>(
    'SELECT figma_token FROM service WHERE id = $1',
    [서비스],
  );
  const 값 = r.rows[0]?.figma_token ?? null;
  return 값 === '' ? null : 값;
}

/** 지금 이어서 작성할 수 있나 (§7 「이어하기」). 판정 식은 `이어받기되나` 하나다 */
export async function 이어받을수있나(id: number): Promise<boolean> {
  const r = await (await db()).query<{ ok: boolean }>(
    `SELECT ${이어받기되나('a')} AS ok FROM authoring_request a WHERE a.id = $1`,
    [id],
  );
  return r.rows[0]?.ok === true;
}

export async function 한건(id: number, 손?: PoolClient): Promise<요청 | null> {
  const r = await (손 ?? (await db())).query<행>(`SELECT ${칸들} FROM authoring_request WHERE id = $1`, [id]);
  const row = r.rows[0];
  return row === undefined ? null : 빚기(row);
}

/** 목록 한 줄. 기획서 본문은 싣지 않는다 — 목록은 본문을 안 그리고, 한 쪽에 50 건이면 본문 50 개가 실린다 */
// 목록(`한쪽`)은 뿌리마다 한 줄이라 history.ts 로 옮겼다 (2026-09-29 실행 기록)

// 에이전트가 부르는 쓰기(집기·단계·사진 자리·끝내기)는 agentStore.ts 로 뗐다 — 이 파일이 300줄을 넘었다. 부르는 쪽 import 는 그대로 둔다
export { 끝내기, 단계올리기, 사진자리적기, 집기, 집기되돌리기 } from './agentStore.js';
