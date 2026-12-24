// 탐색 처리(authoring-xt-run)를 진짜 서버 라우트와 맞물려 실행한다. 에이전트 토큰으로 가져가기부터 finish 까지 실제 HTTP 이고, 끝난 뒤 화면이 읽는 내용이 세션이 적은 것과 같은지 본다 (도메인/탐색적테스트 §7 "작성 에이전트")
import { mkdirSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 탐색재료 } from '../apps/admin/src/explore/material.js';
import { 탐색차리기, type 탐색차림 } from '../apps/admin/src/explore/dbFixture.js';
import { 가짜맵 } from '../packages/kit/src/gameplay/mapWalkFake.js';
import { 훑기파일 } from './authoring-game-nav-file.js';
import { 실행 as 조작실행 } from './authoring-game-play.js';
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
  const 빌드넣기 = (이름: string) => 것.하나(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by) VALUES ($1, 'qa', $2, '/tmp/xve.zip', 'xve') RETURNING id`, [것.앱.내것, 이름]);
  const 빌드삭제 = () => 것.pool.query('DELETE FROM app_build WHERE service_id = $1', [것.앱.내것]);
  beforeEach(async () => {
    일.length = 0;
    await 것.비우기();
    await 빌드삭제();
    await 빌드넣기('2.1.3');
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

  it('맵 점검. 걷다 만 칸이 결과 화면 · 다음 후보의 재료 · 다음 탐색으로 이어지고, 빌드가 다르면 처음부터 걷는다', { timeout: 120_000 }, async () => {
    const 곳 = 'stage:Winter';
    await 것.pool.query(`INSERT INTO game_element (service_id, kind, key, name, learned) VALUES ($1, 'STAGE', $2, '소심한 눈사람', $3)`, [것.앱.내것, 곳, JSON.stringify({ text: '첫 맵', belief: 'CONFIRMED', data: { 맵: { 걷기: { 값: [[0, 0]] } } } })]);
    const 줄들 = ['#'.repeat(12), ...Array.from({ length: 4 }, () => `#${'.'.repeat(10)}#`), '#'.repeat(12)];
    const 전체 = 40;
    /** 맵 목표 하나로 탐색을 끝까지 실행한다. AI 자리에서는 진짜 걷기 명령을 부른다. 돌려주는 것은 이번에 밟은 칸과 결과 화면의 응답이다 */
    const 점검 = async (훑기: boolean, 초: string) => {
      const g = 가짜맵(줄들, { 속도: 12, 왕복_ms: 1, 원점: [-1, 3] });
      const id = await 것.시작([await 것.목표넣기('소심한 눈사람 맵 점검', { angle: 'MAP', mapKey: 곳 })]);
      let 글 = '';
      const 찍기 = vi.mocked(console.log);
      await 실행(await 가져가기(), {
        탐색: async (ai) => {
          ai.할당();
          writeFileSync(join(ai.o.트리, 'tests', 'xve', 'helpers', 'walk.helper.ts'), 'export const 손 = () => globalThis.맵손;\n');
          (globalThis as { 맵손?: unknown }).맵손 = g.손;
          if (훑기) {
            const { 최소i, 최소j, 너비, 칸 } = g.상태();
            const 칸들 = (v: number) => [...칸].flatMap((x, k) => (x === v ? [[최소i + (k % 너비), 최소j + Math.floor(k / 너비)]] : []));
            mkdirSync(join(ai.o.자료, 'game-nav'));
            writeFileSync(훑기파일(ai.o.자료, 곳), JSON.stringify({ 곳, 칸크기: 1, 열림: 칸들(3), 막힘: 칸들(2), 끊김: false, 못심음: [], 캐릭터: '/P', 때: '' }));
          }
          찍기.mockClear();
          const 게임 = (async (c: { cmd: string }) => (c.cmd === 'ping' ? { ok: true, app: 'g', version: '1' } : c.cmd === 'timescale-get' ? { ok: true, timeScale: 1 } : c.cmd === 'screenshot' ? { ok: true, jpg: '' } : { ok: true, last: 0, logs: [], errors: [], events: [] })) as never;
          expect(await 조작실행(['xve', 'walk', '손', '--map', 곳, '--max', 초], ai.o.트리, ai.o.환경 as NodeJS.ProcessEnv, 게임)).toBe(0);
          글 = 찍기.mock.calls.map((x) => String(x[0])).join('\n');
        },
      });
      const 재료 = (await 탐색재료(0, 것.앱.내것, 'EXPLORE_GOALS', {})) as { input: { maps: { unwalked: number }[] } };
      return { 글, 밟은: g.것.밟은.size, 목표: (await 것.상세(id)).goals[0]!, 남은: 재료.input.maps[0]!.unwalked };
    };
    const 셈 = (cells: string, c: string) => cells.split(c).length - 1;
    try {
      const 처음 = await 점검(true, '3');
      expect(처음.글).toContain('같은 명령을 바로 다시 부른다');
      const 칸 = 처음.목표.map!.cells;
      expect(처음.목표).toMatchObject({ status: 'DONE', endReason: 'AI', map: { origin: [-1, 3], size: [12, 6], cell: 1 } });
      expect([셈(칸, '1') + 셈(칸, '3'), 셈(칸, '1') > 5, 셈(칸, '3') > 5]).toEqual([전체, true, true]);
      expect(처음.남은).toBe(셈(칸, '3'));
      expect(처음.목표.notTried).toEqual([{ text: `걷지 못한 칸 ${String(처음.남은)}칸`, why: '탐색이 종료될 때까지 걷지 못했습니다' }]);

      // 같은 빌드. 훑지 않고 남은 칸만 걷는다
      const 이어 = await 점검(false, '60');
      expect(이어.글).toContain('맵을 다 걸었다. 이상한 자리가 없다');
      expect(이어.글).toContain(`(이번에 ${String(처음.남은)})`);
      expect([셈(이어.목표.map!.cells, '1'), 이어.남은]).toEqual([전체, 0]);

      // 다 걸은 맵은 다음에 처음부터 걷는다
      expect((await 점검(true, '3')).남은).toBeGreaterThan(5);

      // 걷지 못한 칸이 남았어도 빌드가 다르면 처음부터다
      await 빌드넣기('2.1.4');
      const 다른빌드 = await 점검(true, '3');
      expect(다른빌드.글).toMatch(/걸은 칸 (\d+)\(이번에 \1\)/);
      expect(다른빌드.목표.tried[0]!.text).not.toContain('이전 점검');
    } finally {
      await 것.pool.query('DELETE FROM game_element WHERE service_id = $1', [것.앱.내것]);
    }
  });
});
