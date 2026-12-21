// 러너 호출이 SPEC §5.2 계약대로 나가고, 러너가 죽거나 거절해도 그 항목만 NA로 접히는지 본다.
// 진짜 러너 대신 같은 계약을 흉내내는 서버를 띄운다 — 컨테이너 없이도 돌아야 하는 검사다

import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ExecuteRequest, ScenarioExecuteRequest } from '@platform/kit';

import { 케이스판 } from '../apidoc/caseDoc.js';

import { 항목화면, 항목화면을닫는다, 항목화면을연다 } from './live.js';
import { PC화면자리 } from './pcScreen.js';
import { callRunner, callScenarioRunner, httpTimeoutMs, 러너에보낸다, 보낸다, 시험진행, 진행 } from './runner.js';
import type { PendingItem } from './store.js';
import { 러너답 } from './runnerFixture.js';

// 화면 애플리케이션 케이스로 둔다 — API 케이스 검사가 저마다 바꿔 낀다
vi.mock('../apidoc/caseDoc.js', () => ({ 케이스판: vi.fn(async () => ({})) }));

const 항목: PendingItem = {
  historyId: 42,
  execId: 42,
  tcId: 'DEMO-001',
  platform: 'desktop',
  filePath: 'demo/DEMO-001.spec.ts',
  baseUrl: 'https://qa.example.com',
  params: { 아이디: 'tester' },
  expected: { 결과: true },
  timeoutMs: 5000,
};

let 가짜러너: FastifyInstance | null = null;

async function 붙인다(app: FastifyInstance): Promise<void> {
  await app.listen({ port: 0, host: '127.0.0.1' });
  const addr = app.server.address();
  process.env.RUNNER_URL = `http://127.0.0.1:${typeof addr === 'object' && addr !== null ? addr.port : 0}`;
  가짜러너 = app;
}

async function 띄운다(handler: (body: ExecuteRequest) => Promise<unknown> | unknown): Promise<void> {
  const app = Fastify();
  app.post('/execute', async (req, reply) => {
    const out = await handler(req.body as ExecuteRequest);
    if (typeof out === 'object' && out !== null && 'code' in out) {
      const { code, body } = out as { code: number; body: unknown };
      return reply.code(code).send(body);
    }
    return out;
  });
  await 붙인다(app);
}

async function 진행띄운다(code: number, body: unknown): Promise<void> {
  const app = Fastify();
  app.get('/progress', async (_req, reply) => reply.code(code).send(body));
  await 붙인다(app);
}

afterEach(async () => {
  await 가짜러너?.close();
  가짜러너 = null;
  delete process.env.RUNNER_URL;
});

