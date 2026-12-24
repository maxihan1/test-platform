// 탐색의 알림 줄과 Slack. 상태마다의 내용 · 실행 read 로만 보이는 것 · 사람이 중단한 것은 Slack 으로 보내지 않는 것 (도메인/탐색적테스트 §3.18 "알림" · 공통/3-공유계약 §7.1)

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 알림이끝나길기다린다 } from '../authoring/notify.js';
import { 기록, 의심, 탐색차리기, type 누구, type 탐색차림 } from './dbFixture.js';

const 연결 = process.env.DATABASE_URL;
type 줄 = { kind: string; requestId?: number; title: string; explore?: unknown };

describe.skipIf(연결 === undefined)('탐색 알림', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  const 보냄 = vi.fn<(url: string, init: { body: string }) => Promise<{ ok: boolean }>>();
  const 알림 = async (누가: 누구) => (await 것.부르기(누가, 'GET', '/notifications')).json<{ running: 줄[]; recent: 줄[] }>();
  const 슬랙글 = async () => {
    await 알림이끝나길기다린다();
    return 보냄.mock.calls.map(([, 요청]) => (JSON.parse(요청.body) as { text: string }).text);
  };
  const 대기 = async () => 것.시작([await 것.목표넣기('목표')]);
  const 실행중 = async () => {
    const id = await 대기();
    await 것.집기();
    const 재현 = (state: string) => ({ repro: { state, seen: [], why: null, video: null } });
    const findings = [의심(1, 재현('REPRODUCED')), 의심(2, 재현('REPRODUCED')), 의심(3, 재현('NOT_REPRODUCED')), 의심(4, 재현('NOT_CHECKED')), 의심(5)];
    expect((await 것.보내기(id, 1, 기록({ findings })))[0]).toBe(204);
    return id;
  };
  const 끝 = (id: number, body: object) => 것.답('agent', 'POST', `/authoring/requests/${String(id)}/finish?service=XVV`, body);
  const 중단 = (id: number) => 것.답('writer', 'POST', `/explore/runs/${String(id)}/stop`);
  const 권한 = (누가: 누구, 프로젝트: number, runs: string, authoring: string) =>
    것.pool.query(
      `INSERT INTO user_project (username, project_id, perm_cases, perm_runs, perm_authoring) VALUES ($1, $2, 'none', $3, $4)
       ON CONFLICT (username, project_id) DO UPDATE SET perm_runs = EXCLUDED.perm_runs, perm_authoring = EXCLUDED.perm_authoring`,
      [것.계정이름(누가), 프로젝트, runs, authoring],
    );

  beforeAll(async () => {
    것 = await 탐색차리기('XVV');
    vi.stubEnv('PLATFORM_PUBLIC_URL', 'https://qa.example.com');
    vi.stubGlobal('fetch', 보냄);
    await 것.pool.query(`UPDATE service SET slack_webhook = 'https://hooks.example.com/xvv' WHERE id = $1`, [것.앱.내것]);
  });
  beforeEach(async () => {
    await 것.비우기();
    보냄.mockReset();
    보냄.mockResolvedValue({ ok: true });
  });
  afterAll(async () => {
    await 것.비우기();
    await 것.정리();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('대기 · 실행 중 · 완료 · 실패 · 중단마다 줄의 내용이 §7.1 형태다. 재현 안 됨에는 확인하지 못한 것도 센다', async () => {
    const 서비스 = { serviceId: 것.앱.내것, prefix: 'XVV', serviceName: 'XVV' };
    const id = await 대기();
    const 도는 = { ...서비스, kind: 'authoring', requestId: id, title: '탐색적 테스트', fiveSteps: false, expected: null };
    expect((await 알림('reader')).running).toEqual([{ ...도는, status: 'PENDING', stage: null, startedAt: null }]);
    await 것.집기();
    expect((await 알림('reader')).running).toEqual([{ ...도는, status: 'RUNNING', stage: null, startedAt: expect.any(String) }]);
    await 끝(id, { status: 'DONE' });

    const 바란것: object[] = [{ requestId: id, status: 'DONE', error: null, explore: { reproduced: 0, notReproduced: 0 } }];
    for (const [닫기, error] of [[{ status: 'DONE' }, null], [{ status: 'FAILED', error: 'PC 가 꺼졌습니다\n자세히' }, 'PC 가 꺼졌습니다'], [{ status: 'STOPPED', stopReason: 'LIMIT', error: '한도' }, '한도']] as const) {
      const 다음 = await 실행중();
      expect((await 끝(다음, 닫기))[0]).toBe(200);
      // 다섯째 의심은 확인 전에 닫혀 확인하지 못함이 된다
      바란것.unshift({ requestId: 다음, status: 닫기.status, error, explore: { reproduced: 2, notReproduced: 3 } });
    }
    const 답 = await 알림('reader');
    expect(답.running).toEqual([]);
    expect(답.recent).toEqual(바란것.map((x) => ({ ...서비스, kind: 'authoring', title: '탐색적 테스트', finishedAt: expect.any(String), caseFiles: null, prUrl: null, prdNeedsCheck: 0, funQa: null, ...x })));
  });

  it('7일이 지난 탐색은 싣지 않고, 작성 줄은 explore 가 null 이다', async () => {
    const 옛 = await 실행중();
    await 끝(옛, { status: 'DONE' });
    await 것.pool.query(`UPDATE authoring_request SET finished_at = now() - interval '8 days' WHERE id = $1`, [옛]);
    const 작성 = await 것.작성넣기({ status: 'RUNNING' });
    await 끝(작성, { status: 'FAILED', error: '검사' });
    expect((await 알림('writer')).recent.map((x) => [x.requestId, x.title, x.explore])).toEqual([[작성, '테스트 작성', null]]);
  });

  it('실행 read 만 있으면 탐색 줄만, 작성 read 만 있으면 작성 줄만 보인다', async () => {
    const 탐색 = await 실행중();
    await 끝(탐색, { status: 'DONE' });
    const 작성 = await 것.작성넣기({ status: 'RUNNING' });
    await 권한('reader', 것.프로젝트, 'read', 'none');
    // 알림 통로는 실행 read 가 하나는 있어야 열린다. 다른 프로젝트의 실행 권한은 이 애플리케이션의 탐색을 보여 주지 않는다
    await 권한('outsider', 것.프로젝트, 'none', 'write');
    try {
      const 번호들 = async (누가: 누구) => {
        const 답 = await 알림(누가);
        return [...답.running, ...답.recent].map((x) => x.requestId);
      };
      expect(await 번호들('reader')).toEqual([탐색]);
      expect(await 번호들('outsider')).toEqual([작성]);
      expect(await 번호들('writer')).toEqual([작성, 탐색]);
      expect(await 것.답('agent', 'GET', '/notifications')).toEqual([403, 'FORBIDDEN']);
    } finally {
      await 권한('reader', 것.프로젝트, 'read', 'read');
      await 것.pool.query('DELETE FROM user_project WHERE username = $1 AND project_id = $2', [것.계정이름('outsider'), 것.프로젝트]);
    }
  });

  it('완료 · 실패 · 에이전트가 중단한 탐색을 Slack 으로 한 번씩 알린다', async () => {
    const id = await 실행중();
    await 것.pool.query(`UPDATE authoring_request SET started_at = now() - interval '252 minutes 5 seconds' WHERE id = $1`, [id]);
    await 끝(id, { status: 'DONE' });
    expect((await 끝(id, { status: 'DONE' }))[0]).toBe(409);
    const 링크 = (n: number) => ['', `결과 보기 https://qa.example.com/#/explore/runs/${String(n)}?service=XVV`];
    expect(await 슬랙글()).toEqual([[`[완료] XVV · 탐색적 테스트 #${String(id)}`, '재현된 결함 의심 2건 · 재현 안 됨 3건 · 소요 시간 4시간 12분', ...링크(id)].join('\n')]);

    보냄.mockClear();
    const 실패 = await 실행중();
    await 끝(실패, { status: 'FAILED', error: 'PC 가 꺼졌습니다\n자세히' });
    const 한도 = await 실행중();
    await 끝(한도, { status: 'STOPPED', stopReason: 'LIMIT' });
    expect(await 슬랙글()).toEqual([[`[실패] XVV · 탐색적 테스트 #${String(실패)}`, 'PC 가 꺼졌습니다', ...링크(실패)].join('\n'), [`[중단] XVV · 탐색적 테스트 #${String(한도)}`, ...링크(한도)].join('\n')]);
  });

  it('사람이 중단한 것은 보내지 않는다. 대기 중 · 실행 중 · 신호가 끊긴 것 모두다', async () => {
    expect(await 중단(await 대기())).toEqual([200, undefined]);
    const 실행 = await 실행중();
    await 중단(실행);
    expect((await 끝(실행, { status: 'STOPPED', stopReason: 'USER' }))[0]).toBe(200);
    const 끊김 = await 실행중();
    await 것.신호끊기(끊김);
    await 중단(끊김);
    expect((await 것.상세(끊김)).stopReason).toBe('AGENT_LOST');
    expect(await 슬랙글()).toEqual([]);
  });

  it('Slack 이 답하지 않아도 finish 는 성공한다', async () => {
    const 로그 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    보냄.mockRejectedValue(new Error('닿지 않는다'));
    const id = await 실행중();
    expect((await 끝(id, { status: 'DONE' }))[0]).toBe(200);
    await 알림이끝나길기다린다();
    expect(로그).toHaveBeenCalledWith(expect.stringContaining(`탐색 ${String(id)}의 Slack 알림을 보내지 못했다: 닿지 않는다`));
    로그.mockRestore();
  });
});
