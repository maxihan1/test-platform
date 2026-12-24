// 탐색 요청 한 건을 가짜 관리 서버 · 가짜 Device VISION · AI 자리에 끼운 함수로 처음부터 끝까지 실행한다. PC 반납 순서, 비밀값, 재현 확인 세션이 결과를 미리 알 수 없는지를 본다 (도메인/탐색적테스트 §3.18 "실행: 세션과 PC")
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 멈춤 } from './authoring-io.js';
import { 보관훑기 } from './authoring-keeping.js';
import { type 각본, type 가짜팜, AI자리, 가져온것, 모든파일, 비밀들, 서버열기, 의심값, 저장소만들기, 팜열기 } from './authoring-xt.fixture.js';
import type { 목표기록 } from './authoring-xt-flow.js';
import { type 맵, 맵상태열기 } from './authoring-xt-map.js';
import { type 곁, 탐색한건처리 } from './authoring-xt-run.js';
import { type 띄울것, 기본한도, 사용량만 } from './authoring-xt-session.js';
import * as 규칙 from './authoring-rules.js';
import { 흐름더하기, 흐름풀기 } from './authoring-usage.js';

type 본문 = 목표기록 & { device?: string; held: boolean };
const 목표 = (seq: number) => ({ seq, angle: 'RULE', mapKey: null, title: `목표 ${String(seq)}`, how: '물약을 산다', watch: '골드', walked: null });

// 보내기를 다시 해 보는 간격(길면 2분)을 테스트가 줄일 수 있게 한다
vi.mock('./authoring-rules.js', async (원래) => ({ ...(await 원래<object>()) }));