describe('callRunner', () => {
  it('HTTP 제한 시간은 러너 제한 시간보다 30초 길다', () => {
    // 러너가 먼저 끊어야 부분 결과가 남는다 (SPEC §5.2)
    expect(httpTimeoutMs(5000)).toBe(35_000);
    expect(httpTimeoutMs(300_000)).toBe(330_000);
  });

  it('한도 없는 게임 시나리오(0)는 통신 상한 120분이다', () => {
    expect(httpTimeoutMs(0)).toBe(7_200_000);
  });

  it('한도 없는 항목은 러너와 통신이 끊기면 러너에 그 항목을 멈춰 달라고 한다 — 한도 있는 항목은 러너가 스스로 끊는다', async () => {
    const 멈춤: unknown[] = [];
    const app = Fastify();
    app.post('/execute', async (req) => { req.raw.socket.destroy(); });
    app.post('/abort', async (req) => { 멈춤.push(req.body); return { aborted: true }; });
    await 붙인다(app);
    const 요청 = (historyId: number, timeoutMs: number) => ({ runId: 1, historyId, timeoutMs, cases: [{ tcId: 'DEMO-001', params: {}, expected: {} }] }) as unknown as ExecuteRequest;

    expect((await 보낸다(요청(43, 0))).results[0]?.status).toBe('NA');
    expect((await 보낸다(요청(44, 5000))).results[0]?.status).toBe('NA');
    expect(멈춤).toEqual([{ historyId: 43 }]);
  });

  it('옛 형태 케이스는 케이스 1건짜리 목록으로 보낸다', async () => {
    let 받은것: ExecuteRequest | null = null;
    await 띄운다((body) => {
      받은것 = body;
      return 러너답(body);
    });

    await callRunner(7, 항목);
    expect(받은것).toEqual({
      runId: 7,
      historyId: 42,
      platform: 'desktop',
      filePath: 'demo/DEMO-001.spec.ts',
      baseUrl: 'https://qa.example.com',
      cases: [{ tcId: 'DEMO-001', params: { 아이디: 'tester' }, expected: { 결과: true } }],
      timeoutMs: 5000,
      live: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown as string,
    });
  });

  it('브라우저 항목은 보낼 때마다 새 장면 열쇠를 싣고 도는 동안만 메모리에 둔다', async () => {
    const 받은것: ExecuteRequest[] = [];
    const 도는중: (string | undefined)[] = [];
    await 띄운다((body) => {
      받은것.push(body);
      도는중.push(항목화면(body.historyId)?.열쇠);
      return 러너답(body);
    });

    await callRunner(7, 항목);
    await callRunner(7, { ...항목, platform: 'mobile' });

    expect(도는중).toEqual(받은것.map((b) => b.live));
    expect(받은것[0]!.live).not.toBe(받은것[1]!.live);
    expect(항목화면(42)).toBeUndefined();
  });

  it('API 케이스는 장면 열쇠를 안 싣고, android 항목은 열쇠와 잡은 폰 링크를 도는 동안만 단다', async () => {
    const 받은것: ExecuteRequest[] = [];
    const 도는중: ({ 열쇠?: string; vision?: string } | undefined)[] = [];
    await 띄운다((body) => {
      받은것.push(body);
      도는중.push({ ...항목화면(body.historyId) });
      return 러너답(body);
    });
    vi.mocked(케이스판).mockResolvedValueOnce({ apiDoc: { version: 1, doc: {} } });

    await callRunner(7, 항목);
    await callRunner(7, { ...항목, platform: 'android' }, () => false, { udid: 'R3', 토큰: undefined, 화면: 'https://vision.example.com/#phone=R3' });

    expect(받은것[0]!.live).toBeUndefined();
    expect(받은것[1]!.live).toMatch(/^[0-9a-f-]{36}$/);
    // 보낸 항목은 실행 · 제한 · 보낸 때를 같이 든다 — 러너가 첫 단계를 알리기 전에도 진행 응답이 싣는다 (점검표 B2)
    const 보냄 = { runId: 7, timeoutMs: 5000, 보낸때: expect.any(Number) };
    expect(도는중).toEqual([{ 보냄 }, { 보냄, 열쇠: 받은것[1]!.live, vision: 'https://vision.example.com/#phone=R3' }]);
    expect(항목화면(42)).toBeUndefined();
  });

  it('항목 경과는 폰을 잡고 Chrome 을 켠 시간 말고 러너에 보낸 때부터 잰다 — 제한이 테스트 시계라 앞 시간까지 세면 멀쩡한 케이스가 제한을 넘어 보인다', async () => {
    let 보낸때 = 0;
    await 띄운다((body) => {
      보낸때 = 항목화면(body.historyId)!.보냄!.보낸때;
      return 러너답(body);
    });
    항목화면을연다(42, true, { runId: 7, timeoutMs: 5000 });
    const 연때 = 항목화면(42)!.보냄!.보낸때;
    try {
      await new Promise((r) => setTimeout(r, 50));
      await 보낸다({ runId: 7, historyId: 42, platform: 'mobile', filePath: 'demo/DEMO-001.spec.ts', baseUrl: 'https://qa.example.com', timeoutMs: 5000, cases: [{ tcId: 'DEMO-001', params: {}, expected: {} }] });
      expect(보낸때 - 연때).toBeGreaterThanOrEqual(40);
    } finally {
      항목화면을닫는다(42);
    }
  });

  it('항목의 엔진 칸을 그대로 싣는다 (도메인/게임 §3.10 결정 6)', async () => {
    let 받은것: ExecuteRequest | null = null;
    await 띄운다((body) => {
      받은것 = body;
      return 러너답(body);
    });

    const gamePopups = [{ window: '/Canvas/Invite', close: '/Canvas/Invite/Decline' }];
    await callRunner(7, { ...항목, engine: 'GAME', adminKey: { header: 'X-Admin-Key', value: 'k-1234' }, gamePopups });
    expect(받은것).toMatchObject({ cases: [{ tcId: 'DEMO-001' }], engine: 'GAME', adminKey: { header: 'X-Admin-Key', value: 'k-1234' }, gamePopups });
  });

  it('디스패처가 잡은 폰이 오면 팜을 거치지 않고 그 번호로 보낸다 — 멈춘 실행이면 보내지 않는다', async () => {
    const 받은것: ExecuteRequest[] = [];
    await 띄운다((body) => {
      받은것.push(body);
      return 러너답(body);
    });
    const 폰항목: PendingItem = { ...항목, platform: 'android' };

    expect((await callRunner(7, 폰항목, () => false, { udid: 'R3CR10TCVCD', 토큰: undefined })).status).toBe('PASS');
    expect(받은것.map((b) => b.udid)).toEqual(['R3CR10TCVCD']);
    expect(받은것[0]).not.toHaveProperty('farmToken');

    expect((await callRunner(7, 폰항목, () => true, { udid: 'R3CR10TCVCD', 토큰: undefined })).error?.message).toContain('중단된 실행');
    expect(받은것).toHaveLength(1);

    await callRunner(7, 폰항목, () => false, { udid: 'R3CR10TCVCD', 토큰: 'pat_kim' });
    expect(받은것[1]?.farmToken).toBe('pat_kim');
  });

  it('윈도우 PC 항목은 디스패처가 잡고 깐 PC 번호와 게임 이름으로만 보낸다 — PC 를 안 잡았으면 보내지 않는다', async () => {
    const 받은것: ExecuteRequest[] = [];
    const 화면자리: (PC화면자리 | undefined)[] = [];
    await 띄운다((body) => {
      받은것.push(body);
      화면자리.push(PC화면자리(`item:${String(body.historyId)}`));
      return 러너답(body);
    });
    const PC항목: PendingItem = { ...항목, platform: 'windows-ps5', engine: 'GAME', buildId: 9 };

    expect((await callRunner(7, PC항목, () => false, { udid: 'pc-pc1', 토큰: 'pat_kim', 게임: 'BossRoom' })).status).toBe('PASS');
    expect(받은것[0]).toMatchObject({ platform: 'windows-ps5', udid: 'pc-pc1', app: 'BossRoom', engine: 'GAME', farmToken: 'pat_kim' });
    // 화면 영상 자리는 PC 를 잡고 도는 동안만 있다 (도메인/게임 §3.10 「증적 · 결과」)
    expect(화면자리).toEqual([{ serial: 'pc-pc1', 토큰: 'pat_kim' }]);
    expect(PC화면자리('item:42')).toBeUndefined();

    expect((await callRunner(7, PC항목)).error?.message).toBe('Windows PC 를 할당하지 않은 항목입니다');
    expect(받은것).toHaveLength(1);
  });

  it('API 케이스면 그 케이스 판 원문을 싣는다 (도메인/API §3.8)', async () => {
    const 판 = { version: 3, doc: { openapi: '3.1.0', paths: {} } };
    vi.mocked(케이스판).mockResolvedValueOnce({ apiDoc: 판 });
    let 받은것: ExecuteRequest | null = null;
    await 띄운다((body) => {
      받은것 = body;
      return 러너답(body);
    });

    await callRunner(7, 항목);
    expect(받은것).toMatchObject({ cases: [{ tcId: 'DEMO-001' }], apiDoc: 판 });
  });

  it('판이 없으면 러너에 보내지 않고 사유를 단 미실행으로 닫는다', async () => {
    vi.mocked(케이스판).mockResolvedValueOnce({ 사유: 'API 문서 버전 9 이(가) 없습니다' });
    let 불렸나 = false;
    await 띄운다(() => {
      불렸나 = true;
      return {};
    });

    const res = await callRunner(7, 항목);
    expect(불렸나).toBe(false);
    expect(res).toMatchObject({ historyId: 42, status: 'NA', steps: [], error: { message: 'API 문서 버전 9 이(가) 없습니다' } });
  });

  it('200이면 러너가 낸 그 케이스의 결과를 케이스 줄 하나로 푼다 — 기기 정보 · FPS 는 그 줄 것이다', async () => {
    const 것 = { status: 'FAIL' as const, durationMs: 1234, steps: [{ seq: 1, title: '연다', status: 'FAIL' as const, durationMs: 9, assertions: [] }], error: { message: '값이 다르다' } };
    const 한벌 = { device: { model: 'SM-X', osVersion: '14', appVersion: null }, fps: [{ seq: 1, fps: 60 }] };
    await 띄운다((body) => ({ ...러너답(body, 것), durationMs: 5000, ...한벌 }));

    expect(await callRunner(7, 항목)).toEqual({ historyId: 42, ...것, ...한벌 });
  });

  it('러너 답에 그 케이스의 결과가 없으면 미실행이다', async () => {
    await 띄운다((body) => ({ historyId: body.historyId, durationMs: 7, results: [] }));

    expect(await callRunner(7, 항목)).toMatchObject({ historyId: 42, status: 'NA', steps: [], error: { message: '러너 답에 이 케이스의 결과가 없습니다' } });
  });

  it('타임아웃도 러너가 200으로 알려준다. 그대로 싣는다', async () => {
    await 띄운다((body) => ({ ...러너답(body, { status: 'NA', durationMs: 5010, error: { message: 'TIMEOUT' } }), error: { message: 'TIMEOUT' } }));

    const res = await callRunner(7, 항목);
    expect(res.status).toBe('NA');
    expect(res.error?.message).toBe('TIMEOUT');
  });

  it('러너가 고장나면 그 항목만 NA로 접고 사유를 남긴다', async () => {
    await 띄운다(() => ({ code: 500, body: { error: 'RUNNER_ERROR', detail: '자식 프로세스를 못 띄웠다' } }));

    const res = await callRunner(7, 항목);
    expect(res.status).toBe('NA');
    expect(res.historyId).toBe(42);
    expect(res.steps).toEqual([]);
    expect(res.error?.message).toContain('RUNNER_ERROR');
    expect(res.error?.message).toContain('자식 프로세스를 못 띄웠다');
  });

  it('케이스 파일이 없다는 404도 NA와 사유로 남는다', async () => {
    await 띄운다(() => ({ code: 404, body: { error: 'CASE_NOT_FOUND', detail: 'demo/DEMO-001.spec.ts' } }));

    const res = await callRunner(7, 항목);
    expect(res.status).toBe('NA');
    expect(res.error?.message).toContain('demo/DEMO-001.spec.ts');
  });

  it('러너가 도중에 끊기면 그때까지 흐른 시간을 걸린 시간으로 남긴다', async () => {
    const app = Fastify();
    app.post('/execute', async (req) => { await new Promise((done) => setTimeout(done, 120)); req.raw.socket.destroy(); });
    await 붙인다(app);

    const res = await callRunner(7, 항목);
    expect(res.error?.message).toBe('러너에 닿지 못했습니다');
    expect(res.durationMs).toBeGreaterThanOrEqual(100);
  });

  it('케이스 결과 목록이 없는 답이 와도 던지지 않고 미실행으로 닫는다 — 실행이 RUNNING 에 남지 않게', async () => {
    await 띄운다(() => ({ ok: true }));

    expect(await callRunner(7, 항목)).toMatchObject({ historyId: 42, status: 'NA', error: { message: '러너 답에 이 케이스의 결과가 없습니다' } });
  });

  it('러너에 아예 못 붙어도 던지지 않는다. 나머지 항목이 계속 돌아야 한다', async () => {
    process.env.RUNNER_URL = 'http://127.0.0.1:9';

    const res = await callRunner(7, 항목);
    expect(res.status).toBe('NA');
    expect(res.historyId).toBe(42);
    // 목록에 그대로 쓰이는 문장이다. 원문 오류는 상세의 접힌 자리로 간다 (SPEC §8.3)
    expect(res.error?.message).toBe('러너에 닿지 못했습니다');
    expect(res.error?.stack).toBeTruthy();
  });
});

