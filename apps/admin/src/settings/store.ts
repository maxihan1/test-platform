// 서비스를 만들고 고치는 곳과 설정 공용 도우미 (SPEC §7 설정 API · §8.8). 계정은 users.ts 다.
// 둘 다 **지우지 않는다** — is_active 를 내릴 뿐이다. 지우면 그것으로 돌린 과거 실행의 증적이 흔들린다

import type { Pool, PoolClient } from 'pg';

import type { 코드저장소줄 } from '../bts/link.js';

import { type 대상서버, type 대상서버입력, 대상서버넣기, 대상서버칸식 } from './envs.js';
import { 설정오류 } from './errors.js';
import { 프로시저스위치 } from './procedureSwitch.js';

export { 설정오류, type 오류코드 } from './errors.js';

export type 게임플랫폼 = 'android' | 'windows';

export interface 서비스행 {
  id: number;
  prefix: string;
  name: string;
  color: string;
  projectId: number;
  projectName: string;
  testsRepo: string;
  testsDir: string;
  /** 만들 때 정하고 바꾸지 않는다 (도메인/API §3.8) */
  kind: 'SCREEN' | 'APP' | 'GAME' | 'API';
  /** 게임 하나에 플랫폼 하나 — 만들 때 정하고 바꾸지 않는다. GAME 이 아니면 null (도메인/게임 §3.10 결정 27) */
  gamePlatform: 게임플랫폼 | null;
  /** 지원 패드 — PC 게임만 채운다. 작성 시작이 갈아 끼운다 */
  gamePads: string[];
  /** 「프로시저 작성」 스위치 — APP · GAME 만 켤 수 있다 (도메인/실행 「프로시저 작성 스위치」) */
  procedureMode: boolean;
  apiDocPath: string | null;
  apiDocEnv: string | null;
  isActive: boolean;
  caseCount: number;
  envs: 대상서버[];
  hasSlackWebhook: boolean;
  hasFigmaToken: boolean;
  crawlExclude: string[];
  /** 수정 AI 만 쓴다. 비어도 된다 (도메인/BTS §7) */
  codeRepos: 코드저장소줄[];
}

export async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

