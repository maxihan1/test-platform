// 탐색 처리(authoring-xt-run)를 진짜 서버 라우트와 맞물려 실행한다. 에이전트 토큰으로 가져가기부터 finish 까지 실제 HTTP 이고, 끝난 뒤 화면이 읽는 내용이 세션이 적은 것과 같은지 본다 (도메인/탐색적테스트 §7 "작성 에이전트")
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 탐색차리기, type 탐색차림 } from '../apps/admin/src/explore/dbFixture.js';
import { 부른다 } from './authoring-io.js';
import type { 집은것 } from './authoring-rules.js';
import { type 각본, type 가짜팜, AI자리, 의심값, 저장소만들기, 팜열기 } from './authoring-xt.fixture.js';
import { 탐색일인가, 탐색한건처리 } from './authoring-xt-run.js';
import { 기본한도 } from './authoring-xt-session.js';

vi.mock('../apps/admin/src/execution/farmToken.js', async (원래) => ({ ...(await 원래<object>()), 서버팜토큰: vi.fn(async () => 'pat_xve-farm') }));

const 연결 = process.env.DATABASE_URL;
const 접두사 = 'XVE';

describe.skipIf(연결 === undefined)('탐색 처리와 서버 통로', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  let 팜: 가짜팜;
  let 곳: ReturnType<typeof 저장소만들기>;
  let 주소 = '';
  let 토큰 = '';
  let 산출물 = '';
  const 일: string[] = [];

  beforeAll(async () => {
    것 = await 탐색차리기(접두사);
    산출물 = await mkdtemp(join(tmpdir(), 'xve-'));
    팜 = await 팜열기((글) => 일.push(글));
    곳 = 저장소만들기(접두사, 'xve');
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 산출물);
    vi.stubEnv('DEVICE_FARM_URL', 팜.주소);
    vi.stubEnv('SESSION_SECRET', 'xve-session-secret');
    await 것.pool.query(`INSERT INTO service_env (service_id, env, base_url, is_prod) VALUES ($1, 'qa', 'https://xve.example', false)`, [것.앱.내것]);
    주소 = await 것.app.listen({ port: 0, host: '127.0.0.1' });
    vi.stubEnv('PLATFORM_PUBLIC_URL', 주소);
    토큰 = await 것.토큰();
    for (const k of ['log', 'error'] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  });
  const 빌드삭제 = () => 것.pool.query('DELETE FROM app_build WHERE service_id = $1', [것.앱.내것]);
  beforeEach(async () => {
    일.length = 0;
    await 것.비우기();
    await 빌드삭제();
    await 것.하나(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by) VALUES ($1, 'qa', '2.1.3', '/tmp/xve.zip', 'xve') RETURNING id`, [것.앱.내것]);
  });
  afterAll(async () => {
    await 것.비우기();
    await 빌드삭제();
    await 것.pool.query('DELETE FROM service_env WHERE service_id = $1', [것.앱.내것]);
    await 것.정리();
    await 팜.닫기();
    곳.삭제();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await rm(산출물, { recursive: true, force: true });
  });

  const 가져가기 = async (): Promise<집은것> => {
    const 답 = await 부른다(주소, 토큰, `/authoring/requests/claim?service=${접두사}&funQa=only`, { method: 'POST' });
    expect(답.status).toBe(200);
    return 답.몸 as 집은것;
  };
  const 실행 = (일감: 집은것, 각: 각본) =>
    탐색한건처리(주소, 토큰, 접두사, 일감, 곳.판, 0, 곳.설정, { 띄우기: AI자리(팜, 각), 한도: { ...기본한도, 신호_ms: 20 }, 쉬기: () => new Promise((됐다) => setTimeout(됐다, 1)), 나가기: () => undefined });
  const 잠깐 = () => new Promise((됐다) => setTimeout(됐다, 100));

  it('가져가기부터 finish 까지 실행하면, 화면이 읽는 내용이 세션이 적은 것과 같다', async () => {
    const id = await 것.시작([await 것.목표넣기('물약 상점'), await 것.목표넣기('나가기 창', { angle: 'UI' })]);
    const 일감 = await 가져가기();
    expect(탐색일인가(일감)).toBe(true);
    let 번 = 0;
    let 실행중: Awaited<ReturnType<typeof 것.상세>> | undefined;
    await 실행(일감, {
      탐색: async (ai) => {
        ai.할당();
        if ((번 += 1) === 2) return void (await ai.적기('시도', { text: '창을 열었다', count: 4, learned: '없음' }));
        await ai.적기('시도', { text: '물약을 샀다', count: 3, learned: '골드가 그대로다' });
        await ai.적기('의심', 의심값('골드', { values: [{ at: '12:03', text: '골드 30 → 30' }] }));
        await 잠깐();
        실행중 = await 것.상세(id);
      },
      마무리: async (ai) => {
        if (번 !== 1) return;
        await ai.적기('못해본것', { text: '둘이 사기', why: '혼자다' });
        await ai.적기('질문', { text: '물약 값이 0 인 것이 의도인가요?' });
      },
      확인: async (ai) => {
        ai.할당();
        for (const text of ['골드 30, 물약 1', '골드 20, 물약 1']) await ai.적기('확인', { seq: 1, text });
      },
      비교: async (ai) => {
        for (const [n, same] of [[1, true], [2, false]] as const) await ai.적기('비교', { seq: 1, n, same });
      },
    });

    // 실행 중에도 화면이 기록과 할당한 PC 를 본다
    expect(실행중).toMatchObject({ status: 'RUNNING', screen: true, goals: [{ status: 'EXPLORING', device: 'pc-pc1', tried: [{ count: 3 }] }, { status: 'WAITING' }], findings: [{ repro: { state: 'WAITING' } }] });
    const { values, ...의심 } = 의심값('골드', { values: [{ at: '12:03', text: '골드 30 → 30' }] }) as Record<string, unknown>;
    const 답 = await 것.상세(id);
    expect(답).toMatchObject({
      status: 'DONE', stopReason: null, error: null, buildNo: '2.1.3', tokens: expect.any(Number), screen: false,
      goals: [
        { seq: 1, status: 'DONE', endReason: 'AI', device: 'pc-pc1', tried: [{ text: '물약을 샀다 (알게 된 것: 골드가 그대로다)', count: 3 }], notTried: [{ text: '둘이 사기', why: '혼자다' }], questions: ['물약 값이 0 인 것이 의도인가요?'] },
        { seq: 2, status: 'DONE', endReason: 'AI', tried: [{ text: '창을 열었다', count: 4 }], notTried: [], questions: [] },
      ],
      findings: [{
        goalSeq: 1, ...의심, values, errors: null, image: true, video: { part: 1, at: expect.any(Number) }, verdict: null,
        repro: { state: 'REPRODUCED', seen: [{ text: '골드 30, 물약 1', same: true }, { text: '골드 20, 물약 1', same: false }], why: null, image: true, video: { part: 1, at: expect.any(Number) } },
      }],
    });
    expect(답.tokens).toBeGreaterThan(0);
    expect(답.findings).toHaveLength(1);
    expect(일).toEqual(['반납 ticket-talk-1', '반납 ticket-talk-2', '반납 ticket-talk-3']);
    // 다 해 본 목표는 목록에서 빠진다
    expect((await 것.부르기('reader', 'GET', `/explore?service=${접두사}`)).json<{ goals: unknown[] }>().goals).toEqual([]);
  });

  it('사람이 중단하면 다음 신호에서 그치고, 하던 기록이 남고 목표는 목록에 남는다', async () => {
    const id = await 것.시작([await 것.목표넣기('첫째'), await 것.목표넣기('둘째')]);
    const 일감 = await 가져가기();
    await 실행(일감, {
      탐색: async (ai) => {
        ai.할당();
        await ai.적기('의심', 의심값('골드'));
        await 잠깐();
        expect(await 것.답('writer', 'POST', `/explore/runs/${String(id)}/stop`)).toEqual([200, undefined]);
        await ai.끊길때까지();
      },
    });
    expect(await 것.상세(id)).toMatchObject({
      status: 'STOPPED', stopReason: 'USER', goals: [{ status: 'DONE', endReason: 'STOPPED' }, { status: 'SKIPPED', endReason: 'STOPPED' }],
      findings: [{ repro: { state: 'NOT_CHECKED', why: '탐색이 중단되어 확인하지 못했습니다' } }],
    });
    expect(팜.쥔PC).toBeNull();
    expect((await 것.부르기('reader', 'GET', `/explore?service=${접두사}`)).json<{ goals: unknown[] }>().goals).toHaveLength(2);
  });

  it('빌드가 없으면 세션을 띄우지 않고 이유와 함께 FAILED 로 닫는다', async () => {
    await 빌드삭제();
    const id = await 것.시작([await 것.목표넣기('첫째')]);
    await 실행(await 가져가기(), { 탐색: async () => { throw new Error('띄우면 안 된다'); } });
    expect(await 것.상세(id)).toMatchObject({ status: 'FAILED', error: expect.stringContaining('실행한 목표가 모두 오류로 종료되었습니다'), goals: [{ status: 'SKIPPED', endReason: 'ERROR' }] });
  });
});