describe('callScenarioRunner', () => {
  const 요청: ScenarioExecuteRequest = {
    runId: 9,
    platform: 'desktop',
    baseUrl: 'https://qa.example.com',
    parts: [{ kind: 'wait', ms: 10 }],
    timeoutMs: 60000,
  };

  async function 시나리오띄운다(code: number, body: unknown, 받은것?: { 본문: unknown }): Promise<void> {
    const app = Fastify();
    app.post('/execute-scenario', async (req, reply) => {
      if (받은것 !== undefined) 받은것.본문 = req.body;
      return reply.code(code).send(body);
    });
    await 붙인다(app);
  }

  it('/execute-scenario 에 요청을 그대로 싣고 러너 응답을 돌려준다', async () => {
    const 받은것 = { 본문: null as unknown };
    const 응답 = { status: 'PASS', durationMs: 12, parts: [{ seq: 1, status: 'PASS', durationMs: 10, steps: [], mocks: [] }] };
    await 시나리오띄운다(200, 응답, 받은것);

    expect(await callScenarioRunner(요청)).toEqual(응답);
    expect(받은것.본문).toEqual(요청);
  });

  it('러너가 거절하면 부품을 비운 NA 와 케이스와 같은 문장으로 돌려준다', async () => {
    await 시나리오띄운다(400, { error: 'INVALID_REQUEST', detail: 'parts 가 비었다' });

    const res = await callScenarioRunner(요청);
    expect(res.status).toBe('NA');
    expect(res.parts).toEqual([]);
    expect(res.error?.message).toBe('러너가 거절했다: INVALID_REQUEST — parts 가 비었다');
  });

  it('러너에 닿지 못해도 던지지 않는다. 원문은 stack 으로 간다', async () => {
    process.env.RUNNER_URL = 'http://127.0.0.1:9';

    const res = await callScenarioRunner(요청);
    expect(res.status).toBe('NA');
    expect(res.parts).toEqual([]);
    expect(res.error?.message).toBe('러너에 닿지 못했습니다');
    expect(res.error?.stack).toBeTruthy();
  });
});