describe('탐색한건처리', { timeout: 60_000 }, () => {
  let 곳: ReturnType<typeof 저장소만들기>;
  let 팜: 가짜팜;
  let 관리: Awaited<ReturnType<typeof 서버열기>>;
  /** 서버와 Device VISION 이 받은 순서 */
  let 일: string[] = [];
  let 보낸 = new Map<number, 본문[]>();
  let 끝: Record<string, unknown>[] = [];
  let 받은몸: string[] = [];
  let 로그: string[] = [];
  let 띄운: 띄울것[] = [];
  let 상태 = { 중단: false, 기록막힘: false, 목표수: 1, 못받는목표: 0, 사용량: null as unknown, 맵목표: null as object | null };
  let 나감: number[] = [];

  beforeEach(async () => {
    [일, 보낸, 끝, 받은몸, 로그, 띄운, 나감] = [[], new Map(), [], [], [], [], []];
    상태 = { 중단: false, 기록막힘: false, 목표수: 1, 못받는목표: 0, 사용량: null, 맵목표: null };
    곳 = 저장소만들기('GAM', 'gam');
    팜 = await 팜열기((글) => 일.push(글));
    관리 = await 서버열기((method, url, 몸) => {
      const 길 = url.replace('/api/authoring/requests/7', '').replace(/\?.*/, '');
      받은몸.push(`${url} ${몸.toString()}`);
      const 할당 = /^\/explore\/goals\/(\d+)$/.exec(길);
      if (할당 !== null && method === 'PUT') {
        if (상태.기록막힘) return null;
        if (Number(할당[1]) === 상태.못받는목표) return { status: 500 };
        const b = JSON.parse(몸.toString()) as 본문;
        보낸.set(Number(할당[1]), [...(보낸.get(Number(할당[1])) ?? []), b]);
        일.push(`기록 ${할당[1]!} ${b.status} ${b.held ? '할당함' : '할당 안 함'}`);
        return { status: 204 };
      }
      if (길 === '/explore') return { status: 200, body: { goals: Array.from({ length: 상태.목표수 }, (_, i) => ({ ...목표(i + 1), ...상태.맵목표 })), known: [{ title: '예전 의심', basis: 'PRD', repro: 'REPRODUCED', verdict: 'ASK', issueKey: 'GAM-1' }], notTried: [] } };
      const 앱 = { app: `${관리.주소}/api/builds/3/apk?sig=1`, token: 'pat_farm-token-1' };
      if (길 === '/game-screen') return { status: 200, body: { screen: null, reason: 'PC 게임은 작성 AI 가 PC 에서 읽는다', game: { url: `${팜.주소}/wd/hub`, ...앱 } } };
      if (길 === '/app-link') return { status: 200, body: { ...앱, buildNo: '1.0' } };
      if (길 === '/game-map') return { status: 200, body: { text: '게임 지도 글' } };
      if (길 === '/game-route') return { status: 200, body: { text: '' } };
      if (길 === '/guide') return { status: 200, body: { version: 2, intro: `테스트 계정은 user1 / ${비밀들.비밀번호} 이다`, policy: '', rules: '', files: [] } };
      if (길 === '/stage') return { status: 200, body: { ok: true, stop: 상태.중단 } };
      if (길 === '/screenshots') return 일.push(`그림 ${new URL(url, 'http://x').searchParams.get('name') ?? ''}`), { status: 200, body: {} };
      if (길 === '/usage') return (상태.사용량 = JSON.parse(몸.toString())), { status: 200, body: {} };
      if (길 === '/finish') return 끝.push(JSON.parse(몸.toString()) as Record<string, unknown>), 일.push('finish'), { status: 200, body: { ok: true } };
      return { status: 404 };
    });
    for (const k of ['log', 'error'] as const) vi.spyOn(console, k).mockImplementation((...a: unknown[]) => void 로그.push(a.map(String).join(' ')));
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    멈춤.이유 = null;
    await Promise.all([관리.닫기(), 팜.닫기()]);
    곳.삭제();
  });

  const 실행 = (각: 각본, 덮어: Partial<곁> = {}, 한도: Partial<곁['한도']> = {}) =>
    탐색한건처리(관리.주소, 'tpa_agent-token', 'GAM', 가져온것(7), 곳.판, 0, 곳.설정, {
      띄우기: AI자리(팜, 각, (o) => 띄운.push(o)), 한도: { ...기본한도, 신호_ms: 20, 알림_ms: 200, ...한도 }, 쉬기: () => new Promise((됐다) => setTimeout(됐다, 1)), 나가기: (c) => void 나감.push(c), ...덮어,
    });
  const 마지막 = (seq = 1): 본문 => 보낸.get(seq)!.at(-1)!;
  /** 반납마다 바로 앞의 기록이 "할당 안 함" 이다 */
  const 반납앞 = () => 일.flatMap((x, i) => (x.startsWith('반납') ? [일.slice(0, i).filter((y) => y.startsWith('기록')).at(-1)] : []));
  const 잠깐 = (ms = 80) => new Promise((됐다) => setTimeout(됐다, ms));

  const 보통: 각본 = {
    탐색: async (ai) => {
      ai.할당();
      writeFileSync(join(ai.o.트리, 'tests', 'gam', 'helpers', 'mine.helper.ts'), '// 골드가 줄지 않는 것을 보는 함수');
      writeFileSync(join(ai.o.자료, 'memo.txt'), '의심일 실제 결과다');
      await ai.적기('시도', { text: `물약을 샀다 ${비밀들.비밀번호}`, count: 2, learned: '값이 그대로다' });
      await ai.적기('의심', 의심값('의심일', { actual: `의심일 실제 결과다 ${비밀들.어드민키}` }));
      await ai.적기('의심', 의심값('의심이'));
      await 잠깐();
    },
    마무리: async (ai) => void (await ai.적기('못해본것', { text: '둘이 사기', why: '혼자다' })),
    확인: async (ai) => {
      ai.할당();
      for (const [seq, text] of [[1, '골드 30'], [1, '골드 20'], [2, '물약 0']] as const) await ai.적기('확인', { seq, text });
      await 잠깐();
    },
    비교: async (ai) => {
      for (const v of [{ seq: 1, n: 1, same: false }, { seq: 1, n: 2, same: true }, { seq: 2, n: 1, same: false }]) await ai.적기('비교', v);
    },
  };

  it('목표 하나를 끝까지 실행하고 기록 · 그림 · 토큰을 보낸 뒤 닫는다. 반납 앞에는 늘 할당 안 함을 먼저 보낸다', async () => {
    await 실행(보통);
    expect(끝).toEqual([{ status: 'DONE' }]);
    expect(마지막()).toMatchObject({
      status: 'DONE', endReason: 'AI', device: 'pc-pc1', held: false, tried: [{ count: 2 }], notTried: [{ text: '둘이 사기', why: '혼자다' }],
      findings: [
        { seq: 1, video: { session: 'rec-talk-1' }, repro: { state: 'REPRODUCED', seen: [{ text: '골드 30', same: false }, { text: '골드 20', same: true }], video: { session: 'rec-talk-2' } } },
        { seq: 2, repro: { state: 'NOT_REPRODUCED', seen: [{ text: '물약 0', same: false }] } },
      ],
    });
    // 실행 중에도 화면이 볼 수 있게 신호마다 보냈다
    expect(보낸.get(1)!.some((b) => b.held && b.status === 'EXPLORING' && b.findings.length === 2)).toBe(true);
    expect(보낸.get(1)!.some((b) => b.held && b.status === 'CHECKING' && b.findings[0]!.repro.seen.length > 0 && b.findings[0]!.repro.state === 'WAITING')).toBe(true);
    expect(일.filter((x) => x.startsWith('반납'))).toEqual(['반납 ticket-talk-1', '반납 ticket-talk-2']);
    expect(반납앞()).toEqual(['기록 1 EXPLORING 할당 안 함', '기록 1 CHECKING 할당 안 함']);
    expect(일.filter((x) => x.startsWith('그림')).sort()).toEqual(['그림 explore-1-1-r.png', '그림 explore-1-1.png', '그림 explore-1-2-r.png', '그림 explore-1-2.png']);
    expect(일.at(-1)).toBe('finish');
    expect(상태.사용량).toMatchObject({ input: 40, output: 20, partial: false });
    // 같은 대화를 잇고, 반납한 뒤에는 PC 주소를 주지 않는다
    expect(띄운.map((o) => [o.단계, o.인자.includes('--resume') ? o.인자[o.인자.indexOf('--resume') + 1] : null, o.환경.PLATFORM_APPIUM_URL !== undefined])).toEqual([['탐색', null, true], ['마무리', 'talk-1', false], ['확인', null, true], ['비교', 'talk-2', false]]);
    expect(existsSync(join(곳.판.바탕, 'author-7'))).toBe(false);
    // 게임 작성이 남긴 파일은 읽기만 한다
    expect(모든파일(곳.판.게임바탕).map((f) => basename(f.길)).sort()).toEqual(['a.json', 'lobby.helper.ts']);
  });

  it('비밀번호 · 어드민 키가 서버로 보낸 것 · 로그 · 지시문 · 자료 폴더 · 그림 이름 어디에도 없다', async () => {
    const 자료글: string[] = [];
    await 실행({ ...보통, 마무리: async (ai) => void 자료글.push(...모든파일(ai.o.자료).map((f) => `${f.길} ${f.글}`)) });
    const 모두 = [...받은몸, ...로그, ...띄운.map((o) => `${o.글} ${o.인자.join(' ')}`), ...자료글].join('\n');
    expect(자료글.join('\n')).toContain('테스트 계정은 user1 / ••••••');
    expect(모두).toContain('물약을 샀다');
    for (const 값 of [...Object.values(비밀들), 'mcj_secret-key']) expect(모두).not.toContain(값);
  });

  it('재현 확인 세션이 열 수 있는 폴더 · 지시문 · 환경값 어디에도 탐색의 기록이 없다', async () => {
    let 본것 = '';
    let 탐색자리 = '';
    await 실행({
      ...보통,
      탐색: async (ai) => ((탐색자리 = dirname(ai.o.트리)), 보통.탐색!(ai)),
      확인: async (ai) => {
        const 자리 = dirname(ai.o.트리);
        expect(자리).not.toBe(탐색자리);
        본것 = [ai.o.글, ai.o.인자.join(' '), JSON.stringify(ai.o.환경), ...모든파일(자리).map((f) => `${f.길}\n${f.글}`)].join('\n');
        // 탐색 폴더는 에이전트 계정만 연다. 그 안의 기록 · 조작 기록 · 대화 파일을 자식 계정이 지나갈 수 없다
        const 정보 = lstatSync(탐색자리);
        expect([정보.mode & 0o777, 정보.uid]).toEqual([0o700, process.getuid!()]);
        await 보통.확인!(ai);
      },
    });
    // 게임 지도 · 가이드 · 이전 작성의 도우미와 게임 파일은 탐색 세션과 똑같이 있다
    for (const 있는 of ['게임 지도 글', '테스트 계정은', 'lobby.helper.ts', 'main.helper.ts', 'game-calc/a.json', '의심일 물약을 산다', '골드와 물약 수']) expect(본것).toContain(있는);
    for (const 없는 of ['의심일 제목', '기대한다', '실제 결과', '다른 물건과 다르다', '물약을 샀다', '값이 그대로다', '예전 의심', 'memo.txt', 'mine.helper', 'talk-1', '목표 1', 'mcj_', 'qa-hub-mcp']) expect(본것).not.toContain(없는);
  });

  it.skipIf(process.getuid?.() !== 0)('잠근 폴더는 자식 계정으로 읽을 수 없다(root 로 실행할 때만 본다)', () => {
    const 폴더 = join(곳.바탕, 'locked');
    mkdirSync(join(폴더, 'assets'), { recursive: true });
    writeFileSync(join(폴더, 'assets', 'record.jsonl'), '기록', { mode: 0o644 });
    execFileSync('chmod', ['755', 곳.바탕]);
    const 읽기 = () => execFileSync('cat', [join(폴더, 'assets', 'record.jsonl')], { uid: 20_000, gid: 20_000, stdio: 'pipe' }).toString();
    expect(읽기()).toBe('기록');
    execFileSync('chmod', ['700', 폴더]);
    expect(읽기).toThrow(/Permission denied/);
  });

  describe('PC 를 쥔 채 남지 않는다', () => {
    it('세션을 띄우다 던져도 반납하고 실패로 닫는다', async () => {
      await 실행({ 탐색: async (ai) => { ai.할당(); throw new Error('띄우기가 던졌다'); } });
      expect(팜.쥔PC).toBeNull();
      expect(끝).toEqual([{ status: 'FAILED', error: expect.stringContaining('띄우기가 던졌다') }]);
    });

    it('claude 가 도중에 죽어도 기록이 남고 반납한다', async () => {
      await 실행({ ...보통, 탐색: async (ai) => (await 보통.탐색!(ai), { 코드: 137 }) });
      expect(팜.쥔PC).toBeNull();
      expect(마지막()).toMatchObject({ endReason: 'ERROR', findings: [{ repro: { state: 'REPRODUCED' } }, {}] });
      expect(끝).toEqual([{ status: 'FAILED', error: '실행한 목표가 모두 오류로 종료되었습니다: 세션이 도중에 끊겼습니다(claude 종료 코드 137)' }]);
    });

    it('서버가 기록에 답하지 않아도 정한 시간 뒤에 반납한다', async () => {
      const 한 = 실행({ 탐색: async (ai) => { ai.할당(); 상태.기록막힘 = true; await ai.적기('시도', { text: '가', count: 1, learned: '나' }); } });
      await vi.waitFor(() => expect(일).toContain('반납 ticket-talk-1'), { timeout: 10_000 });
      expect(팜.쥔PC).toBeNull();
      // 서버가 살아나면 못 보낸 기록을 이어서 보내고 완료한다
      상태.기록막힘 = false;
      관리.끊기();
      await 한;
      expect(마지막()).toMatchObject({ status: 'DONE', held: false, tried: [{ text: '가 (알게 된 것: 나)' }] });
      expect(끝).toEqual([{ status: 'DONE' }]);
    });

    it('에이전트가 신호를 받고 꺼질 때 할당 안 함을 보내고 반납한 뒤 나간다. 요청은 닫지 않는다', async () => {
      await 실행({
        탐색: async (ai) => {
          ai.할당();
          await ai.적기('시도', { text: '가', count: 1, learned: '나' });
          await 잠깐();
          process.emit('SIGTERM');
          await vi.waitFor(() => expect(나감).toEqual([143]), { timeout: 10_000 });
          return { 코드: null };
        },
      });
      expect(팜.쥔PC).toBeNull();
      expect(반납앞()).toEqual(['기록 1 EXPLORING 할당 안 함']);
      expect(끝).toEqual([]);
      // 같은 프로세스의 다른 작성도 실패로 닫지 않는다
      expect(멈춤.이유).toContain('꺼지는 중');
      expect(process.listeners('SIGTERM').filter((f) => f.name === '꺼지기')).toEqual([]);
    });
  });

  it('반납을 기다리는 도중에 꺼지는 신호가 와도 나가기 전에 반납한다', async () => {
    const 한 = 실행({ 탐색: async (ai) => { ai.할당(); 상태.기록막힘 = true; await ai.적기('시도', { text: '가', count: 1, learned: '나' }); } }, {
      나가기: () => void 나감.push(일.filter((x) => x.startsWith('반납')).length),
    }, { 알림_ms: 60_000 });
    await vi.waitFor(() => expect(띄운).toHaveLength(1));
    await 잠깐(300);
    expect(일.some((x) => x.startsWith('반납'))).toBe(false);
    process.emit('SIGTERM');
    await vi.waitFor(() => expect(나감).toEqual([1]), { timeout: 12_000 });
    상태.기록막힘 = false;
    관리.끊기();
    await 한;
  });

  it('서버가 앞 목표의 기록을 계속 받지 못해도 뒤 목표의 기록은 간다', async () => {
    상태.목표수 = 2;
    상태.못받는목표 = 1;
    vi.spyOn(규칙, '보고간격').mockReturnValue(null);
    await 실행({ 탐색: async (ai) => { ai.할당(); await ai.적기('시도', { text: '가', count: 1, learned: '나' }); } });
    expect(보낸.get(1)).toBeUndefined();
    expect(마지막(2)).toMatchObject({ status: 'DONE', tried: [{ count: 1 }] });
  });

  it('세션 도중에 중단하면 다음 신호에서 그치고 반납한 뒤 STOPPED 로 닫는다', async () => {
    await 실행({ 탐색: async (ai) => { ai.할당(); await ai.적기('의심', 의심값('의심일')); 상태.중단 = true; await ai.끊길때까지(); } });
    expect(끝).toEqual([{ status: 'STOPPED', stopReason: 'USER' }]);
    expect(마지막()).toMatchObject({ endReason: 'STOPPED', held: false, findings: [{ repro: { state: 'NOT_CHECKED', why: '탐색이 중단되어 확인하지 못했습니다' } }] });
    expect(반납앞()).toEqual(['기록 1 EXPLORING 할당 안 함']);
  });

  it('빈 PC 를 기다리는 도중에 중단하면 세션을 시작하지 않고 닫는다', async () => {
    팜.빈PC = false;
    setTimeout(() => (상태.중단 = true), 300);
    await 실행(보통);
    expect(띄운).toEqual([]);
    expect(끝).toEqual([{ status: 'STOPPED', stopReason: 'USER' }]);
    expect(마지막()).toMatchObject({ status: 'SKIPPED', endReason: 'STOPPED' });
  });

  it('시간이 되면 끊고 TIME, 종료하라는 답을 받고도 계속하면 끊고 NO_PROGRESS 다', async () => {
    상태.목표수 = 2;
    let 번 = 0;
    await 실행({
      탐색: async (ai) => {
        ai.할당();
        if ((번 += 1) === 1) for (let i = 0; i < 5; i += 1) await ai.적기('시도', { text: String(i), count: 1, learned: '없음' });
        else await ai.적기('시도', { text: '가', count: 1, learned: '나' });
        await ai.끊길때까지();
      },
    }, {}, { 세션_ms: 1_500, 그만유예_ms: 60 });
    expect([마지막(1).endReason, 마지막(2).endReason]).toEqual(['NO_PROGRESS', 'TIME']);
    expect(끝).toEqual([{ status: 'DONE' }]);
    // 일부러 끊은 세션은 끊김으로 세지 않는다
    expect(상태.사용량).toMatchObject({ partial: false });
  });

  describe('맵 점검', () => {
    const 이전: 맵 = { origin: [0, 0], size: [4, 1], cell: 1, cells: '1334' };
    const 맵목표 = (walked: unknown = { buildNo: '1.0', map: 이전 }) => ({ angle: 'MAP', mapKey: 'stage:A', title: '가 맵 점검', walked });
    /** 걷기 명령이 하는 일. 그 칸들을 걸은 것으로 남긴다 */
    const 걷기 = (자료: string, ...칸: number[]) => {
      const r = 맵상태열기(자료, 'stage:A');
      if (typeof r === 'string') throw new Error(r);
      for (const k of 칸) r.상태.칸[k] = 1;
      r.남기기();
      return [...r.상태.칸].join('');
    };
    const 없음다섯 = async (적기: (명령: string, 값: unknown) => Promise<string>) => {
      const 답 = [];
      for (let i = 0; i < 5; i += 1) 답.push(await 적기('시도', { text: `다시 가 봤다 ${String(i)}`, count: 1, learned: '없음' }));
      return 답.some((x) => x.includes('이 목표를 종료한다'));
    };

    it('이전 점검에서 이어 걸은 칸과 계산한 칸 수를 신호마다 보내고, 지시문이 맵 점검 절을 가리킨다', async () => {
      상태.맵목표 = 맵목표();
      await 실행({
        탐색: async (ai) => {
          ai.할당();
          expect(걷기(ai.o.자료, 1)).toBe('1134');
          await ai.적기('의심', 의심값('끼임', { pos: [1.5, 0.5] }));
          await 잠깐();
        },
      });
      expect(띄운[0]!.글).toContain('지침의 8 을 먼저 읽고');
      expect(띄운[0]!.글).toContain('맵 키는 "stage:A" 그대로');
      const 도중 = 보낸.get(1)!.find((b) => b.held && b.map !== undefined)!;
      expect(도중).toMatchObject({ map: { ...이전, cells: '1134' }, notTried: [] });
      expect(마지막()).toMatchObject({
        status: 'DONE', map: { ...이전, cells: '1134' }, findings: [{ pos: [1.5, 0.5] }], notTried: [{ text: '걷지 못한 칸 1칸', why: '탐색이 종료될 때까지 걷지 못했습니다' }],
        tried: [{ text: '맵을 걸었다. 갈 수 있는 칸 4칸 가운데 2칸을 걸었다. 이번 탐색에서 걸은 것은 1칸이고 나머지는 이전 점검에서 걸었다. 세 번 걸어도 닿지 못한 칸은 1칸이다', count: 1 }],
      });
    });

    it('상태 파일이 망가지면 맵만 빼고, 해 본 것과 결함 의심은 보낸다', async () => {
      상태.맵목표 = 맵목표();
      await 실행({
        탐색: async (ai) => {
          ai.할당();
          걷기(ai.o.자료, 1);
          await ai.적기('시도', { text: '모서리로 다시 갔다', count: 2, learned: '끼었다' });
          await ai.적기('의심', 의심값('끼임'));
          writeFileSync(join(ai.o.자료, 'xt', 'map-state.json'), '{"map":{"origin":[0,0],"size":[4,1],"cell":1,"cells":"9999"}}');
          await 잠깐();
        },
      });
      expect(마지막()).toMatchObject({ status: 'DONE', tried: [{ text: '모서리로 다시 갔다 (알게 된 것: 끼었다)', count: 2 }], findings: [{ title: '끼임 제목' }] });
      expect(마지막()).not.toHaveProperty('map');
    });

    it('걸을 칸이 남아 있으면 "없음" 다섯 번으로 종료하지 않고, 다 걸은 뒤에는 종료한다', async () => {
      상태.맵목표 = 맵목표();
      상태.목표수 = 2;
      let 번 = 0;
      await 실행({
        탐색: async (ai) => {
          ai.할당();
          if ((번 += 1) === 1) {
            expect(await 없음다섯(ai.적기)).toBe(false);
            // 다 걸은 순간에도 바로 종료하지 않는다. 이상한 자리를 다시 가 봐야 한다
            걷기(ai.o.자료, 1, 2);
            expect(await ai.적기('시도', { text: '이상한 자리에 다시 갔다', count: 1, learned: '없음' })).not.toContain('종료');
            return void (await 잠깐(200));
          }
          걷기(ai.o.자료, 1, 2);
          expect(await 없음다섯(ai.적기)).toBe(true);
          await ai.끊길때까지();
        },
      }, {}, { 그만유예_ms: 60 });
      expect([마지막(1).endReason, 마지막(2).endReason]).toEqual(['AI', 'NO_PROGRESS']);
    });

    it('빌드가 다르면 이전 점검의 칸을 넘기지 않는다', async () => {
      상태.맵목표 = 맵목표({ buildNo: '0.9', map: 이전 });
      await 실행({ 탐색: async (ai) => { ai.할당(); expect(맵상태열기(ai.o.자료, 'stage:A')).toContain('맵 훑기 파일이 없다'); } });
      expect(마지막()).toMatchObject({ status: 'DONE', tried: [] });
      expect(마지막()).not.toHaveProperty('map');
    });
  });

  it('Claude 한도에 걸리면 STOPPED LIMIT 로 닫고 다음 목표를 시작하지 않는다', async () => {
    상태.목표수 = 2;
    await 실행({ 탐색: async (ai) => { ai.할당(); return { 코드: 1, 낸것: JSON.stringify({ type: 'result', result: "You've hit your session limit · resets 3am", session_id: 'talk-1' }) }; } });
    expect(끝).toEqual([{ status: 'STOPPED', stopReason: 'LIMIT' }]);
    expect([마지막(1).endReason, 보낸.get(2)]).toEqual(['LIMIT', undefined]);
  });

  it('이전 에이전트가 남긴 탐색 폴더는 켤 때 훑기가 삭제한다', async () => {
    const 남은 = join(곳.판.바탕, 'author-9', 'author-1');
    mkdirSync(남은, { recursive: true, mode: 0o700 });
    await 보관훑기(곳.판.바탕, 관리.주소, 't', null);
    expect(existsSync(dirname(남은))).toBe(false);
  });
});

describe('사용량만', () => {
  const 턴 = JSON.stringify({ type: 'assistant', message: { id: 'a', model: 'opus', usage: { input_tokens: 7, output_tokens: 3, cache_read_input_tokens: 100 } } });
  it.each([['완료한 세션', `${턴}\n${JSON.stringify({ type: 'result', total_cost_usd: 0.5, usage: { input_tokens: 9, output_tokens: 4 } })}`, false], ['일부러 끊은 세션', 턴, true], ['끊긴 세션', 턴, false]])('%s 의 집계는 줄여도 같다', (_, 낸것, 일부러) => {
    const 줄인 = 흐름풀기(사용량만(낸것, 일부러)).사용량;
    const 원래 = 흐름풀기(낸것).사용량;
    expect(줄인).toEqual({ ...원래, partial: 원래.partial && !일부러 });
    expect(흐름더하기({ 글: '', 사용량: 줄인 }, { 글: '', 사용량: 줄인 }).사용량.output).toBe(원래.output * 2);
  });
});
