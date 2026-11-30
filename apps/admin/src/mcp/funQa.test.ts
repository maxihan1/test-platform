// MCP funqa_result — 가장 늦게 끝난 fun QA 리포트를 줄이고, 없거나 게임이 아니면 empty, 작성 칸이 없으면 FORBIDDEN (DB 접속이 있을 때만 돈다)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { 사용자 } from '../auth/store.js';
import { 펀QA결과 } from './funQa.js';

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XMF';
const 웹접두사 = 'XMFA';

const 리포트 = (지표수: number) => ({
  summary: '첫 맵은 못 깼어요',
  caveat: '플레이가 적어요',
  stages: [
    { key: 's1', name: '첫 맵', plays: 12, cleared: 0, line: '보스에서 져요' },
    { key: 's2', name: '둘째 맵', plays: 0, cleared: 0, note: '첫 맵을 못 깨 못 갔어요' },
  ],
  items: Array.from({ length: 지표수 }, (_, i) => ({
    id: `XMF-FQ-${String(i + 1).padStart(3, '0')}`,
    stage: 's1',
    name: '버틴 시간',
    value: '37초',
    sub: '중간값',
    plays: 2,
    ai: '가'.repeat(800),
    where: '세계수 체력',
    unit: '초',
    span: '6웨이브 → 0',
    agg: '판마다',
    bars: [{ label: '1판', value: 37, text: '37초' }],
  })),
});

describe.skipIf(연결 === undefined)('MCP funqa_result', () => {
  let 게임 = 0;
  let 웹 = 0;
  const 사람 = (작성: 'read' | 'none'): 사용자 => ({
    username: 'xmf',
    displayName: 'XMF 검사',
    role: 'member',
    dashboard: 'read',
    mustChangePassword: false,
    services: [게임, 웹].map((id, i) => ({
      id,
      prefix: i === 0 ? 접두사 : 웹접두사,
      name: '',
      color: '',
      projectId: 0,
      projectName: '',
      primary: false,
      kind: i === 0 ? 'GAME' : 'SCREEN',
      permissions: { cases: 'read', runs: 'read', authoring: 작성 },
    })) as 사용자['services'],
  });

  const q = async (sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query(sql, 값);
  };
  const 끝난펀QA = async (result: object, 끝난분전: number): Promise<number> => {
    const r = await q(
      `INSERT INTO authoring_request (service_id, kind, params, requested_by, requested_by_name, status, result, finished_at, build_no, build_env)
       VALUES ($1, 'AUTHOR', '{"funQa":true}', 'xmf', 'XMF 검사', 'DONE', $2, now() - make_interval(mins => $3::int), '59', 'qa') RETURNING id`,
      [게임, JSON.stringify(result), 끝난분전],
    );
    return Number((r.rows[0] as { id: string }).id);
  };
  const 치우기 = () => q('DELETE FROM authoring_request WHERE service_id = ANY($1::bigint[])', [[게임, 웹]]);

  beforeAll(async () => {
    const 만들기 = async (prefix: string, kind: string) =>
      Number(
        (
          (
            await q(
              `INSERT INTO service (prefix, name, color, tests_repo, tests_dir, kind, game_platform)
               VALUES ($1, $1, '#3A5FCD', '', lower($1), $2, CASE WHEN $2 = 'GAME' THEN 'android' END)
               ON CONFLICT (prefix) DO UPDATE SET is_active = true RETURNING id`,
              [prefix, kind],
            )
          ).rows[0] as { id: string }
        ).id,
      );
    게임 = await 만들기(접두사, 'GAME');
    웹 = await 만들기(웹접두사, 'SCREEN');
    await 치우기();
  });

  afterAll(async () => {
    await 치우기();
    await q('DELETE FROM service WHERE id = ANY($1::bigint[])', [[게임, 웹]]);
  });

  it('가장 늦게 끝난 리포트를 스테이지 이름 · 잘린 해석 · 30줄로 줄여 주고 로그 · 막대 · sub 는 싣지 않는다', async () => {
    await 치우기();
    await 끝난펀QA({ funQa: { ...리포트(1), summary: '옛 리포트' } }, 60);
    const 최신 = await 끝난펀QA({ funQa: 리포트(31) }, 5);

    const 답 = await 펀QA결과(사람('read'), 접두사);

    expect(답.ok).toBe(true);
    const data = (답 as { data: Record<string, unknown> & { items: Record<string, unknown>[] } }).data;
    expect(data).toMatchObject({
      requestId: 최신,
      buildNo: '59',
      summary: '첫 맵은 못 깼어요',
      caveat: '플레이가 적어요',
      stages: [
        { name: '첫 맵', plays: 12, cleared: 0, line: '보스에서 져요' },
        { name: '둘째 맵', plays: 0, cleared: 0, note: '첫 맵을 못 깨 못 갔어요' },
      ],
      truncated: true,
      link: '#/funqa?service=XMF',
    });
    expect(data.items).toHaveLength(30);
    expect(data.items[0]).toMatchObject({ id: 'XMF-FQ-001', stage: '첫 맵', plays: 2, where: '세계수 체력', span: '6웨이브 → 0', agg: '판마다' });
    expect(data.items[0]!.ai).toBe(`${'가'.repeat(500)}…(이하 생략)`);
    for (const 칸 of ['bars', 'log', 'sub']) expect(data.items[0]).not.toHaveProperty(칸);
  });

  it('fun QA 가 없거나 리포트를 못 읽거나 게임이 아니면 empty 에 이유가 온다', async () => {
    await 치우기();
    expect(await 펀QA결과(사람('read'), 접두사)).toEqual({ ok: true, data: { empty: '끝난 fun QA 가 없다' } });
    await 끝난펀QA({ funQa: { summary: '모양이 틀림' } }, 1);
    expect(await 펀QA결과(사람('read'), 접두사)).toEqual({ ok: true, data: { empty: 'fun QA 리포트를 읽지 못했다' } });
    expect(await 펀QA결과(사람('read'), 웹접두사)).toEqual({ ok: true, data: { empty: '게임 애플리케이션이 아니다' } });
  });

  it('작성 칸이 없으면 FORBIDDEN 이다', async () => {
    expect(await 펀QA결과(사람('none'), 접두사)).toMatchObject({ ok: false, error: 'FORBIDDEN' });
  });
});
