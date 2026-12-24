// 탐색 시작 · 읽기 · 중단과 정리 · 실시간 화면 · 그림과 영상을 실제 DB 와 문으로 본다 (도메인/탐색적테스트 §3.18 "중단과 정리" · §7)

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 화면소켓을연다, type 화면소켓 } from '../execution/pcScreen.js';
import { 기록, 의심, 탐색차리기, type 탐색차림 } from './dbFixture.js';
import { 화면살핌 } from './runRoutes.js';

vi.mock('../execution/farmToken.js', async (원래) => ({ ...(await 원래<object>()), 서버팜토큰: vi.fn(async () => 'pat_검사') }));

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('탐색 실행 통로', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  let 폴더 = '';
  const 끝 = (id: number, body: object) => 것.답('agent', 'POST', `/authoring/requests/${String(id)}/finish?service=XVR`, body);
  const 중단 = async (id: number) => {
    const r = await 것.부르기('writer', 'POST', `/explore/runs/${String(id)}/stop`);
    return [r.statusCode, r.json()] as const;
  };
  /** 목표 `수` 개로 시작해 에이전트가 가져간 탐색 */
  const 실행중 = async (수 = 1) => {
    const 목표들 = [];
    for (let i = 1; i <= 수; i += 1) 목표들.push(await 것.목표넣기(`목표 ${String(i)}`));
    const id = await 것.시작(목표들);
    expect(await 것.집기()).toMatchObject({ id });
    return { id, 목표들 };
  };
  const 남은목표 = async () => (await 것.부르기('reader', 'GET', '/explore?service=XVR')).json<{ goals: { id: number }[] }>().goals.map((g) => g.id);
  const 할당표시 = async (id: number) => (await 것.pool.query<{ h: boolean }>('SELECT device_held AS h FROM explore_run_goal WHERE request_id = $1 ORDER BY seq', [id])).rows.map((x) => x.h);
  const 전체 = async (id: number) => JSON.stringify((await 것.pool.query('SELECT to_jsonb(x) AS x, (SELECT jsonb_agg(f ORDER BY f.id) FROM explore_finding f WHERE f.run_goal_id = x.id) AS f FROM explore_run_goal x WHERE request_id = $1 ORDER BY seq', [id])).rows);

  beforeAll(async () => {
    것 = await 탐색차리기('XVR');
    폴더 = await mkdtemp(join(tmpdir(), 'xvr-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
  });
  beforeEach(() => 것.비우기());
  afterEach(() => {
    vi.restoreAllMocks();
    화면살핌.간격ms = 10_000;
  });
  afterAll(async () => {
    await 것.비우기();
    await 것.정리();
    vi.unstubAllEnvs();
    await rm(폴더, { recursive: true, force: true });
  });

  describe('시작', () => {
    it('받은 순서대로 목표를 옮겨 적고 대기 줄에 넣는다', async () => {
      const 가 = await 것.목표넣기('가');
      const 나 = await 것.목표넣기('나 맵 점검', { angle: 'MAP', mapKey: 'stage:Winter' });
      const id = await 것.시작([나, 가]);
      const 답 = await 것.상세(id);
      expect(답).toEqual({
        id, status: 'PENDING', stopReason: null, error: null, createdAt: expect.any(String), startedAt: null, finishedAt: null, buildNo: null, by: 'writer 이름', tokens: null,
        btsLinked: false, stalled: false, screen: false, log: [], findings: [],
        goals: [
          { seq: 1, angle: 'MAP', title: '나 맵 점검', how: '방법', watch: '볼 것', status: 'WAITING', endReason: null, device: null, startedAt: null, finishedAt: null, tried: [], notTried: [], questions: [], map: null },
          expect.objectContaining({ seq: 2, angle: 'RULE', title: '가' }),
        ],
      });
      expect((await 것.부르기('reader', 'GET', '/explore?service=XVR')).json()).toMatchObject({ runs: [{ id, status: 'PENDING', goals: 2 }] });
    });

    it('틀린 요청 · 확정하지 않은 목표 · 다른 애플리케이션의 목표 · 후보를 만드는 중 · 이미 열린 탐색을 거절한다', async () => {
      const 가 = await 것.목표넣기('가');
      const 시작 = (goals: unknown, service = 'XVR') => 것.답('writer', 'POST', `/explore/runs?service=${service}`, { goals });
      for (const goals of [[], '가', [가, 가], [1.5], [0], Array.from({ length: 11 }, (_, i) => i + 1)]) expect(await 시작(goals), JSON.stringify(goals)).toEqual([400, 'INVALID_REQUEST']);
      expect(await 것.답('writer', 'POST', '/explore/runs', { goals: [가] })).toEqual([400, 'INVALID_REQUEST']);
      expect(await 시작([가, 999_999_999])).toEqual([404, 'NOT_FOUND']);
      expect(await 시작([가, await 것.목표넣기('옆', { 서비스: 것.앱.옆것 })])).toEqual([404, 'NOT_FOUND']);
      const 검토중 = await 것.하나(`INSERT INTO explore_goal (service_id, source, angle, text, title, state, created_by) VALUES ($1, 'PERSON', 'MINE', '글', '글', 'REVIEWING', '검사') RETURNING id`, [것.앱.내것]);
      expect((await 것.부르기('writer', 'POST', '/explore/runs?service=XVR', { goals: [가, 검토중] })).json()).toEqual({ error: 'GOAL_NOT_READY', detail: [검토중] });
      const 일 = await 것.하나(`INSERT INTO perf_ai_job (service_id, kind, input, status, claimed_at) VALUES ($1, 'EXPLORE_GOALS', '{}', 'RUNNING', now()) RETURNING id`, [것.앱.내것]);
      expect(await 시작([가])).toEqual([409, 'SUGGESTING']);
      await 것.pool.query('DELETE FROM perf_ai_job WHERE id = $1', [일]);
      // 작성이 실행 중이어도 받는다. 순서는 가져갈 때 기다린다
      await 것.작성넣기({ status: 'RUNNING' });
      expect((await 시작([가]))[0]).toBe(201);
      expect(await 시작([가])).toEqual([409, 'EXPLORE_RUNNING']);
    });

    it('두 사람이 같은 때에 눌러도 하나만 된다', async () => {
      const 가 = await 것.목표넣기('가');
      const 답들 = await Promise.all([1, 2, 3].map(() => 것.답('writer', 'POST', '/explore/runs?service=XVR', { goals: [가] })));
      expect(답들.map((x) => x[0]).sort()).toEqual([201, 409, 409]);
    });
  });

  it('시작과 중단은 실행 write, 보기는 실행 read 이고, 다른 애플리케이션 번호와 탐색이 아닌 번호는 열리지 않는다', async () => {
    const { id } = await 실행중();
    await 것.보내기(id, 1, 기록({ findings: [의심(1)] }));
    const 의심번호 = (await 것.상세(id)).findings[0]!.id;
    const 읽기 = [`/explore/runs/${String(id)}`, `/explore/runs/${String(id)}/pc-screen`, `/explore/findings/${String(의심번호)}/image?which=explore`, `/explore/findings/${String(의심번호)}/video?which=explore&part=1`];
    for (const 길 of 읽기) {
      expect(await 것.답('outsider', 'GET', 길), 길).toEqual([403, 'SERVICE_FORBIDDEN']);
      expect(await 것.답('agent', 'GET', 길), 길).toEqual([403, 'FORBIDDEN']);
    }
    expect(await 것.답('reader', 'POST', `/explore/runs/${String(id)}/stop`)).toEqual([403, 'FORBIDDEN']);
    expect(await 것.답('outsider', 'POST', `/explore/runs/${String(id)}/stop`)).toEqual([403, 'SERVICE_FORBIDDEN']);
    expect(await 것.답('reader', 'POST', '/explore/runs?service=XVR', { goals: [1] })).toEqual([403, 'FORBIDDEN']);
    const 작성 = await 것.작성넣기();
    for (const 번호 of [작성, 999_999_999]) {
      expect(await 것.답('writer', 'GET', `/explore/runs/${String(번호)}`)).toEqual([404, 'NOT_FOUND']);
      expect(await 것.답('writer', 'POST', `/explore/runs/${String(번호)}/stop`)).toEqual([404, 'NOT_FOUND']);
      expect(await 것.답('writer', 'GET', `/explore/runs/${String(번호)}/pc-screen`)).toEqual([404, 'NOT_FOUND']);
    }
    expect(await 것.답('writer', 'GET', '/explore/findings/999999999/image?which=explore')).toEqual([404, 'NOT_FOUND']);
    expect((await 것.상세(id)).status).toBe('RUNNING');
  });

  it('읽기는 결함 의심 · 영상 위치 · 판정 · 이슈 · 토큰을 §7 형태로 주고 녹화 번호는 내보내지 않는다', async () => {
    const { id } = await 실행중();
    await 것.부르기('agent', 'PATCH', `/authoring/requests/${String(id)}/stage`, { stage: '탐색', log: [{ at: '2026-12-24T01:00:00Z', kind: 'SAID', text: '던져 봅니다' }] });
    const 재현 = { state: 'REPRODUCED', seen: [{ text: '줄지 않았다', same: true }, { text: '줄었다', same: false }], why: null, video: { session: 'rec-repro', at: 12 } };
    const 본문 = 기록({
      status: 'CHECKING', endReason: 'AI', device: 'pc-pc1', held: true, tried: [{ text: '던졌다', count: 3 }], notTried: [{ text: '보스', why: '시간' }], questions: ['맞나요?'],
      findings: [
        의심(1, { video: { session: 'rec-secret', at: 372.5 }, values: [{ at: '0:01', text: '고기 5' }], errors: 'NullReference', pos: [1.5, -2], repro: 재현 }),
        의심(2, { repro: { ...재현, state: 'NOT_CHECKED', seen: [], why: '빈 PC 가 없었다', video: null } }),
        의심(3, { repro: 재현 }), 의심(4, { repro: 재현 }),
      ],
    });
    expect((await 것.보내기(id, 1, 본문))[0]).toBe(204);
    await mkdir(join(폴더, 'authoring', String(id)), { recursive: true });
    await writeFile(join(폴더, 'authoring', String(id), 'explore-1-1.png'), 'png-1');
    await 것.pool.query(`UPDATE authoring_request SET screenshot_dir = $2, tokens_input = 1, tokens_output = 20, tokens_cache_read = 300, tokens_cache_write = 4000, build_no = '2.1.3', build_env = 'qa' WHERE id = $1`, [id, `authoring/${String(id)}`]);
    const 번호들 = (await 것.상세(id)).findings.map((f) => f.id);
    await 것.pool.query(`INSERT INTO bts_link (project_id, base_url, bts_project, webhook_secret, status_map, resolution_map, updated_by) VALUES ($1, 'https://bunker.test/', 'CGQ', 'x', '{}', '{}', '검사')`, [것.프로젝트]);
    try {
      await 것.pool.query(`UPDATE explore_finding SET verdict = 'CONFIRMED', judged_by = $2, judged_at = now(), issue_key = 'CGQ-9' WHERE id = $1`, [번호들[0], 것.계정이름('writer')]);
      await 것.pool.query(`UPDATE explore_finding SET verdict = 'CONFIRMED', judged_by = $2, judged_at = now() WHERE id = ANY($1)`, [번호들.slice(2), 것.계정이름('writer')]);
      const 줄 = (의심번호: number, state: string, 이유: string | null) =>
        것.pool.query(`INSERT INTO bts_outbox (project_id, kind, payload, service_id, state, last_error) VALUES ($1, 'EXPLORE_CREATE', $2, $3, $4, $5)`, [것.프로젝트, { exploreFindingId: 의심번호 }, 것.앱.내것, state, 이유]);
      await 줄(번호들[2]!, 'GAVE_UP', '옛 이유');
      await 줄(번호들[2]!, 'PENDING', null);
      await 줄(번호들[3]!, 'GAVE_UP', '권한 없음');
      const r = await 것.부르기('reader', 'GET', `/explore/runs/${String(id)}`);
      expect(r.body).not.toMatch(/rec-secret|rec-repro|session/);
      const 답 = r.json<Awaited<ReturnType<탐색차림['상세']>>>();
      expect(답).toMatchObject({ status: 'RUNNING', buildNo: '2.1.3', tokens: 4321, btsLinked: true, stalled: false, screen: true, log: [{ kind: 'SAID', text: '던져 봅니다' }] });
      expect(답.goals[0]).toMatchObject({ status: 'CHECKING', endReason: 'AI', device: 'pc-pc1', finishedAt: null, tried: [{ text: '던졌다', count: 3 }], notTried: [{ text: '보스', why: '시간' }], questions: ['맞나요?'], map: null });
      expect(답.findings[0]).toEqual({
        id: 번호들[0], goalSeq: 1, title: '의심 1', steps: ['맵에 들어간다', '던진다'], look: '고기 수', expected: '하나 준다', actual: '줄지 않는다', basis: 'INCONSISTENT', basisText: '상점과 다르다',
        tries: 2, hits: 2, values: [{ at: '0:01', text: '고기 5' }], errors: 'NullReference', pos: [1.5, -2], image: true, video: { part: 3, at: 12.5 },
        repro: { state: 'REPRODUCED', seen: 재현.seen, why: null, image: false, video: { part: 1, at: 12 } },
        verdict: 'CONFIRMED', judgedBy: 'writer 이름', judgedAt: expect.any(String), issue: { key: 'CGQ-9', url: 'https://bunker.test/issues/CGQ-9' },
      });
      expect(답.findings.slice(1).map((f) => [f.repro.why, f.video, f.verdict, f.issue])).toEqual([
        ['빈 PC 가 없었다', null, null, null], [null, null, 'CONFIRMED', { state: 'PENDING' }], [null, null, 'CONFIRMED', { state: 'GAVE_UP', reason: '권한 없음' }],
      ]);
    } finally {
      await 것.pool.query('DELETE FROM bts_link WHERE project_id = $1', [것.프로젝트]);
    }
    await 끝(id, { status: 'DONE' });
    expect((await 것.상세(id)).log).toEqual([]);
  });

  describe('중단과 정리', () => {
    it('대기 중이면 바로 닫는다. 모든 목표가 시작하지 못한 것으로 적히고 목록에 남는다', async () => {
      const 목표들 = [await 것.목표넣기('가'), await 것.목표넣기('나')];
      const id = await 것.시작(목표들);
      expect(await 중단(id)).toEqual([200, { status: 'STOPPED' }]);
      const 답 = await 것.상세(id);
      expect(답).toMatchObject({ status: 'STOPPED', stopReason: 'USER' });
      expect(답.goals.map((g) => [g.status, g.endReason, g.finishedAt])).toEqual([['SKIPPED', 'STOPPED', null], ['SKIPPED', 'STOPPED', null]]);
      expect((await 남은목표()).sort()).toEqual([...목표들].sort());
      expect(await 중단(id)).toEqual([409, { error: 'NOT_RUNNING' }]);
      expect(await 것.집기()).toBeNull();
    });

    it('실행 중이면 요청만 적고, 에이전트가 USER 로 닫을 때 정리한다. 다 해 본 목표만 목록에서 삭제된다', async () => {
      const { id, 목표들 } = await 실행중(5);
      for (const [seq, endReason] of [[1, 'AI'], [2, 'NO_PROGRESS'], [3, 'ERROR']] as const) await 것.보내기(id, seq, 기록({ status: 'DONE', endReason }));
      await 것.보내기(id, 4, 기록({ device: 'pc-pc1', held: true, findings: [의심(1), 의심(2, { repro: { state: 'REPRODUCED', seen: [], why: null, video: null } }), 의심(3, { repro: { state: 'WAITING', seen: [], why: '한 번 해 봄', video: null } })] }));
      expect(await 중단(id)).toEqual([200, { status: 'RUNNING' }]);
      expect(await 중단(id)).toEqual([200, { status: 'RUNNING' }]);
      expect((await 것.상세(id)).goals[3]!.status).toBe('EXPLORING');
      expect(await 할당표시(id)).toEqual([false, false, false, true, false]);
      expect((await 끝(id, { status: 'STOPPED', stopReason: 'USER' }))[0]).toBe(200);
      const 답 = await 것.상세(id);
      expect(답.goals.map((g) => [g.status, g.endReason])).toEqual([['DONE', 'AI'], ['DONE', 'NO_PROGRESS'], ['DONE', 'ERROR'], ['DONE', 'STOPPED'], ['SKIPPED', 'STOPPED']]);
      expect(답.goals[3]!.finishedAt).not.toBeNull();
      expect(답.findings.map((f) => [f.repro.state, f.repro.why])).toEqual([['NOT_CHECKED', '재현 확인을 마치기 전에 탐색이 종료되었습니다'], ['REPRODUCED', null], ['NOT_CHECKED', '한 번 해 봄']]);
      expect(await 할당표시(id)).toEqual([false, false, false, false, false]);
      expect((await 남은목표()).sort()).toEqual(목표들.slice(2).sort());
    });

    it('신호가 3분 끊긴 탐색은 바로 닫고 정리한다. 그 뒤에 온 finish 와 PUT 은 409 이고 아무것도 변경하지 않는다', async () => {
      const { id } = await 실행중(2);
      await 것.보내기(id, 1, 기록({ device: 'pc-pc1', held: true, findings: [의심(1)] }));
      await 것.신호끊기(id);
      expect(await 것.상세(id)).toMatchObject({ stalled: true, screen: false });
      expect(await 중단(id)).toEqual([200, { status: 'STOPPED' }]);
      expect(await 것.상세(id)).toMatchObject({ status: 'STOPPED', stopReason: 'AGENT_LOST', stalled: false, goals: [{ status: 'DONE', endReason: 'STOPPED' }, { status: 'SKIPPED', endReason: 'STOPPED' }], findings: [{ repro: { state: 'NOT_CHECKED' } }] });
      expect(await 할당표시(id)).toEqual([false, false]);
      const 전 = await 전체(id);
      expect(await 끝(id, { status: 'DONE' })).toEqual([409, 'NOT_RUNNING']);
      expect(await 것.보내기(id, 1, 기록({ held: true, status: 'DONE', endReason: 'AI' }))).toEqual([409, 'NOT_RUNNING']);
      expect(await 전체(id)).toBe(전);
      expect((await 것.상세(id)).stopReason).toBe('AGENT_LOST');
    });

    it.each([
      [{ status: 'DONE' }, 'ERROR'],
      [{ status: 'FAILED', error: '빈 PC 가 없었다' }, 'ERROR'],
      [{ status: 'STOPPED', stopReason: 'LIMIT' }, 'LIMIT'],
      [{ status: 'STOPPED', stopReason: 'AGENT_RESTART' }, 'STOPPED'],
    ])('finish %j 는 비어 있는 이유를 %s 로 채우고, 에이전트가 적은 이유는 지킨다', async (본문, 이유) => {
      const { id, 목표들 } = await 실행중(4);
      await 것.보내기(id, 1, 기록({ status: 'DONE', endReason: 'TIME' }));
      await 것.보내기(id, 2, 기록({ status: 'CHECKING', findings: [의심(1)] }));
      await 것.보내기(id, 4, 기록({ status: 'SKIPPED', endReason: 'NO_PC' }));
      expect((await 끝(id, 본문))[0]).toBe(200);
      const 답 = await 것.상세(id);
      expect(답.status).toBe(본문.status);
      expect(답.goals.map((g) => [g.status, g.endReason])).toEqual([['DONE', 'TIME'], ['DONE', 이유], ['SKIPPED', 이유], ['SKIPPED', 'NO_PC']]);
      expect(답.findings[0]!.repro.state).toBe('NOT_CHECKED');
      expect((await 남은목표()).sort()).toEqual(목표들.slice(1).sort());
      expect(await 중단(id)).toEqual([409, { error: 'NOT_RUNNING' }]);
      expect(await 끝(id, { status: 'DONE' })).toEqual([409, 'NOT_RUNNING']);
    });

    it('중단과 finish 가 같은 때에 와도 정리는 한 번이고 상태와 이유가 어긋나지 않는다', async () => {
      for (let i = 0; i < 8; i += 1) {
        await 것.비우기();
        const { id } = await 실행중(1);
        await 것.보내기(id, 1, 기록({ findings: [의심(1)] }));
        await 것.신호끊기(id);
        const [가, 나] = await Promise.all([중단(id), 끝(id, { status: 'DONE' })]);
        expect([가[0], 나[0]].sort()).toEqual([200, 409]);
        const 답 = await 것.상세(id);
        expect([답.status, 답.goals[0]!.endReason]).toEqual(가[0] === 200 ? ['STOPPED', 'STOPPED'] : ['DONE', 'ERROR']);
      }
    });
  });

  describe('실시간 화면', () => {
    const 소켓끼우기 = () => {
      const 소켓들: (화면소켓 & { 닫힘: boolean })[] = [];
      const 주소들: string[] = [];
      vi.spyOn(화면소켓을연다, '연다').mockImplementation((주소) => {
        주소들.push(주소);
        const 소켓 = { binaryType: '', onopen: null, onmessage: null, onclose: null, onerror: null, 닫힘: false, send: () => undefined, close() { 소켓.닫힘 = true; } } as 화면소켓 & { 닫힘: boolean };
        소켓들.push(소켓);
        return 소켓;
      });
      return { 소켓들, 주소들 };
    };
    const 열기 = async (id: number, 소켓들: unknown[]) => {
      const 몇번째 = 소켓들.length + 1;
      const 흐름 = 것.부르기('reader', 'GET', `/explore/runs/${String(id)}/pc-screen`).then((r) => r.statusCode);
      await vi.waitFor(() => expect(소켓들).toHaveLength(몇번째));
      return { 흐름, 열려있나: async () => (await Promise.race([흐름, new Promise((r) => setTimeout(() => r('열림'), 300))])) === '열림' };
    };
    const 화면 = (id: number) => 것.답('reader', 'GET', `/explore/runs/${String(id)}/pc-screen`);

    it('held 가 참일 때만 열리고, 거짓을 받으면 열려 있던 화면이 바로 끊긴다', async () => {
      const { 소켓들, 주소들 } = 소켓끼우기();
      const { id } = await 실행중();
      expect(await 화면(id)).toEqual([404, 'NOT_FOUND']);
      await 것.보내기(id, 1, 기록({ device: 'pc-pc1' }));
      expect(await 화면(id)).toEqual([404, 'NOT_FOUND']);
      await 것.보내기(id, 1, 기록({ held: true }));
      const { 흐름, 열려있나 } = await 열기(id, 소켓들);
      expect(주소들).toEqual(['ws://farm.test/api/devices/pc-pc1/screen']);
      expect(await 열려있나()).toBe(true);
      await 것.보내기(id, 1, 기록());
      expect(await 흐름).toBe(200);
      expect(소켓들[0]!.닫힘).toBe(true);
      expect(await 화면(id)).toEqual([404, 'NOT_FOUND']);
    });

    it('신호가 3분 넘게 끊기면 열리지 않고 열려 있던 것도 끊긴다', async () => {
      화면살핌.간격ms = 50;
      const { 소켓들 } = 소켓끼우기();
      const { id } = await 실행중();
      await 것.보내기(id, 1, 기록({ device: 'pc-pc1', held: true }));
      const { 흐름, 열려있나 } = await 열기(id, 소켓들);
      expect(await 열려있나()).toBe(true);
      await 것.신호끊기(id);
      expect(await 흐름).toBe(200);
      expect(소켓들[0]!.닫힘).toBe(true);
      expect(await 화면(id)).toEqual([404, 'NOT_FOUND']);
    });

    it('닫히면 끊긴다. finish 와 바로 닫은 중단 둘 다다', async () => {
      const { 소켓들 } = 소켓끼우기();
      for (const 닫기 of [(id: number) => 끝(id, { status: 'FAILED' }), async (id: number) => { await 것.신호끊기(id); await 중단(id); }]) {
        await 것.비우기();
        const { id } = await 실행중();
        await 것.보내기(id, 1, 기록({ device: 'pc-pc1', held: true }));
        const { 흐름 } = await 열기(id, 소켓들);
        await 닫기(id);
        expect(await 흐름).toBe(200);
      }
    });

    it('여는 사이에 PC 를 반납했으면 연 뒤에 바로 끊는다', async () => {
      const { 소켓들 } = 소켓끼우기();
      const { id } = await 실행중();
      await 것.보내기(id, 1, 기록({ device: 'pc-pc1', held: true }));
      const { 서버팜토큰 } = await import('../execution/farmToken.js');
      vi.mocked(서버팜토큰).mockImplementationOnce(async () => {
        await 것.보내기(id, 1, 기록());
        return 'pat_검사';
      });
      expect(await 것.답('reader', 'GET', `/explore/runs/${String(id)}/pc-screen`)).toEqual([200, undefined]);
      expect(소켓들[0]!.닫힘).toBe(true);
    });

    it('여는 사이에 보던 사람이 떠났으면 Device VISION 에 붙지 않는다', async () => {
      const { 소켓들 } = 소켓끼우기();
      const { id } = await 실행중();
      await 것.보내기(id, 1, 기록({ device: 'pc-pc1', held: true }));
      const 바탕 = await 것.app.listen({ port: 0, host: '127.0.0.1' });
      const 떠나기 = new AbortController();
      const { 서버팜토큰 } = await import('../execution/farmToken.js');
      let 완료: () => void = () => undefined;
      const 토큰받음 = new Promise<void>((r) => { 완료 = r; });
      vi.mocked(서버팜토큰).mockImplementationOnce(async () => {
        떠나기.abort();
        await new Promise((r) => setTimeout(r, 200));
        완료();
        return 'pat_검사';
      });
      await expect(fetch(`${바탕}/api/explore/runs/${String(id)}/pc-screen`, { signal: 떠나기.signal, headers: { cookie: 것.쿠키.reader } })).rejects.toThrow();
      await 토큰받음;
      await new Promise((r) => setTimeout(r, 50));
      expect(소켓들).toHaveLength(0);
    });

    it('다음 목표가 PC 를 할당하면 앞 목표의 표시는 꺼지고 그 PC 의 화면이 열린다', async () => {
      const { 소켓들, 주소들 } = 소켓끼우기();
      const { id } = await 실행중(2);
      await 것.보내기(id, 1, 기록({ device: 'pc-old', held: true }));
      await 것.보내기(id, 2, 기록({ device: 'pc-new', held: true }));
      expect(await 할당표시(id)).toEqual([false, true]);
      const { 흐름 } = await 열기(id, 소켓들);
      expect(주소들).toEqual(['ws://farm.test/api/devices/pc-new/screen']);
      await 것.보내기(id, 2, 기록());
      await 흐름;
      expect(await 화면(id)).toEqual([404, 'NOT_FOUND']);
    });
  });

  describe('그림과 영상', () => {
    const 준비 = async () => {
      const { id } = await 실행중();
      await 것.보내기(id, 1, 기록({ findings: [의심(2, { video: { session: 'rec-1', at: 200 } })] }));
      const f = (await 것.상세(id)).findings[0]!.id;
      return { id, 길: (끝: string) => `/explore/findings/${String(f)}/${끝}` };
    };

    it('그림은 에이전트가 업로드한 파일을 그대로 준다. 없으면 404, which 가 틀리면 400', async () => {
      const { id, 길 } = await 준비();
      expect(await 것.답('reader', 'GET', 길('image?which=repro'))).toEqual([404, 'NOT_FOUND']);
      const 올림 = await 것.app.inject({
        method: 'POST', url: `/api/authoring/requests/${String(id)}/screenshots?service=XVR&name=explore-1-2-r.png`, payload: Buffer.from('png-r'),
        headers: { 'content-type': 'application/octet-stream', cookie: 것.쿠키.agent },
      });
      expect(올림.statusCode).toBe(200);
      const r = await 것.부르기('reader', 'GET', 길('image?which=repro'));
      expect([r.statusCode, r.headers['content-type'], r.body]).toEqual([200, 'image/png', 'png-r']);
      expect(await 것.답('reader', 'GET', 길('image?which=explore'))).toEqual([404, 'NOT_FOUND']);
      expect(await 것.답('reader', 'GET', 길('image'))).toEqual([400, 'INVALID_REQUEST']);
    });

    it('영상은 그 의심의 녹화 조각을 이어 주고, 보관 기간이 지났으면 GONE 이다', async () => {
      const { 길 } = await 준비();
      const 부름 = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('0123456789', { headers: { 'content-length': '10' } }));
      const r = await 것.app.inject({ method: 'GET', url: '/api/auth/me' });
      expect(r.statusCode).toBe(401);
      const 전체 = await 것.부르기('reader', 'GET', 길('video?which=explore&part=2'));
      expect([전체.statusCode, 전체.headers['content-type'], 전체.body]).toEqual([200, 'video/mp4', '0123456789']);
      expect(String(부름.mock.calls[0]![0])).toBe('http://farm.test/api/sessions/rec-1/artifacts/video-2.mp4');
      expect(await 것.답('reader', 'GET', 길('video?which=repro&part=1'))).toEqual([404, 'NOT_FOUND']);
      for (const 틀림 of ['video?which=explore', 'video?which=explore&part=0', 'video?part=1']) expect(await 것.답('reader', 'GET', 길(틀림)), 틀림).toEqual([400, 'INVALID_REQUEST']);
      부름.mockImplementation(async () => new Response(null, { status: 404 }));
      expect(await 것.답('reader', 'GET', 길('video?which=explore&part=1'))).toEqual([404, 'GONE']);
    });
  });
});
