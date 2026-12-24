// 판정과 이슈 등록 통로를 실제 DB 와 문으로 보고, 보내기 줄을 가짜 Issue Bunker 로 받는다 (도메인/탐색적테스트 §3.18 "판정과 이슈 등록" · §7)

import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { BTS응답 } from '../bts/client.js';
import { 보낼줄넣기, 보낼줄점검 } from '../bts/outbox.js';
import { 기록, 의심, 탐색차리기, type 탐색차림 } from './dbFixture.js';

vi.mock('../bts/outbox.js', async (원래) => {
  const 것 = await 원래<typeof import('../bts/outbox.js')>();
  return { ...것, 보낼줄넣기: vi.fn(것.보낼줄넣기) };
});

const 연결 = process.env.DATABASE_URL;
const 재현 = { state: 'REPRODUCED', seen: [{ text: '줄지 않았다', same: true }, { text: '줄었다', same: false }], why: null, video: null };

describe.skipIf(연결 === undefined)('결함 의심 판정과 이슈 등록', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  let 폴더 = '';
  const 보낸몸: Record<string, unknown>[] = [];
  const 올린: string[] = [];
  let 답: () => BTS응답 = () => ({ status: 201, json: { data: { key: 'XVU-7' } } });

  const 연결하기 = () =>
    것.pool.query(
      `INSERT INTO bts_link (project_id, base_url, bts_project, bot_username, webhook_secret, status_map, resolution_map, updated_by) VALUES ($1, 'https://bunker.test/', 'CGQ', 'qahub-xvu', 'x', '{}', '{}', '검사')`,
      [것.프로젝트],
    );
  const 끊기 = () => 것.pool.query('DELETE FROM bts_link WHERE project_id = $1', [것.프로젝트]);
  /** 의심들을 보낸 실행 중인 탐색 */
  const 탐색 = async (의심들: object[]) => {
    const id = await 것.시작([await 것.목표넣기('목표')]);
    await 것.집기();
    expect(await 것.보내기(id, 1, 기록({ device: 'pc-pc1', findings: 의심들 }))).toEqual([204, undefined]);
    return { id, 번호들: (await 것.상세(id)).findings.map((f) => f.id) };
  };
  const 하나탐색 = async (덮어: object = {}) => {
    const { id, 번호들 } = await 탐색([의심(1, { repro: 재현, ...덮어 })]);
    return { id, f: 번호들[0]! };
  };
  const 판정 = async (f: number, verdict: unknown) => {
    const r = await 것.부르기('writer', 'PUT', `/explore/findings/${String(f)}/verdict`, { verdict });
    return [r.statusCode, r.json()] as const;
  };
  const 등록 = async (f: number) => {
    const r = await 것.부르기('writer', 'POST', `/explore/findings/${String(f)}/issue`);
    return [r.statusCode, r.json()] as const;
  };
  const 의심상세 = async (id: number, n = 0) => (await 것.상세(id)).findings[n]!;
  const 줄들 = async () => (await 것.pool.query<{ state: string; payload: Record<string, unknown>; issue_key: string | null }>('SELECT state, payload, issue_key FROM bts_outbox WHERE service_id = $1 ORDER BY id', [것.앱.내것])).rows;
  const 보내기점검 = async () => {
    await 것.pool.query(`UPDATE bts_outbox SET next_at = now() WHERE service_id = $1 AND state = 'PENDING'`, [것.앱.내것]);
    await 보낼줄점검(
      async (_자리, method, 경로, 몸) => {
        if (method !== 'POST' || 경로 !== '/api/v1/issues') return { status: 200, json: { data: {} } };
        보낸몸.push(몸 as Record<string, unknown>);
        return 답();
      },
      async (_자리, key, 이름, 내용) => {
        올린.push(`${key} ${이름} ${Buffer.from(내용).toString()}`);
        return 201;
      },
    );
  };
  const 이미 = [409, { error: 'ALREADY_REGISTERED' }];

  beforeAll(async () => {
    것 = await 탐색차리기('XVU');
    폴더 = await realpath(await mkdtemp(join(tmpdir(), 'xvu-')));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    vi.stubEnv('PLATFORM_PUBLIC_URL', 'https://qahub.xvu.test/');
    // finding 은 결과 화면 링크에도 있는 글자다. 링크까지 가려지지 않는지 같이 본다
    await 것.pool.query(
      `INSERT INTO service_env (service_id, env, base_url, is_prod, login_id, login_password, role_accounts) VALUES ($1, 'qa', 'https://xvu.example', false, 'cat', 'Meow!42', '[{"role":"관리자","loginId":"boss","loginPassword":"finding"}]')`,
      [것.앱.내것],
    );
  });
  beforeEach(async () => {
    await 것.비우기();
    await 끊기();
    await 연결하기();
    보낸몸.length = 0;
    올린.length = 0;
    답 = () => ({ status: 201, json: { data: { key: 'XVU-7' } } });
  });
  afterAll(async () => {
    await 것.비우기();
    await 것.pool.query('DELETE FROM service_env WHERE service_id = $1', [것.앱.내것]);
    await 것.정리();
    vi.unstubAllEnvs();
    await rm(폴더, { recursive: true, force: true });
  });

  it('실행 write 만 판정하고 등록한다. 틀린 요청은 400, 없는 번호는 404, 재현되지 않은 것은 409 다', async () => {
    const 상태만 = (state: string) => ({ repro: { state, seen: [], why: null, video: null } });
    const { id, 번호들 } = await 탐색([의심(1, { repro: 재현 }), 의심(2, 상태만('WAITING')), 의심(3, 상태만('NOT_REPRODUCED')), 의심(4, 상태만('NOT_CHECKED'))]);
    const f = 번호들[0]!;
    for (const [method, 길, 몸] of [['PUT', `/explore/findings/${String(f)}/verdict`, { verdict: 'CONFIRMED' }], ['POST', `/explore/findings/${String(f)}/issue`, undefined]] as const) {
      expect(await 것.답('reader', method, 길, 몸)).toEqual([403, 'FORBIDDEN']);
      expect(await 것.답('agent', method, 길, 몸)).toEqual([403, 'FORBIDDEN']);
      expect(await 것.답('outsider', method, 길, 몸)).toEqual([403, 'SERVICE_FORBIDDEN']);
      expect(await 것.답('writer', method, 길.replace(String(f), '999999999'), 몸)).toEqual([404, 'NOT_FOUND']);
    }
    for (const 몸 of [{}, { verdict: 'BUG' }, { verdict: 'ASK', 덤: 1 }, { verdict: undefined }]) expect(await 것.답('writer', 'PUT', `/explore/findings/${String(f)}/verdict`, 몸), JSON.stringify(몸)).toEqual([400, 'INVALID_REQUEST']);
    for (const g of 번호들.slice(1)) {
      for (const v of ['CONFIRMED', 'NOT_DEFECT', 'ASK', null]) expect(await 판정(g, v)).toEqual([409, { error: 'NOT_REPRODUCED' }]);
      expect(await 등록(g)).toEqual([409, { error: 'NOT_CONFIRMED' }]);
    }
    expect((await 것.상세(id)).findings.map((x) => x.verdict)).toEqual([null, null, null, null]);
    expect(await 줄들()).toEqual([]);
  });

  it('판정은 다시 하고 지울 수 있다. 연결하지 않은 프로젝트는 판정만 남고, 연결한 뒤에 등록한다', async () => {
    await 끊기();
    const { id, f } = await 하나탐색();
    expect(await 등록(f)).toEqual([409, { error: 'NOT_CONFIRMED' }]);
    for (const v of ['ASK', 'NOT_DEFECT', 'CONFIRMED'] as const) {
      expect(await 판정(f, v)).toEqual([200, { issue: null }]);
      expect(await 의심상세(id)).toMatchObject({ verdict: v, judgedBy: 'writer 이름', judgedAt: expect.any(String), issue: null });
    }
    expect(await 등록(f)).toEqual([409, { error: 'BTS_NOT_LINKED' }]);
    expect(await 판정(f, null)).toEqual([200, { issue: null }]);
    expect(await 의심상세(id)).toMatchObject({ verdict: null, judgedBy: null, judgedAt: null });
    await 판정(f, 'CONFIRMED');
    expect(await 줄들()).toEqual([]);

    await 연결하기();
    expect((await 의심상세(id)).issue).toBeNull();
    expect(await 등록(f)).toEqual([202, { state: 'PENDING' }]);
    expect(await 등록(f)).toEqual(이미);
    expect((await 의심상세(id)).issue).toEqual({ state: 'PENDING' });
    expect(await 줄들()).toHaveLength(1);
  });

  it('[결함 확정]하면 절차 · 그림과 같이 이슈가 등록되고, 그때부터 판정을 변경할 수 없다', async () => {
    const { id, f } = await 하나탐색({
      title: '비밀번호 Meow!42 로 고기를 던져도 줄지 않는다', steps: ['겨울 맵에 1명으로 들어간다', 'Meow!42 를 넣고 고기를 던진다'], expected: '고기가 하나 준다(Meow!42)', actual: '고기 5개가 그대로다 Meow!42 finding',
      basis: 'PRD', basisText: 'CGP-REQ-012 "던지면 하나 준다" Meow!42', tries: 3, hits: 2, values: [{ at: '0:01', text: '비밀 Meow!42' }], errors: 'NullReferenceException: Meow!42\n  at Meat.Throw()',
    });
    await mkdir(join(폴더, 'authoring', String(id)), { recursive: true });
    await writeFile(join(폴더, 'authoring', String(id), 'explore-1-1.png'), '탐색그림');
    await writeFile(join(폴더, 'authoring', String(id), 'explore-1-1-r.png'), '재현그림');
    await 것.pool.query(`UPDATE authoring_request SET screenshot_dir = $2, build_no = '2.1.3', build_env = 'qa' WHERE id = $1`, [id, `authoring/${String(id)}`]);

    expect(await 판정(f, 'CONFIRMED')).toEqual([200, { issue: { state: 'PENDING' } }]);
    expect(JSON.stringify(await 줄들())).not.toContain('Meow!42');
    for (const v of ['CONFIRMED', 'NOT_DEFECT', null]) expect(await 판정(f, v)).toEqual(이미);
    expect(await 등록(f)).toEqual(이미);

    await 보내기점검();
    expect(보낸몸).toEqual([
      {
        projectKey: 'CGQ',
        summary: '[XVU] 비밀번호 ******** 로 고기를 던져도 줄지 않는다',
        labels: ['QA Hub', '탐색적 테스트'],
        description: [
          `Test Commander 탐색적 테스트 #${String(id)} 에서 찾은 결함입니다`,
          '**환경**: 빌드 2.1.3 · 디바이스 pc-pc1',
          '**재현 횟수**: 탐색 중 3회 중 2회 · 재현 확인 2회 중 1회',
          '',
          '### 재현 절차',
          '1. 겨울 맵에 1명으로 들어간다',
          '2. ******** 를 넣고 고기를 던진다',
          '',
          '### 기대 결과',
          '고기가 하나 준다(********)',
          '',
          '### 실제 결과',
          '고기 5개가 그대로다 ******** ********',
          '',
          '### 근거',
          'PRD와 다름: CGP-REQ-012 "던지면 하나 준다" ********',
          '',
          '### 게임 오류',
          '```',
          'NullReferenceException: ********',
          '  at Meat.Throw()',
          '```',
          '',
          `Test Commander 결과 화면: https://qahub.xvu.test/#/explore/runs/${String(id)}?service=XVU&finding=${String(f)}`,
        ].join('\n'),
      },
    ]);
    expect(올린).toEqual([`XVU-7 authoring-${String(id)}-explore-1-1.png 탐색그림`, `XVU-7 authoring-${String(id)}-explore-1-1-r.png 재현그림`]);
    expect(await 의심상세(id)).toMatchObject({ verdict: 'CONFIRMED', issue: { key: 'XVU-7', url: 'https://bunker.test/issues/XVU-7' } });
    expect((await 줄들()).map((x) => [x.state, x.issue_key])).toEqual([['SENT', 'XVU-7']]);
    expect((await 것.pool.query('SELECT 1 FROM bts_issue_case WHERE service_id = $1', [것.앱.내것])).rowCount).toBe(0);
    for (const v of ['CONFIRMED', 'ASK', null]) expect(await 판정(f, v)).toEqual(이미);
    expect(await 등록(f)).toEqual(이미);
  });

  it('그림이 하나뿐이거나 없어도 등록된다', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { id, 번호들 } = await 탐색([의심(1, { repro: 재현 }), 의심(2, { repro: 재현 })]);
    await mkdir(join(폴더, 'authoring', String(id)), { recursive: true });
    await writeFile(join(폴더, 'authoring', String(id), 'explore-1-1-r.png'), '재현그림');
    // 그림을 한 장도 업로드하지 않은 탐색은 폴더도 적히지 않는다
    expect(await 판정(번호들[1]!, 'CONFIRMED')).toEqual([200, { issue: { state: 'PENDING' } }]);
    await 것.pool.query('UPDATE authoring_request SET screenshot_dir = $2 WHERE id = $1', [id, `authoring/${String(id)}`]);
    await 판정(번호들[0]!, 'CONFIRMED');
    let n = 0;
    답 = () => ({ status: 201, json: { data: { key: `XVU-${String((n += 1))}` } } });
    await 보내기점검();
    expect((await 것.상세(id)).findings.map((x) => x.issue)).toEqual([{ key: 'XVU-2', url: expect.any(String) }, { key: 'XVU-1', url: expect.any(String) }]);
    expect(올린).toEqual([`XVU-2 authoring-${String(id)}-explore-1-1-r.png 재현그림`]);
    vi.mocked(console.error).mockRestore();
  });

  it('여러 사람이 같은 때에 눌러도 이슈는 하나다', async () => {
    const { id, 번호들 } = await 탐색([의심(1, { repro: 재현 }), 의심(2, { repro: 재현 }), 의심(3, { repro: 재현 })]);
    const [가, 나, 다] = 번호들 as [number, number, number];
    const 확정들 = await Promise.all([1, 2, 3, 4].map(() => 판정(가, 'CONFIRMED')));
    expect(확정들.map((x) => x[0]).sort()).toEqual([200, 409, 409, 409]);
    // 다른 판정과 겹치면 어느 쪽이 먼저든 확정과 등록 줄이 같이 남는다
    await Promise.all([판정(나, 'NOT_DEFECT'), 판정(나, 'CONFIRMED'), 판정(나, null)]);
    await 것.pool.query(`UPDATE explore_finding SET verdict = 'CONFIRMED', judged_by = 'xvu-writer', judged_at = now() WHERE id = $1`, [다]);
    expect((await Promise.all([등록(다), 등록(다), 판정(다, 'CONFIRMED')])).filter((x) => x[0] < 300)).toHaveLength(1);
    expect((await 줄들()).map((x) => x.payload.exploreFindingId).sort()).toEqual([가, 나, 다].sort());
    expect((await 것.상세(id)).findings.map((x) => [x.verdict, x.issue])).toEqual(번호들.map(() => ['CONFIRMED', { state: 'PENDING' }]));
  });

  it('보내는 도중에 온 판정은 이슈 번호가 적히기 전에도 거절한다', async () => {
    const { id, f } = await 하나탐색();
    await 판정(f, 'CONFIRMED');
    const 도중: unknown[] = [];
    await 것.pool.query('UPDATE bts_outbox SET next_at = now() WHERE service_id = $1', [것.앱.내것]);
    await 보낼줄점검(async (_자리, _m, 경로) => {
      if (경로 === '/api/v1/issues') 도중.push(await 판정(f, 'NOT_DEFECT'), await 등록(f));
      return { status: 201, json: { data: { key: 'XVU-8' } } };
    }, async () => 201);
    expect(도중).toEqual([이미, 이미]);
    expect(await 의심상세(id)).toMatchObject({ verdict: 'CONFIRMED', issue: { key: 'XVU-8' } });
  });

  it('등록 줄을 넣지 못하면 판정도 남지 않는다', async () => {
    const { id, f } = await 하나탐색();
    vi.mocked(보낼줄넣기).mockRejectedValueOnce(new Error('검사: 줄을 못 넣었다'));
    expect((await 판정(f, 'CONFIRMED'))[0]).toBe(500);
    expect(await 의심상세(id)).toMatchObject({ verdict: null, judgedBy: null, issue: null });
    expect(await 줄들()).toEqual([]);
    expect(await 판정(f, 'CONFIRMED')).toEqual([200, { issue: { state: 'PENDING' } }]);
  });

  it('등록을 포기하면 이유를 보이고, 다시 등록하거나 판정을 변경할 수 있다. 다시 보내는 동안은 등록하는 중이다', async () => {
    const { id, f } = await 하나탐색();
    await 판정(f, 'CONFIRMED');
    답 = () => ({ status: 500, json: null });
    await 보내기점검();
    expect((await 의심상세(id)).issue).toEqual({ state: 'PENDING' });
    expect(await 판정(f, 'ASK')).toEqual(이미);
    for (let i = 0; i < 4; i += 1) await 보내기점검();
    expect((await 의심상세(id)).issue).toEqual({ state: 'GAVE_UP', reason: expect.stringContaining('(500) — 5번 보내고 그만뒀습니다') });

    expect(await 등록(f)).toEqual([202, { state: 'PENDING' }]);
    답 = () => ({ status: 403, json: null });
    await 보내기점검();
    expect((await 의심상세(id)).issue).toEqual({ state: 'GAVE_UP', reason: '권한 없음 — QA Hub AI 계정 권한을 확인하세요 (403)' });

    expect(await 판정(f, 'NOT_DEFECT')).toEqual([200, { issue: null }]);
    expect((await 의심상세(id)).issue).toBeNull();
    expect(await 등록(f)).toEqual([409, { error: 'NOT_CONFIRMED' }]);
    expect(await 판정(f, 'CONFIRMED')).toEqual([200, { issue: { state: 'PENDING' } }]);
    답 = () => ({ status: 201, json: { data: { key: 'XVU-9' } } });
    await 보내기점검();
    expect((await 의심상세(id)).issue).toMatchObject({ key: 'XVU-9' });
  });

  it('에이전트가 그 사이 기록을 다시 보내도 판정 · 등록하는 중 · 이슈 번호가 남는다', async () => {
    const { id, f } = await 하나탐색();
    const 다시 = (title: string) => 것.보내기(id, 1, 기록({ findings: [의심(1, { title, repro: { state: 'NOT_CHECKED', seen: [], why: '끊김', video: null } })] }));
    const [판정답] = await Promise.all([판정(f, 'CONFIRMED'), 것.보내기(id, 1, 기록({ findings: [의심(1, { repro: 재현 })] }))]);
    expect(판정답).toEqual([200, { issue: { state: 'PENDING' } }]);
    await 다시('새 제목 1');
    expect(await 의심상세(id)).toMatchObject({ id: f, title: '새 제목 1', verdict: 'CONFIRMED', judgedBy: 'writer 이름', issue: { state: 'PENDING' }, repro: { state: 'REPRODUCED' } });
    await 보내기점검();
    await 다시('새 제목 2');
    expect(await 의심상세(id)).toMatchObject({ id: f, title: '새 제목 2', verdict: 'CONFIRMED', issue: { key: 'XVU-7' }, repro: { state: 'REPRODUCED' } });
    expect(await 판정(f, null)).toEqual(이미);
  });
});