describe('러너에보낸다', () => {
  async function 늦게띄운다(지연ms: number): Promise<void> {
    const app = Fastify();
    app.post('/execute', async () => {
      await new Promise((r) => setTimeout(r, 지연ms));
      return { 늦었다: true };
    });
    await 붙인다(app);
  }

  it('경로와 본문을 그대로 보내고 상태와 JSON 을 돌려준다', async () => {
    const 받은것 = { 본문: null as unknown };
    const app = Fastify();
    app.post('/execute-scenario', async (req, reply) => {
      받은것.본문 = req.body;
      return reply.code(201).send({ 됐다: 1 });
    });
    await 붙인다(app);

    expect(await 러너에보낸다('/execute-scenario', { 가: [1, '나'] }, 5000)).toEqual({ status: 201, json: { 됐다: 1 } });
    expect(받은것.본문).toEqual({ 가: [1, '나'] });
  });

  it('제한 시간보다 늦게 오는 응답은 던진다 — 호출자가 「러너에 닿지 못했습니다」로 접는다', async () => {
    await 늦게띄운다(500);

    await expect(러너에보낸다('/execute', {}, 100)).rejects.toThrow();
  });

  it('응답 머리가 늦게 와도 제한 안이면 받는다', async () => {
    await 늦게띄운다(1000);

    expect(await 러너에보낸다('/execute', {}, 5000)).toEqual({ status: 200, json: { 늦었다: true } });
  });

  it('닫힌 포트면 던진다', async () => {
    process.env.RUNNER_URL = 'http://127.0.0.1:9';

    await expect(러너에보낸다('/execute', {}, 5000)).rejects.toThrow();
  });
});

