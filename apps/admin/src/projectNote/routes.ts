// 노트 고치기 결과를 받는 통로 — 바뀐 문서만 받아 이전 버전에 겹치고 새 버전 하나를 만든다 (도메인/BTS §7 「POST /api/authoring/requests/:id/note」)

import type { FastifyInstance } from 'fastify';
import type { Pool, PoolClient } from 'pg';
import { z } from 'zod';

import { 집은쪽인가 } from '../authoring/agentRoutes.js';
import { 지금노트 } from './claim.js';
import { 노트겹치기, 노트보관 } from './note.js';

async function db(): Promise<Pool> {
  const { pool } = await import('../db/index.js');
  return pool;
}

// 길이 상한은 여기서 안 본다 — 노트겹치기가 NOTE_TOO_LONG 으로 이름 붙여 거절해야 AI 가 무엇을 나눌지 안다
const 몸형태 = z.object({
  docs: z.array(z.object({ name: z.string(), summary: z.string(), body: z.string() }).strict()),
  remove: z.array(z.string()).optional(),
}).strict();

/**
 * 보관 — 반영이 끝난 사건(받은 일이 DONE 이거나 판을 남김) 중 날수가 지난 것, 그다음 최근 남길판 밖이면서 날수가 지난 판을 지운다.
 * 사건이 먼저다 — 실패한 일의 사건은 「그 일의 판이 있다」로 반영을 안다(claim.ts). 판만 먼저 지우면 그 사건을 다시 받아 노트에 두 번 적는다.
 * 판은 자기가 받은 사건보다 늦게 저장되므로, 판이 날수를 넘겼으면 그 사건도 이미 넘겨 여기서 같이 지워진다
 */
export async function 오래된것지우기(손: Pick<PoolClient, 'query'>, projectId: number, 지금판: number): Promise<void> {
  await 손.query(
    `DELETE FROM project_note_event e
      WHERE e.project_id = $1 AND e.created_at < now() - make_interval(days => $2)
        AND EXISTS (SELECT 1 FROM authoring_request r WHERE r.id = e.request_id
                     AND (r.status = 'DONE' OR EXISTS (SELECT 1 FROM project_note n WHERE n.request_id = r.id)))`,
    [projectId, 노트보관.날수],
  );
  await 손.query('DELETE FROM project_note WHERE project_id = $1 AND version <= $2 AND saved_at < now() - make_interval(days => $3)', [
    projectId,
    지금판 - 노트보관.남길판,
    노트보관.날수,
  ]);
}

export default async function projectNoteRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Params: { id: string }; Body: unknown }>('/authoring/requests/:id/note', async (req, reply) => {
    const 행 = await 집은쪽인가(req, reply);
    if (행 === null) return reply;
    // 프로젝트 칸은 NOTE 와 그 RERUN 에만 찬다(authoring_request_project_kind_check)
    const projectId = 행.projectId;
    if (projectId === null || 행.status !== 'RUNNING') return reply.code(409).send({ error: 'NOT_RUNNING', detail: 행.status });
    const 형태 = 몸형태.safeParse(req.body);
    if (!형태.success) return reply.code(400).send({ error: 'BAD_NOTE', detail: 형태.error.issues[0]?.path.join('.') ?? '' });

    const 손 = await (await db()).connect();
    try {
      await 손.query('BEGIN');
      // 프로젝트 행을 잠가 저장을 한 줄로 세운다 — 버전 번호를 읽고 넣는 사이에 다른 저장이 끼면 둘이 같은 번호를 노린다(PK 가 마지막 그물)
      await 손.query('SELECT 1 FROM project WHERE id = $1 FOR UPDATE', [projectId]);
      // 요청 행도 잠그고 다시 본다 — 그냥 읽으면 끝내기가 같은 때 STOPPED 로 바꾸고 커밋해도 이 저장은 RUNNING 을 보고 끝난 일의 판을 만든다.
      // 잠그면 끝내기가 먼저면 끝난 상태를 읽고, 이쪽이 먼저면 끝내기가 이 커밋을 기다린다
      const 지금 = await 손.query<{ status: string }>('SELECT status FROM authoring_request WHERE id = $1 FOR UPDATE', [행.id]);
      if (지금.rows[0]?.status !== 'RUNNING') {
        await 손.query('ROLLBACK');
        return reply.code(409).send({ error: 'NOT_RUNNING', detail: 지금.rows[0]?.status ?? '' });
      }
      const 앞 = await 지금노트(projectId, 손);
      const 겹침 = 노트겹치기(앞?.docs ?? [], 형태.data.docs, 형태.data.remove ?? []);
      if (!겹침.ok) {
        await 손.query('ROLLBACK');
        return reply.code(400).send({ error: 겹침.error, detail: 겹침.detail });
      }
      const version = (앞?.version ?? 0) + 1;
      await 손.query('INSERT INTO project_note (project_id, version, docs, request_id) VALUES ($1, $2, $3, $4)', [
        projectId,
        version,
        JSON.stringify(겹침.docs),
        행.id,
      ]);
      await 오래된것지우기(손, projectId, version);
      await 손.query('COMMIT');
      return reply.code(201).send({ version });
    } catch (err) {
      await 손.query('ROLLBACK');
      throw err;
    } finally {
      손.release();
    }
  });
}
