// 작성 자료 표(authoring_asset)를 읽고 쓰고, DRAFT 요청을 줄에 세운다 (SPEC 공통/4-데이터모델 §6 「작성 자료」)

import type { Pool, PoolClient } from 'pg';

// DATABASE_URL이 없으면 db/index.ts가 import 시점에 던진다. check:tests와 CI는 DB 없이 돌아야 하므로
// 풀은 실제로 쓸 때 가져온다 (store.ts 와 같은 방식)
async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

async function 한묶음<T>(일: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await (await db()).connect();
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

/** 한 요청의 자료 개수 상한. 값의 정본은 도메인/작성 §7 「자료」 표다 */
export const 자료상한 = 20;

export interface 자료 {
  id: number;
  position: number;
  kind: 'FILE' | 'FIGMA' | 'API_DOC';
  name: string;
  figmaUrl: string | null;
  size: number | null;
  // 사람이 넣은 입력인지 에이전트 산출물인지 (§3.6 「★ 역방향」). MARKED 는 어느 입력의 사본인지 가리킨다
  role: 'INPUT' | 'MARKED' | 'REVERSE_SPEC';
  sourceAssetId: number | null;
}

interface 자료행 {
  id: string;
  position: number;
  kind: 'FILE' | 'FIGMA' | 'API_DOC';
  name: string;
  figma_url: string | null;
  size: string | null;
  role: 'INPUT' | 'MARKED' | 'REVERSE_SPEC';
  source_asset_id: string | null;
}

function 빚기(r: 자료행): 자료 {
  return {
    id: Number(r.id),
    position: r.position,
    kind: r.kind,
    name: r.name,
    figmaUrl: r.figma_url,
    size: r.size === null ? null : Number(r.size),
    role: r.role,
    sourceAssetId: r.source_asset_id === null ? null : Number(r.source_asset_id),
  };
}

/**
 * 작성 요청을 DRAFT 로 세우고 피그마 주소마다 자료 한 행을 붙인다.
 *
 * **한 묶음으로 쓴다** — 행만 서고 주소가 빠지면 사람은 넣었다고 여기는데 맥은 못 본다.
 * 주소는 라우트가 이미 정규화했다. 여기서는 믿는다.
 */
export async function 준비세우기(입력: {
  서비스: number;
  누가: string;
  이름: string;
  피그마: string[];
  값?: Record<string, unknown>;
  // 역방향 칸. 라우트가 판정한 값만 온다 — 대조가 아니면 셋 다 비운다 (DB CHECK 가 짝을 가둔다)
  대조?: { env: string; startUrl: string | null };
  // API 애플리케이션 — 작성 중 3회 실행이 돌 대상 서버와 자료로 붙일 판 (도메인/작성 §7 「AUTHOR API 문서 버전」)
  api?: { env: string; 판id: number; version: number };
  // PC 게임의 지원 패드 — 같은 묶음에서 애플리케이션 값을 갈아 끼운다(빈 배열이면 비운다). 안 오면 그대로 (도메인/작성 §7)
  패드?: string[];
}): Promise<number> {
  return 한묶음(async (client) => {
    const r = await client.query<{ id: string }>(
      `INSERT INTO authoring_request
         (service_id, kind, params, requested_by, requested_by_name, status, compare, env, start_url)
       VALUES ($1, 'AUTHOR', $2, $3, $4, 'DRAFT', $5, $6, $7)
       RETURNING id`,
      [
        입력.서비스,
        JSON.stringify(입력.값 ?? {}),
        입력.누가,
        입력.이름,
        입력.대조 !== undefined,
        입력.대조?.env ?? 입력.api?.env ?? null,
        입력.대조?.startUrl ?? null,
      ],
    );
    const id = Number(r.rows[0]!.id);
    if (입력.패드 !== undefined) {
      await client.query('UPDATE service SET game_pads = $2::jsonb WHERE id = $1', [입력.서비스, JSON.stringify(입력.패드)]);
    }
    for (const [i, 주소] of 입력.피그마.entries()) {
      await client.query(
        `INSERT INTO authoring_asset (request_id, position, kind, name, figma_url)
         VALUES ($1, $2, 'FIGMA', $3, $3)`,
        [id, i + 1, 주소],
      );
    }
    if (입력.api !== undefined) {
      await client.query(
        `INSERT INTO authoring_asset (request_id, position, kind, name, api_doc_version_id)
         VALUES ($1, $2, 'API_DOC', $3, $4)`,
        [id, 입력.피그마.length + 1, `API 문서 버전 ${String(입력.api.version)}`, 입력.api.판id],
      );
    }
    return id;
  });
}

/**
 * 파일 자료 한 행을 붙인다. 디스크에 쓰는 것은 라우트다 — 쓰기에 실패하면 `자료지우기` 로 되돌린다.
 *
 * **요청 행을 먼저 잠근다.** 개수 셈과 다음 번호를 한 문장에서 구해도 두 올리기가 같은 순간에 오면
 * 둘이 같은 최댓값을 읽는다 — 그러면 하나는 `UNIQUE` 에 걸려 500 이 나고 상한도 21 개째를 통과시킨다.
 * 잠근 뒤 새 문장을 시작해야 앞엣것이 넣은 행이 보인다. 잠금은 `status='DRAFT'` 를 걸고 잡아서
 * 줄에 세우기(`제출`)와도 순서가 선다.
 */
export async function 자료더하기(
  요청: number,
  파일: { name: string; size: number },
): Promise<{ id: number; position: number } | 'NOT_DRAFT' | 'TOO_MANY'> {
  return 한묶음(async (client) => {
    const 잠금 = await client.query(
      `SELECT 1 FROM authoring_request WHERE id = $1 AND status = 'DRAFT' AND discarded_at IS NULL FOR UPDATE`,
      [요청],
    );
    if (잠금.rowCount !== 1) return 'NOT_DRAFT';
    const r = await client.query<{ id: string; position: number }>(
      `INSERT INTO authoring_asset (request_id, position, kind, name, size)
       SELECT $1, COALESCE(MAX(position), 0) + 1, 'FILE', $2, $3
         FROM authoring_asset
        WHERE request_id = $1
       HAVING count(*) < $4
       RETURNING id, position`,
      [요청, 파일.name, 파일.size, 자료상한],
    );
    const 행 = r.rows[0];
    return 행 === undefined ? 'TOO_MANY' : { id: Number(행.id), position: 행.position };
  });
}

/**
 * 에이전트 산출물(표시 사본·역기획서) 한 행을 붙인다. 디스크는 라우트가 쓴다 (§7 outputs).
 *
 * **자료 개수 상한에 세지 않는다** — 산출물은 입력이 아니다.
 * **요청 행을 먼저 잠근다** — `자료더하기` 와 같은 이유(동시 두 건이 같은 순서 번호를 읽어 500)에 더해,
 * 라우트가 RUNNING 을 본 뒤 끝내기가 끼어들면 끝난 행에 산출물이 붙는다. 잠금 조건에 집은 사람까지 건다.
 */
export async function 산출물더하기(
  요청: number,
  집은이: string,
  파일: { name: string; size: number; role: 'MARKED' | 'REVERSE_SPEC'; source: number | null },
): Promise<{ id: number } | 'NOT_RUNNING'> {
  return 한묶음(async (client) => {
    const 잠금 = await client.query(
      `SELECT 1 FROM authoring_request WHERE id = $1 AND status = 'RUNNING' AND claimed_by = $2 FOR UPDATE`,
      [요청, 집은이],
    );
    if (잠금.rowCount !== 1) return 'NOT_RUNNING';
    const r = await client.query<{ id: string }>(
      `INSERT INTO authoring_asset (request_id, position, kind, name, size, role, source_asset_id)
       SELECT $1, COALESCE(MAX(position), 0) + 1, 'FILE', $2, $3, $4, $5
         FROM authoring_asset
        WHERE request_id = $1
       RETURNING id`,
      [요청, 파일.name, 파일.size, 파일.role, 파일.source],
    );
    return { id: Number(r.rows[0]!.id) };
  });
}

/**
 * 남은 요구로 이어 작성 — 새 DRAFT 작성 요청을 세우고 원본의 **입력** 자료 행을 복사한다(표시 사본 · 역기획서는 안 가져온다).
 * 파일은 라우트가 복사한다 — 디스크 이름 규칙이 거기 있다. 돌려주는 짝으로 원본 파일을 찾는다.
 * 새 요청은 보통 작성 요청과 같아 내려받기 · 표시 원본 · 에이전트 자료 읽기가 그대로다 (§3.6 「남은 요구로 이어 작성」 — 참조하지 않고 복사, 게이트 1)
 */
export async function 이어작성준비(
  입력: {
    서비스: number;
    원본: { id: number; specText: string | null; params: Record<string, unknown> };
    누가: string;
    이름: string;
    대조?: { env: string; startUrl: string | null };
    /** API 애플리케이션 원본의 대상 서버 — 대조가 아니어도 env 를 물려받는다 */
    apiEnv?: string;
    /** 원본 반영에서 「다음에 작성」으로 뺀 보류 tcId — 에이전트가 그 요구를 빠짐으로 센다 */
    heldLater?: string[];
    /** 가이드를 원본 반영 뒤에 저장했다 — 에이전트가 준비 경로 없음 번호도 남은 번호에 넣는다 (작성-케이스 "★ 준비 경로 요청") */
    prepRetry?: boolean;
  },
  // 뿌리 잠금을 쥔 연결 — 주면 그 트랜잭션 안에서 넣는다(잠금 안에서 풀 연결을 또 잡지 않게). 안 주면 제 묶음을 연다
  손?: PoolClient,
): Promise<{ id: number; 파일: { 옛: number; 새: number; name: string }[] }> {
  const 넣기 = async (client: PoolClient) => {
    const r = await client.query<{ id: string }>(
      `INSERT INTO authoring_request
         (service_id, kind, spec_text, params, requested_by, requested_by_name, status, compare, env, start_url, continue_from)
       VALUES ($1, 'AUTHOR', $2, $3, $4, $5, 'DRAFT', $6, $7, $8, $9)
       RETURNING id`,
      [
        입력.서비스,
        입력.원본.specText,
        // 바뀐 API 만 다시 작성은 뿌리 한 번만이다 — 이어 작성이 물려받으면 누를 때 박아 둔 케이스로 다시 쓴다 (도메인/API §3.8).
        // 결정 진행 표시(decision)도 안 물려받는다 — 사람이 새로 시작한 작성이고, 물려받으면 집기가 옛 앞 일을 다시 기다린다 (작성 §7 「결정 목록 통로」)
        // 미룬 롤백 판(rollbackKeys)도 — 물려받으면 이어 작성을 집을 때 롤백 판이 뒤늦게 선다 (도메인/BTS 「새 기능 바퀴」 8)
        // 원본이 이어 작성이면 그 heldLater 는 이미 맡은 것이다 — 물려받지 않고 이번 원본 반영 것으로 갈아 끼운다
        JSON.stringify({
          ...Object.fromEntries(Object.entries(입력.원본.params).filter(([k]) => !['apiApply', 'decision', 'rollbackKeys', 'heldLater', 'prepRetry'].includes(k))),
          ...(입력.heldLater === undefined || 입력.heldLater.length === 0 ? {} : { heldLater: 입력.heldLater }),
          ...(입력.prepRetry === true ? { prepRetry: true } : {}),
        }),
        입력.누가,
        입력.이름,
        입력.대조 !== undefined,
        입력.대조?.env ?? 입력.apiEnv ?? null,
        입력.대조?.startUrl ?? null,
        입력.원본.id,
      ],
    );
    const id = Number(r.rows[0]!.id);
    const 옛것 = await client.query<{ id: string; position: number; kind: 'FILE' | 'FIGMA' | 'API_DOC'; name: string; figma_url: string | null; size: string | null; api_doc_version_id: string | null }>(
      `SELECT id, position, kind, name, figma_url, size, api_doc_version_id FROM authoring_asset
        WHERE request_id = $1 AND role = 'INPUT' ORDER BY position`,
      [입력.원본.id],
    );
    const 파일: { 옛: number; 새: number; name: string }[] = [];
    for (const a of 옛것.rows) {
      const 새 = await client.query<{ id: string }>(
        `INSERT INTO authoring_asset (request_id, position, kind, name, figma_url, size, api_doc_version_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [id, a.position, a.kind, a.name, a.figma_url, a.size, a.api_doc_version_id],
      );
      if (a.kind === 'FILE') 파일.push({ 옛: Number(a.id), 새: Number(새.rows[0]!.id), name: a.name });
    }
    return { id, 파일 };
  };
  return 손 === undefined ? 한묶음(넣기) : 넣기(손);
}

/** 파일 복사에 실패한 이어 작성 초안을 통째로 지운다 — 남으면 폐기 안 된 이어 작성으로 쳐 원본이 영영 막힌다 */
export async function 초안지우기(요청: number): Promise<void> {
  await 한묶음(async (client) => {
    await client.query('DELETE FROM authoring_asset WHERE request_id = $1', [요청]);
    await client.query("DELETE FROM authoring_request WHERE id = $1 AND status = 'DRAFT'", [요청]);
  });
}

/** 파일 쓰기에 실패한 자료 행을 지운다. 행만 남으면 내려받기가 없는 파일을 찾는다 */
export async function 자료지우기(자료번호: number): Promise<void> {
  await (await db()).query('DELETE FROM authoring_asset WHERE id = $1', [자료번호]);
}

export async function 자료목록(요청: number): Promise<자료[]> {
  const r = await (await db()).query<자료행>(
    `SELECT id, position, kind, name, figma_url, size, role, source_asset_id
       FROM authoring_asset WHERE request_id = $1 ORDER BY position`,
    [요청],
  );
  return r.rows.map(빚기);
}

/** 그 요청에 딸린 자료 한 건. **요청 번호까지 맞아야 준다** — 자료 번호만 보면 남의 요청 파일이 번호 하나로 읽힌다 */
export async function 자료한건(요청: number, 자료번호: number): Promise<자료 | null> {
  const r = await (await db()).query<자료행>(
    `SELECT id, position, kind, name, figma_url, size, role, source_asset_id
       FROM authoring_asset WHERE request_id = $1 AND id = $2`,
    [요청, 자료번호],
  );
  const 행 = r.rows[0];
  return 행 === undefined ? null : 빚기(행);
}

/**
 * 줄에 세운다. `DRAFT → PENDING`.
 *
 * **한 문장 UPDATE 가 판정이다** — 자료가 0 이거나 이미 선 행이면 아무것도 안 바뀌고 false 다.
 * 읽고 나서 고치면 그 사이에 맥이 집거나 자료가 빠질 수 있다.
 * fun QA(params.funQa)도 기획서 없이 앞 작성이 남긴 게임 파일로 돌아 자료 0 이 선다 (도메인/작성 §7 submit).
 * 화면만(대조 + 자료 0)은 읽을 기획서 없이 그 화면을 훑으므로 선다 — 시작 주소가 없어도 크롤러가 대상 서버 주소에서 시작한다 (§3.6 「★ 역방향」 · 2026-10-11 PRD-F6-03).
 */
export async function 제출(요청: number, 손?: PoolClient): Promise<boolean> {
  const r = await (손 ?? (await db())).query(
    `UPDATE authoring_request SET status = 'PENDING'
      WHERE id = $1 AND status = 'DRAFT' AND discarded_at IS NULL
        AND (EXISTS (SELECT 1 FROM authoring_asset WHERE request_id = $1) OR compare OR params->>'funQa' = 'true')`,
    [요청],
  );
  return r.rowCount === 1;
}