describe('진행', () => {
  it('러너가 돌고 있다고 답한 절차를 그대로 돌려준다', async () => {
    await 진행띄운다(200, { items: [{ historyId: 42, seq: 2, title: '로그인한다', elapsedMs: 1200 }] });

    expect(await 진행()).toEqual([{ historyId: 42, seq: 2, title: '로그인한다', elapsedMs: 1200 }]);
  });

  it('러너가 200 이 아니면 빈 목록이다. 던지지 않는다', async () => {
    await 진행띄운다(503, { error: 'BUSY' });

    expect(await 진행()).toEqual([]);
  });

  it('러너에 아예 못 붙어도 빈 목록이다. 한 번 실패가 러너가 죽었다는 뜻은 아니다', async () => {
    process.env.RUNNER_URL = 'http://127.0.0.1:9';

    expect(await 진행()).toEqual([]);
  });

  it('시험 실행의 진행은 1.5초 늦게 오는 러너 답도 받는다 — CPU 둘인 서버에서 WebKit 이 돌면 1초를 넘긴다 (점검표 B1)', async () => {
    const app = Fastify();
    app.get('/progress', async () => {
      await new Promise((ok) => setTimeout(ok, 1_500));
      return { items: [{ historyId: 42, seq: 1, title: '늦은 답', elapsedMs: 1 }] };
    });
    await 붙인다(app);

    expect(await 시험진행()).toEqual([{ historyId: 42, seq: 1, title: '늦은 답', elapsedMs: 1 }]);
  });

  it('시험 실행의 진행은 3초 넘게 늦는 러너를 기다리지 않고 빈 목록으로 낸다 · 기다리는 동안 온 물음은 같은 답을 함께 쓴다', async () => {
    let 물음 = 0;
    const app = Fastify();
    app.get('/progress', async () => {
      물음 += 1;
      await new Promise((ok) => setTimeout(ok, 4_500));
      return { items: [] };
    });
    await 붙인다(app);
    // 앞 검사가 받은 답을 1초 동안 함께 쓴다 — 그 창이 지나야 새로 묻는다
    await new Promise((ok) => setTimeout(ok, 1_100));
    const 시작 = Date.now();

    const 첫 = 시험진행();
    await new Promise((ok) => setTimeout(ok, 1_200));
    expect(await Promise.all([첫, 시험진행()])).toEqual([[], []]);
    expect(Date.now() - 시작).toBeLessThan(4_000);
    expect(물음).toBe(1);
  });
});
