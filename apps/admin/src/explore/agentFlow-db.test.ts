// 작성 에이전트가 탐색 하나를 처음부터 끝까지 부르는 순서를 실제 HTTP 로 실행하고, 기록 PUT 의 상한 · 다시 보내기 · 빌드 고정을 본다 (도메인/탐색적테스트 §7 "작성 에이전트")
// 첫 테스트의 요청 본문이 에이전트(EXP-F3-01)가 보낼 본문의 예시다

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 기록, 의심, 탐색차리기, type 탐색차림 } from './dbFixture.js';

vi.mock('../execution/farmToken.js', async (원래) => ({ ...(await 원래<object>()), 서버팜토큰: vi.fn(async () => 'pat_검사') }));

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('탐색을 실행하는 에이전트의 통로', { timeout: 60_000 }, () => {
  let 것: 탐색차림;
  let 바탕 = '';
  let 폴더 = '';
  const 빌드올리기 = (이름: string, 언제 = '0 seconds') =>
    것.하나(`INSERT INTO app_build (service_id, env, build_no, file_path, uploaded_by, uploaded_at) VALUES ($1, 'qa', $2, '/tmp/xvt.zip', 'xvt', now() - $3::interval) RETURNING id`, [것.앱.내것, 이름, 언제]);
  const 실행중 = async (수 = 1, 덮어: object = {}) => {
    const 목표들 = [];
    for (let i = 1; i <= 수; i += 1) 목표들.push(await 것.목표넣기(`목표 ${String(i)}`, 덮어));
    const id = await 것.시작(목표들);
    await 것.집기();
    return id;
  };
  const 받기 = async (id: number) => (await 것.부르기('agent', 'GET', `/authoring/requests/${String(id)}/explore`)).json();

  beforeAll(async () => {
    것 = await 탐색차리기('XVT');
    폴더 = await mkdtemp(join(tmpdir(), 'xvt-'));
    vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 폴더);
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    vi.stubEnv('PLATFORM_PUBLIC_URL', 'https://qahub.xvt.test');
    vi.stubEnv('SESSION_SECRET', 'xvt-session-secret');
    await 것.pool.query(`INSERT INTO service_env (service_id, env, base_url, is_prod) VALUES ($1, 'qa', 'https://xvt.example', false)`, [것.앱.내것]);
    바탕 = await 것.app.listen({ port: 0, host: '127.0.0.1' });
  });
  beforeEach(async () => {
    await 것.비우기();
    await 것.pool.query('DELETE FROM app_build WHERE service_id = $1', [것.앱.내것]);
  });
  afterAll(async () => {
    await 것.비우기();
    await 것.pool.query('DELETE FROM app_build WHERE service_id = $1', [것.앱.내것]);
    await 것.pool.query('DELETE FROM service_env WHERE service_id = $1', [것.앱.내것]);
    await 것.정리();
    vi.unstubAllEnvs();
    await rm(폴더, { recursive: true, force: true });
  });

  it('가져가기 → 목표 받기 → 빌드 받기 → 기록 여러 번 → 그림 → 토큰 → finish 를 에이전트 토큰으로 실제 HTTP 에서 한 번 돈다', async () => {
    await 빌드올리기('2.1.3');
    const 토큰 = await 것.토큰();
    const http = async (method: string, 길: string, body?: object | Buffer) => {
      const 파일 = Buffer.isBuffer(body);
      const r = await fetch(`${바탕}/api${길}`, {
        method,
        headers: { authorization: `Bearer ${토큰}`, ...(body === undefined ? {} : { 'content-type': 파일 ? 'application/octet-stream' : 'application/json' }) },
        ...(body === undefined ? {} : { body: 파일 ? new Uint8Array(body) : JSON.stringify(body) }),
      });
      const 글 = await r.text();
      return { status: r.status, 몸: 글 === '' ? null : (JSON.parse(글) as Record<string, unknown>) };
    };
    const 번호 = await 것.시작([await 것.목표넣기('폭탄 던지기 쿨타임'), await 것.목표넣기('소심한 눈사람 맵 점검', { angle: 'MAP', mapKey: 'stage:Winter' })]);

    const 가져감 = await http('POST', '/authoring/requests/claim?service=XVT&funQa=only');
    expect(가져감).toMatchObject({ status: 200, 몸: { id: 번호, kind: 'EXPLORE', params: {}, gamePlatform: 'windows', mcpKey: expect.stringMatching(/^mcj_/) } });
    const 길 = `/authoring/requests/${String(번호)}`;
    expect(await http('GET', `${길}/explore`)).toEqual({
      status: 200,
      몸: {
        goals: [
          { seq: 1, angle: 'RULE', mapKey: null, title: '폭탄 던지기 쿨타임', how: '방법', watch: '볼 것', walked: null },
          { seq: 2, angle: 'MAP', mapKey: 'stage:Winter', title: '소심한 눈사람 맵 점검', how: '방법', watch: '볼 것', walked: null },
        ],
        known: [], notTried: [],
      },
    });
    expect(await http('GET', `${길}/app-link`)).toMatchObject({ status: 200, 몸: { buildNo: '2.1.3' } });
    expect(await http('PATCH', `${길}/stage`, { stage: '탐색 1/2', progress: { childRunning: true, elapsedSec: 5, limitSec: 3600, caseFiles: 0, tokens: 100 } })).toEqual({ status: 200, 몸: { ok: true, stop: false } });

    // 목표 1: PC 를 할당하고 탐색 중 → 결함 의심 하나 → PC 반납 → 재현 확인 → 완료
    const 탐색중 = { status: 'EXPLORING', device: 'pc-pc1', held: true, tried: [{ text: '쿨타임이 0 이 되는 순간 던졌다', count: 2 }], notTried: [], questions: [], findings: [] };
    const 의심하나 = {
      seq: 1, title: '쿨타임이 남았는데 폭탄이 나간다', steps: ['소심한 눈사람 맵에 1인으로 들어간다', '폭탄을 던진다', '1초 안에 다시 던진다'], look: '폭탄 수와 쿨타임 숫자',
      expected: '두 번째 폭탄은 나가지 않는다', actual: '두 번째 폭탄이 나간다', basis: 'PRD', basisText: 'REQ-12 쿨타임은 5초다', tries: 3, hits: 2,
      values: [{ at: '12:03', text: '폭탄 3 → 2 → 1' }], errors: null, pos: null, video: { session: '0b0c2f7e-aaaa-bbbb', at: 754 },
      repro: { state: 'WAITING', seen: [], why: null, video: null },
    };
    const 확인중 = { ...탐색중, status: 'CHECKING', endReason: 'AI', notTried: [{ text: '2인 플레이', why: '혼자 실행했다' }], questions: ['쿨타임 중 던지기가 의도인가요?'], findings: [의심하나] };
    const 완료 = {
      ...확인중, status: 'DONE', held: false,
      findings: [{ ...의심하나, repro: { state: 'REPRODUCED', seen: [{ text: '두 번째도 나갔다', same: true }, { text: '나가지 않았다', same: false }], why: null, video: { session: '1c1d-cccc', at: 61.5 } } }],
    };
    for (const 본문 of [탐색중, { ...탐색중, held: false, endReason: 'AI', findings: [의심하나] }, 확인중, 완료]) expect(await http('PUT', `${길}/explore/goals/1`, 본문)).toEqual({ status: 204, 몸: null });
    for (const 이름 of ['explore-1-1.png', 'explore-1-1-r.png']) expect((await http('POST', `${길}/screenshots?name=${이름}`, Buffer.from('png'))).status).toBe(200);
    // 목표 2: 맵 점검. 걷지 못한 칸(3)이 남은 채 60분이 되었다
    const 맵 = { origin: [-1, 0], size: [3, 2], cell: 1, cells: '112334' };
    expect((await http('PUT', `${길}/explore/goals/2`, { status: 'DONE', endReason: 'TIME', device: 'pc-pc1', held: false, tried: [], notTried: [{ text: '걷지 못한 칸 2개', why: '60분이 되었다' }], questions: [], map: 맵, findings: [] })).status).toBe(204);
    expect((await http('POST', `${길}/usage`, { input: 10, output: 20, cacheRead: 30, cacheWrite: 40, partial: false })).status).toBe(200);
    expect(await http('POST', `${길}/finish?service=XVT`, { status: 'DONE' })).toEqual({ status: 200, 몸: { ok: true } });

    expect(await 것.상세(번호)).toMatchObject({
      status: 'DONE', buildNo: '2.1.3', tokens: 100, screen: false,
      goals: [{ status: 'DONE', endReason: 'AI', device: 'pc-pc1' }, { status: 'DONE', endReason: 'TIME', map: 맵 }],
      findings: [{ title: 의심하나.title, image: true, video: { part: 5, at: 34 }, repro: { state: 'REPRODUCED', image: true, video: { part: 1, at: 61.5 } } }],
    });
  });

  it('다음 탐색에는 이전 탐색의 결함 의심 · 못 해 본 것과 그 맵의 마지막 점검을 준다', async () => {
    const 맵목표 = { angle: 'MAP', mapKey: 'stage:Winter' };
    const 맵 = (cells: string) => ({ origin: [0, 0], size: [2, 1], cell: 1, cells });
    for (const [cells, 빌드] of [['13', '1.0'], ['11', '2.0']] as const) {
      const id = await 실행중(1, 맵목표);
      await 것.pool.query('UPDATE authoring_request SET build_no = $2, build_env = $3 WHERE id = $1', [id, 빌드, 'qa']);
      await 것.보내기(id, 1, 기록({ status: 'DONE', endReason: 'AI', map: 맵(cells), notTried: [{ text: `못 ${빌드}`, why: '시간' }, { text: '둘째', why: '시간' }], findings: [의심(1, { title: `의심 ${빌드}`, repro: { state: 'REPRODUCED', seen: [], why: null, video: null } })] }));
      await 것.답('agent', 'POST', `/authoring/requests/${String(id)}/finish?service=XVT`, { status: 'DONE' });
    }
    // 다른 애플리케이션의 것은 섞이지 않는다
    const 옆 = await 것.시작([await 것.목표넣기('옆', { 서비스: 것.앱.옆것 })], 'XVTW');
    await 것.집기(undefined, 'XVTW');
    await 것.보내기(옆, 1, 기록({ findings: [의심(1)], notTried: [{ text: '옆', why: '옆' }] }));
    const id = await 실행중(1, 맵목표);
    await 것.보내기(id, 1, 기록({ findings: [의심(1, { title: '이번 것' })], notTried: [{ text: '이번', why: '이번' }] }));
    expect(await 받기(id)).toEqual({
      goals: [expect.objectContaining({ seq: 1, mapKey: 'stage:Winter', walked: { buildNo: '2.0', map: 맵('11') } })],
      known: ['2.0', '1.0'].map((v) => ({ title: `의심 ${v}`, basis: 'INCONSISTENT', repro: 'REPRODUCED', verdict: null, issueKey: null })),
      notTried: ['2.0', '1.0'].flatMap((v) => [{ goal: '목표 1', text: `못 ${v}`, why: '시간' }, { goal: '목표 1', text: '둘째', why: '시간' }]),
    });
  });

  it('PUT 을 다시 보내면 글은 받은 값으로 변경되고 판정과 이슈 번호는 남는다. 사람이 판정한 것의 재현 결과는 변경하지 않는다', async () => {
    const id = await 실행중();
    const 재현 = { state: 'REPRODUCED', seen: [{ text: '같다', same: true }], why: null, video: null };
    await 것.보내기(id, 1, 기록({ device: 'pc-pc1', findings: [의심(1, { repro: 재현 }), 의심(2, { repro: 재현 })] }));
    const 전 = (await 것.상세(id)).findings.map((f) => f.id);
    await 것.pool.query(`UPDATE explore_finding SET verdict = 'CONFIRMED', judged_by = 'xvt-writer', judged_at = now(), issue_key = 'CGQ-1' WHERE id = $1`, [전[0]]);
    const 확인못함 = { state: 'NOT_CHECKED', seen: [], why: '끊김', video: null };
    expect(await 것.보내기(id, 1, 기록({ findings: [의심(1, { title: '새 제목', repro: 확인못함 }), 의심(2, { repro: 확인못함 })] }))).toEqual([204, undefined]);
    const 답 = await 것.상세(id);
    expect(답.goals[0]!.device).toBe('pc-pc1');
    expect(답.findings.map((f) => [f.id, f.title, f.verdict, f.issue, f.repro.state])).toEqual([
      [전[0], '새 제목', 'CONFIRMED', { key: 'CGQ-1', url: null }, 'REPRODUCED'],
      [전[1], '의심 2', null, null, 'NOT_CHECKED'],
    ]);
    // 보내지 않은 번호의 의심은 그대로 남는다
    await 것.보내기(id, 1, 기록());
    expect((await 것.상세(id)).findings).toHaveLength(2);
  });

  describe('상한', () => {
    const 글 = (n: number) => '가'.repeat(n);
    const 긴의심 = (seq: number) =>
      의심(seq, {
        title: 글(120), steps: Array.from({ length: 30 }, () => 글(500)), look: 글(500), expected: 글(500), actual: 글(500), basisText: 글(500), values: Array.from({ length: 20 }, () => ({ at: '12:03', text: 글(500) })),
        errors: 글(4000), pos: [1, 2], video: { session: 'a'.repeat(80), at: 1 },
        repro: { state: 'NOT_REPRODUCED', seen: [{ text: 글(500), same: false }, { text: 글(500), same: null }], why: 글(500), video: { session: 'b', at: 2 } },
      });
    const 가득 = () => ({
      status: 'DONE', endReason: 'TIME', device: 'pc-pc1', held: false,
      tried: Array.from({ length: 200 }, () => ({ text: 글(500), count: 1 })), notTried: Array.from({ length: 30 }, () => ({ text: 글(500), why: 글(500) })), questions: Array.from({ length: 20 }, () => 글(500)),
      map: { origin: [-150.5, 3], size: [300, 300], cell: 1, cells: '1'.repeat(90_000) }, findings: Array.from({ length: 10 }, (_, i) => 긴의심(i + 1)),
    });

    it('꽉 채운 본문은 서버 기본 상한 1MiB 를 넘어도 받는다', async () => {
      const id = await 실행중(1, { angle: 'MAP', mapKey: 'stage:Winter' });
      expect(Buffer.byteLength(JSON.stringify(가득()))).toBeGreaterThan(1024 * 1024);
      expect(await 것.보내기(id, 1, 가득())).toEqual([204, undefined]);
      expect((await 것.상세(id)).findings).toHaveLength(10);
      // 이모지는 글자 하나로 센다
      expect(await 것.보내기(id, 1, 기록({ questions: ['🐱'.repeat(500)] }))).toEqual([204, undefined]);
    });

    it('하나라도 넘거나 형태가 틀리면 400 이고 저장하지 않는다', async () => {
      const id = await 실행중(1, { angle: 'MAP', mapKey: 'stage:Winter' });
      const 의심만 = (덮어: object) => ({ findings: [의심(1, 덮어)] });
      const 재현만 = (덮어: object) => 의심만({ repro: { state: 'WAITING', seen: [], why: null, video: null, ...덮어 } });
      const 맵 = (덮어: object) => ({ map: { origin: [0, 0], size: [2, 1], cell: 1, cells: '11', ...덮어 } });
      const 틀린것: Record<string, object> = {
        '해 본 것 201개': { tried: Array.from({ length: 201 }, () => ({ text: '가', count: 1 })) }, '해 본 것 501자': { tried: [{ text: 글(501), count: 1 }] },
        '못 해 본 것 31개': { notTried: Array.from({ length: 31 }, () => ({ text: '가', why: '나' })) }, '못 해 본 이유 501자': { notTried: [{ text: '가', why: 글(501) }] },
        '질문 21개': { questions: Array.from({ length: 21 }, () => '가') }, '질문 501자': { questions: [글(501)] },
        '의심 11개': { findings: Array.from({ length: 11 }, (_, i) => 의심(i + 1)) }, '같은 번호 둘': { findings: [의심(1), 의심(1)] }, '번호 11': { findings: [의심(11)] },
        '제목 121자': 의심만({ title: 글(121) }), '빈 제목': 의심만({ title: ' ' }), '절차 31줄': 의심만({ steps: Array.from({ length: 31 }, () => '가') }), '절차 없음': 의심만({ steps: [] }), '절차 501자': 의심만({ steps: [글(501)] }),
        '볼 것 501자': 의심만({ look: 글(501) }), '기대 501자': 의심만({ expected: 글(501) }), '실제 501자': 의심만({ actual: 글(501) }), '근거 501자': 의심만({ basisText: 글(501) }), '모르는 근거': 의심만({ basis: 'FEEL' }),
        '오류 4001자': 의심만({ errors: 글(4001) }), '값 21줄': 의심만({ values: Array.from({ length: 21 }, () => ({ at: '1', text: '가' })) }), '값 501자': 의심만({ values: [{ at: '1', text: 글(501) }] }),
        '나온 횟수가 더 많음': 의심만({ tries: 1, hits: 2 }), '녹화 번호에 경로': 의심만({ video: { session: '../x', at: 1 } }), '모르는 필드': 의심만({ verdict: 'CONFIRMED' }),
        '재현 3번': 재현만({ seen: Array.from({ length: 3 }, () => ({ text: '가', same: true })) }), '재현 글 501자': 재현만({ seen: [{ text: 글(501), same: true }] }), '재현 이유 501자': 재현만({ why: 글(501) }), '모르는 재현 상태': 재현만({ state: 'YES' }),
        '칸 90,001개': 맵({ size: [90_001, 1], cells: '1'.repeat(90_001) }), '칸 수가 다름': 맵({ cells: '111' }), '모르는 칸 글자': 맵({ cells: '15' }), '칸 크기 2': 맵({ cell: 2 }),
        'PC 이름에 경로': { device: '../x' }, '모르는 상태': { status: 'WAITING' }, '이유 없이 완료': { status: 'DONE' }, '모르는 이유': { endReason: 'BORED' }, 'held 없음': { held: undefined },
      };
      const 답들 = await Promise.all(Object.entries(틀린것).map(async ([이름, 덮어]) => [이름, ...(await 것.보내기(id, 1, 기록(덮어)))]));
      expect(답들.filter((x) => x[1] !== 400 || x[2] !== 'BAD_EXPLORE')).toEqual([]);
      const 큰것 = await 것.보내기(id, 1, 기록({ questions: ['가'.repeat(800_000)] }));
      expect(큰것[0]).toBe(413);
      expect((await 것.상세(id)).goals[0]).toMatchObject({ status: 'WAITING', tried: [], map: null });
    });
  });

  it('요청을 가져간 계정이 아니거나, 탐색이 아니거나, 없는 목표거나, 맵 점검이 아닌 목표에 맵을 보내면 거절한다', async () => {
    const id = await 실행중();
    const 길 = `/authoring/requests/${String(id)}/explore`;
    expect(await 것.답('reader', 'GET', 길)).toEqual([403, 'FORBIDDEN']);
    expect(await 것.답('writer', 'GET', 길)).toEqual([403, 'NOT_AUTHORING_AGENT']);
    expect(await 것.보내기(id, 2, 기록())).toEqual([404, 'NOT_FOUND']);
    expect(await 것.보내기(id, 1, 기록({ map: { origin: [0, 0], size: [1, 1], cell: 1, cells: '1' } }))).toEqual([400, 'BAD_EXPLORE']);
    await 것.pool.query(`UPDATE authoring_request SET claimed_by = 'xvt-other' WHERE id = $1`, [id]);
    expect(await 것.보내기(id, 1, 기록())).toEqual([403, 'NOT_CLAIMER']);
    expect(await 것.답('agent', 'GET', 길)).toEqual([403, 'NOT_CLAIMER']);
    await 것.pool.query(`UPDATE authoring_request SET status = 'FAILED', finished_at = now() WHERE id = $1`, [id]);
    const 작성 = await 것.작성넣기({ status: 'RUNNING' });
    expect(await 것.답('agent', 'GET', `/authoring/requests/${String(작성)}/explore`)).toEqual([400, 'BAD_KIND']);
    expect(await 것.보내기(작성, 1, 기록())).toEqual([400, 'BAD_KIND']);
  });

  it('탐색 한 번은 처음 받은 빌드로 끝까지 간다. 신규 빌드가 업로드되어도 같고, 그 파일이 없어지면 다른 빌드를 주지 않는다', async () => {
    const 처음 = await 빌드올리기('2.1.3', '1 day');
    const id = await 실행중();
    const 길 = (끝: string) => `/authoring/requests/${String(id)}/${끝}`;
    const 읽기 = async (끝: string) => (await 것.부르기('agent', 'GET', 길(끝))).json<{ app?: string | null; buildNo?: string | null; reason?: string; game?: { app: string } | null }>();
    expect((await 읽기('game-screen')).game?.app).toContain(`/api/builds/${String(처음)}/apk?`);
    expect((await 것.상세(id)).buildNo).toBe('2.1.3');
    const 신규 = await 빌드올리기('2.2.0');
    expect(await 읽기('app-link')).toMatchObject({ buildNo: '2.1.3', app: expect.stringContaining(`/api/builds/${String(처음)}/apk?`) });
    expect((await 읽기(`app-link?build=${String(신규)}`)).buildNo).toBe('2.1.3');
    expect((await 읽기('game-screen')).game?.app).toContain(`/api/builds/${String(처음)}/apk?`);
    await 것.pool.query('DELETE FROM app_build WHERE id = $1', [처음]);
    expect(await 읽기('app-link')).toMatchObject({ app: null, buildNo: null });
    expect(await 읽기('game-screen')).toMatchObject({ game: null, reason: '탐색을 시작한 빌드의 파일이 없어 같은 빌드로 플레이할 수 없습니다' });
    expect((await 것.상세(id)).buildNo).toBe('2.1.3');
  });
});