export async function 한묶음<T>(일: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = await db();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const 결과 = await 일(client);
    await client.query('COMMIT');
    return 결과;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// 케이스 수는 test_case 에 서비스 칸이 없어 접두사로 센다. 그 표에는 서비스 칸이 없고 앞으로도 없다 (SPEC §6)
const 서비스들 = `
  SELECT s.id, s.prefix, s.name, s.color, s.project_id, p.name AS project_name, s.tests_repo, s.tests_dir, s.is_active, s.crawl_exclude, s.code_repos,
         s.kind, s.api_doc_path, s.api_doc_env, s.game_platform, s.game_pads, s.procedure_mode,
         (s.slack_webhook IS NOT NULL AND s.slack_webhook <> '') AS has_slack_webhook,
         (s.figma_token IS NOT NULL AND s.figma_token <> '') AS has_figma_token,
         (SELECT count(*) FROM test_case tc
           WHERE tc.tc_id LIKE s.prefix || '-%' AND tc.is_active) AS case_count,
         COALESCE(json_agg(${대상서버칸식} ORDER BY e.env) FILTER (WHERE e.env IS NOT NULL), '[]') AS envs
    FROM service s
    JOIN project p ON p.id = s.project_id
    LEFT JOIN service_env e ON e.service_id = s.id
   GROUP BY s.id, p.id
   ORDER BY s.prefix`;

interface 서비스원행 {
  id: string;
  prefix: string;
  name: string;
  color: string;
  project_id: string;
  project_name: string;
  tests_repo: string;
  tests_dir: string;
  kind: 'SCREEN' | 'APP' | 'GAME' | 'API';
  game_platform: 게임플랫폼 | null;
  game_pads: string[];
  procedure_mode: boolean;
  api_doc_path: string | null;
  api_doc_env: string | null;
  is_active: boolean;
  has_slack_webhook: boolean;
  has_figma_token: boolean;
  crawl_exclude: string[];
  code_repos: 코드저장소줄[];
  case_count: string;
  envs: 대상서버[];
}

export async function 서비스목록(): Promise<서비스행[]> {
  const pool = await db();
  const rows = await pool.query<서비스원행>(서비스들);
  return rows.rows.map((r) => ({
    // BIGSERIAL 은 pg 가 글자열로 준다. 경계에서 숫자로 바꾼다 (execution/store.ts 와 같은 규약)
    id: Number(r.id),
    prefix: r.prefix,
    name: r.name,
    color: r.color,
    projectId: Number(r.project_id),
    projectName: r.project_name,
    testsRepo: r.tests_repo,
    testsDir: r.tests_dir,
    kind: r.kind,
    gamePlatform: r.game_platform,
    gamePads: r.game_pads,
    procedureMode: r.procedure_mode,
    apiDocPath: r.api_doc_path,
    apiDocEnv: r.api_doc_env,
    isActive: r.is_active,
    caseCount: Number(r.case_count),
    envs: r.envs,
    // 웹훅 주소 자체는 응답에 담지 않는다. 비밀값이라 설정됐는지만 준다 (SPEC §7 · §8.8)
    hasSlackWebhook: r.has_slack_webhook,
    // 피그마 토큰도 같다 (2026-09-23, 도메인/인증 §8.8)
    hasFigmaToken: r.has_figma_token,
    crawlExclude: r.crawl_exclude,
    codeRepos: r.code_repos,
  }));
}

export interface 서비스입력 {
  prefix: string;
  name: string;
  color: string;
  /** 설정 API 는 꼭 받는다. 빠지면 DB 트리거가 같은 이름 프로젝트를 붙인다 — 첫 서비스를 만드는 scripts/add-service.ts 의 입구다 */
  projectId?: number;
  testsRepo: string;
  testsDir: string;
  envs: 대상서버입력[];
  slackWebhook?: string;
  figmaToken?: string;
  crawlExclude?: string[];
  kind?: 'SCREEN' | 'APP' | 'GAME' | 'API';
  /** GAME 일 때만. 안 보내면 'android' — 라우트가 NOT_GAME_SERVICE · BAD_GAME_PLATFORM 을 먼저 막는다 */
  gamePlatform?: 게임플랫폼;
  apiDocPath?: string | null;
  apiDocEnv?: string | null;
}

async function 프로젝트확인(client: PoolClient, id: number): Promise<void> {
  const rows = await client.query('SELECT 1 FROM project WHERE id = $1', [id]);
  if (rows.rowCount === 0) throw new 설정오류('PROJECT_NOT_FOUND');
}

// 권한 배정은 프로젝트를 만들 때 한다 (projects.ts). 여기서는 하지 않는다 — 그 프로젝트 권한자에게 새 애플리케이션이 바로 열린다 (도메인/인증 §3.5)
export async function 서비스만들기(입력: 서비스입력): Promise<number> {
  return 한묶음(async (client) => {
    if (입력.projectId !== undefined) await 프로젝트확인(client, 입력.projectId);
    const rows = await client.query<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, slack_webhook, figma_token, crawl_exclude, project_id, kind, api_doc_path, api_doc_env, game_platform)
            VALUES ($1, $2, $3, $4, $5, NULLIF($6, ''), NULLIF($7, ''), $8, $9, $10, $11, $12, $13)
       ON CONFLICT (prefix) DO NOTHING
         RETURNING id`,
      [
        입력.prefix,
        입력.name,
        입력.color,
        입력.testsRepo,
        입력.testsDir,
        입력.slackWebhook ?? '',
        입력.figmaToken ?? '',
        입력.crawlExclude ?? [],
        입력.projectId ?? null,
        입력.kind ?? 'SCREEN',
        입력.apiDocPath ?? null,
        입력.apiDocEnv ?? null,
        // DB CHECK 가 GAME 만 값을 갖게 묶는다 — 종류가 GAME 일 때만 기본값을 채운다
        입력.kind === 'GAME' ? (입력.gamePlatform ?? 'android') : null,
      ],
    );
    const id = rows.rows[0]?.id === undefined ? undefined : Number(rows.rows[0].id);
    // 접두사는 tcId 안에 이미 박혀 있다. 겹치면 그 케이스가 어느 서비스 것인지 갈 수 없다 (SPEC §8.8)
    if (id === undefined) throw new 설정오류('PREFIX_TAKEN');

    await 대상서버넣기(client, id, 입력.envs);
    return id;
  });
}

export interface 서비스수정 {
  name?: string;
  color?: string;
  /** 다른 프로젝트로 옮긴다 */
  projectId?: number;
  testsRepo?: string;
  testsDir?: string;
  isActive?: boolean;
  envs?: 대상서버입력[];
  slackWebhook?: string;
  figmaToken?: string;
  crawlExclude?: string[];
  codeRepos?: 코드저장소줄[];
  procedureMode?: boolean;
  /** 둘 다 안 보내면 그대로, null 이면 비운다 */
  apiDocPath?: string | null;
  apiDocEnv?: string | null;
}

/** 「프로시저 작성」이 꺼짐에서 켜짐으로 바뀐 저장이면 true — 부른 쪽이 그 애플리케이션을 바로 다시 스캔한다 */
export async function 서비스고치기(id: number, 수정: 서비스수정): Promise<boolean> {
  let 풀예약들: { id: number; serial: string; visionId: string }[] = [];
  const 켜졌다 = await 한묶음(async (client) => {
    const 켜졌다 = 수정.procedureMode === undefined ? false : await 프로시저스위치(client, id, 수정.procedureMode);
    if (수정.projectId !== undefined) await 프로젝트확인(client, 수정.projectId);
    const 옛프로젝트 =
      수정.projectId === undefined
        ? undefined
        : (await client.query<{ project_id: string }>('SELECT project_id FROM service WHERE id = $1', [id])).rows[0]?.project_id;
    const rows = await client.query(
      `UPDATE service
          SET name       = COALESCE($2, name),
              color      = COALESCE($3, color),
              tests_repo = COALESCE($4, tests_repo),
              tests_dir  = COALESCE($5, tests_dir),
              is_active  = COALESCE($6, is_active),
              slack_webhook = CASE WHEN $7::text IS NULL THEN slack_webhook
                                   WHEN $7 = '' THEN NULL
                                   ELSE $7 END,
              figma_token = CASE WHEN $8::text IS NULL THEN figma_token
                                 WHEN $8 = '' THEN NULL
                                 ELSE $8 END,
              crawl_exclude = COALESCE($9::text[], crawl_exclude),
              project_id = COALESCE($10, project_id),
              api_doc_path = CASE WHEN $11 THEN $12 ELSE api_doc_path END,
              api_doc_env  = CASE WHEN $13 THEN $14 ELSE api_doc_env END,
              code_repos   = COALESCE($15::jsonb, code_repos),
              procedure_mode = COALESCE($16, procedure_mode)
        WHERE id = $1`,
      [
        id,
        수정.name ?? null,
        수정.color ?? null,
        수정.testsRepo ?? null,
        수정.testsDir ?? null,
        수정.isActive ?? null,
        수정.slackWebhook ?? null,
        수정.figmaToken ?? null,
        수정.crawlExclude ?? null,
        수정.projectId ?? null,
        수정.apiDocPath !== undefined,
        수정.apiDocPath ?? null,
        수정.apiDocEnv !== undefined,
        수정.apiDocEnv ?? null,
        수정.codeRepos === undefined ? null : JSON.stringify(수정.codeRepos),
        수정.procedureMode ?? null,
      ],
    );
    if (rows.rowCount === 0) throw new 설정오류('NOT_FOUND');
    // 옮겨서 비게 된 프로젝트는 서비스를 지울 때와 같이 지운다 — 처음 옮길 때 서비스마다 같은 이름 프로젝트가 있어 안 지우면 빈 프로젝트가 쌓인다
    if (옛프로젝트 !== undefined) {
      // 지울 프로젝트의 정기 실행 디바이스 예약을 읽어 두고 커밋한 뒤 푼다 — 세트와 예약 표가 같이 지워지면 VISION 예약이 14일까지 남는다 (§3.16 "디바이스 예약" "수정 · 끄기")
      // 정기 실행 모듈은 실행 · 토큰 모듈을 읽어 설정 모듈과 고리가 생기므로 쓸 때 부른다
      const { 프로젝트예약들 } = await import('../sched/reserve.js');
      풀예약들 = await 프로젝트예약들(client, Number(옛프로젝트));
      await client.query(
        'DELETE FROM project p WHERE p.id = $1 AND NOT EXISTS (SELECT 1 FROM service s WHERE s.project_id = p.id)',
        [옛프로젝트],
      );
    }
    if (수정.envs !== undefined) await 대상서버넣기(client, id, 수정.envs);
    return 켜졌다;
  });
  if (풀예약들.length > 0) await (await import('../sched/reserve.js')).프로젝트예약풀기(풀예약들);
  return 켜졌다;
}
