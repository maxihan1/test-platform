// 웨이브 넘기기 명령 검사 — 인자 읽기 · 열림 조건(맵마다 끝 웨이브까지 한 번) · 치트 표시 · call 이 단계마다 나가고 값 파일에 진행만이 붙는지 · 끝 웨이브에서 그치는지 (게임 정보 먼저 쌓기)
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Command, Link } from 'control-cli';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { 실행, 열림조건, 치트표시 } from './authoring-game-info.js';
import { 멈춤표시읽기 } from './authoring-game-freeze.js';
import { 깃발읽기 } from './authoring-game-info-args.js';
import type { 판기록 } from './authoring-learn-check.js';

const 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들.splice(0)) rmSync(d, { recursive: true, force: true });
  vi.restoreAllMocks();
});

const 줄 = (key: string, data: object) => ({ kind: 'STAGE', key, name: key, line: '', learned: { text: 'ㄱ', belief: 'SEEN', data } });
const 곳줄 = (key: string, 덧: object = {}) => 줄(key, { 상태: '가봄', 장면: 'S', 결과: { 주소: 'ResultText', 깸: '승 리', 짐: '패 배' }, 끝웨이브: { 수: 3, 출처: '빌드 데이터' }, ...덧 });
const 계획줄 = { kind: 'TRIAL', key: 'trial:둘째', name: 't', line: '', learned: { text: 'ㄱ', belief: 'SEEN', data: { 곳: 'stage:둘째' } } };
const 판끝 = (n: number, 글: string): 판기록 => ({
  이름: `20261127${String(n).padStart(9, '0')}-판`,
  값기록: { 계획: 'trial:둘째', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] },
  끝글: [{ 주소: 'ResultText', 경로: '/Canvas/ResultText', 글 }],
});
const 판들 = (수: number, 글 = '패 배'): 판기록[] => Array.from({ length: 수 }, (_, i) => 판끝(i + 1, 글));
const 웨 = ['--wave', '/M|M.CurWave'];

describe('깃발읽기', () => {
  it('자료 폴더 · 곳 · call 여럿 · 단계 · 대기를 읽는다', () => {
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/MonsterSpawner|MonsterSpawner.ClearLiveMonsters', '--call', '/MonsterSpawner|MonsterSpawner.SkipWave', '--wave', '/MonsterSpawner|MonsterSpawner.CurWave.Value', '--watch', '지킬것=/Base|BaseHP.HP.Value', '--steps', '6', '--wait', '4'])).toEqual({
      자료: '/자료',
      곳: 'stage:둘째',
      부름들: [{ 주소: '/MonsterSpawner', 메서드: 'MonsterSpawner.ClearLiveMonsters' }, { 주소: '/MonsterSpawner', 메서드: 'MonsterSpawner.SkipWave' }],
      웨이브: { 주소: '/MonsterSpawner', 칸: 'MonsterSpawner.CurWave.Value' },
      볼것: [{ 이름: '지킬것', 주소: '/Base', 칸: 'BaseHP.HP.Value' }],
      단계: 6,
      대기초: 4,
    });
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '//*[@id=1] | //*[@id=2]|A.B'])).toMatchObject({ 부름들: [{ 주소: '//*[@id=1] | //*[@id=2]', 메서드: 'A.B' }], 볼것: [], 단계: 10, 대기초: 3 });
  });

  it('--call 은 쉼표로 나눈 인자도 받는다 — 주소에 |가 있어도, 인자가 1.5 꼴이어도 메서드로 안 읽는다', () => {
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/M|M.CheatSpawnFinalBoss|1'])).toMatchObject({ 부름들: [{ 주소: '/M', 메서드: 'M.CheatSpawnFinalBoss', 인자: ['1'] }] });
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '//*[@id=1] | //*[@id=2]|A.B|1.5, "x" ,true'])).toMatchObject({ 부름들: [{ 주소: '//*[@id=1] | //*[@id=2]', 메서드: 'A.B', 인자: ['1.5', 'x', 'true'] }] });
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/M|M.Skip|'])).toMatchObject({ 부름들: [{ 주소: '/M', 메서드: 'M.Skip' }] });
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/M|M.Spawn|Boss.Final'])).toMatchObject({ 부름들: [{ 주소: '/M', 메서드: 'M.Spawn', 인자: ['Boss.Final'] }] });
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/a|b/M|M.Skip'])).toMatchObject({ 부름들: [{ 주소: '/a|b/M', 메서드: 'M.Skip' }] });
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/M|M.없는꼴|1,2'])).not.toBeTypeOf('string');
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/M|메서드만|1'])).toContain('--call');
    expect(깃발읽기(['/자료', 'stage:둘째', ...웨, '--call', '/M|Skip|1'])).toContain('--call');
  });

  it('틀린 인자는 까닭 글을 돌려준다', () => {
    const 틀림 = (인자: string[]): string => {
      const r = 깃발읽기(인자);
      expect(typeof r).toBe('string');
      return r as string;
    };
    expect(틀림(['/자료', '곳', ...웨])).toContain('--call');
    expect(틀림(['/자료', '곳', ...웨, '--call', '주소만'])).toContain('--call');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|메서드만'])).toContain('--call');
    expect(틀림(['/자료', '곳', '--call', '/a|B.c'])).toContain('--wave 를 준다');
    expect(틀림(['/자료', '곳', '--call', '/a|B.c', '--wave', '칸만'])).toContain('--wave 는');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', '--watch', '/Base|H.P'])).toContain('--watch');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', '--watch', ' =/Base|H.P'])).toContain('--watch');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', '--watch', 'hp=/A|H.P', '--watch', 'hp=/B|H.P'])).toContain('겹치지 않게');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', ...Array.from({ length: 6 }, (_, i) => ['--watch', `v${i}=/a|B.c`]).flat()])).toContain('5개까지');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', '--steps', '0'])).toContain('--steps');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', '--steps', 'x'])).toContain('자연수');
    expect(틀림(['/자료', '곳', ...웨, '--call', '/a|B.c', '--wait', '61'])).toContain('--wait');
    expect(틀림(['/자료', ...웨, '--call', '/a|B.c'])).toContain('곳 열쇠');
  });
});

describe('열림조건', () => {
  const 줄들 = [곳줄('stage:둘째'), 계획줄, 줄('stage:메뉴', { 상태: '가봄' }), 곳줄('stage:셋째', { 정보못모음: '넘기는 함수가 없다' })] as never;
  const 모음 = (끝까지: boolean) => ({ 이름: '20261126070000000-정보모으기', 값: { 정보모으기: { 곳: 'stage:둘째', 단계: 2, ...(끝까지 ? { 끝까지: true } : {}) } }, 치트: true as const });

  it('끝까지 넘겼거나 깬 맵이라도 그 장면의 출현기 값 파일(<종류>@<장면>)이 없으면 넘기지 않고 펼치기만 연다', () => {
    const 없음 = (): boolean => false;
    const 있음 = (장면: string): boolean => 장면 === 'S';
    expect(열림조건(줄들, [모음(true)], 'stage:둘째', 없음)).toEqual({ 열림: true, 끝웨이브: 3, 펼치기만: true, 장면: 'S' });
    expect(열림조건(줄들, [...판들(1), 판끝(99, '승 리')], 'stage:둘째', 없음)).toEqual({ 열림: true, 끝웨이브: 3, 펼치기만: true, 장면: 'S' });
    expect(열림조건(줄들, [모음(true)], 'stage:둘째', 있음)).toMatchObject({ 열림: false });
    expect(열림조건(줄들, [], 'stage:둘째', 없음)).toEqual({ 열림: true, 끝웨이브: 3 });
  });

  it('판을 한 번도 안 해 봤어도 끝 웨이브가 적힌 곳은 연다 — 판이 져서 끝에 못 닿았으면 다시 연다', () => {
    expect(열림조건(줄들, [], 'stage:둘째')).toEqual({ 열림: true, 끝웨이브: 3 });
    expect(열림조건(줄들, [...판들(2), 모음(false)], 'stage:둘째')).toEqual({ 열림: true, 끝웨이브: 3 });
  });

  it('끝 웨이브까지 넘긴 곳 · 이미 깬 곳 · 못 넘기는 이유를 적은 곳은 안 연다', () => {
    expect(열림조건(줄들, [모음(true)], 'stage:둘째')).toEqual({ 열림: false, 까닭: expect.stringContaining('맵마다 한 번') });
    expect(열림조건(줄들, [...판들(1), 판끝(99, '승 리')], 'stage:둘째')).toEqual({ 열림: false, 까닭: expect.stringContaining('이미 깼다') });
    expect(열림조건(줄들, [], 'stage:셋째')).toEqual({ 열림: false, 까닭: expect.stringContaining('정보못모음') });
  });

  it('끝 웨이브를 안 적은 곳 · 갈 곳이 아닌 열쇠는 안 연다', () => {
    expect(열림조건(줄들, [], 'stage:메뉴')).toEqual({ 열림: false, 까닭: expect.stringContaining('data.끝웨이브') });
    expect(열림조건(줄들, [], 'trial:둘째')).toEqual({ 열림: false, 까닭: expect.stringContaining('STAGE') });
    expect(열림조건(줄들, [], 'stage:없는곳')).toMatchObject({ 열림: false });
  });
});

describe('치트 표시', () => {
  it('쓴 call 을 주소|메서드 글로 적는다', () => {
    expect(치트표시([{ 주소: '/M', 메서드: 'M.Skip' }])).toEqual({ 치트: true, call: ['/M|M.Skip'] });
  });
});

describe('실행', () => {
  const 자료만들기 = (판수: number, 곳덧: object = {}): { 자료: string; 트리: string } => {
    const 뿌리 = mkdtempSync(join(tmpdir(), 'game-info-'));
    폴더들.push(뿌리);
    const 자료 = join(뿌리, 'data');
    const 트리 = join(뿌리, 'tree');
    mkdirSync(join(자료, 'game-play'), { recursive: true });
    mkdirSync(join(트리, '.control-cli'), { recursive: true });
    writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
    const 지도 = [곳줄('stage:둘째', 곳덧), 계획줄].map((x) => `- ${x.key} · ${x.name} · 배움 ${JSON.stringify(x.learned)}`);
    writeFileSync(join(자료, 'game-map.txt'), ['# 게임 지도', '', '## STAGE (STAGE) — 1개', 지도[0]!, '', '## TRIAL (TRIAL) — 1개', 지도[1]!].join('\n'));
    for (const 판 of 판들(판수)) writeFileSync(join(자료, 'game-play', `${판.이름}.json`), JSON.stringify({ 함수: '판', 값기록: 판.값기록, 끝글: 판.끝글 }));
    return { 자료, 트리 };
  };

  const 가짜 = (명령: Command[], 부르면: (c: Record<string, unknown>) => unknown): Link =>
    (async (c: Command) => {
      const cmd = c as unknown as Record<string, unknown>;
      명령.push(c);
      return 부르면(cmd);
    }) as unknown as Link;

  it('끝 웨이브를 안 적은 곳이면 안 열고 call 도 안 보낸다', async () => {
    const { 자료, 트리 } = 자료만들기(0, { 끝웨이브: undefined });
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 명령: Command[] = [];
    expect(await 실행([자료, 'stage:둘째', ...웨, '--call', '/M|M.Skip'], 트리, {}, 가짜(명령, () => ({ ok: true })))).toBe(2);
    expect(명령).toEqual([]);
    expect(String(오류.mock.calls[0]?.[0])).toContain('안 연다');
  });

  it('열리면 단계마다 call 을 차례로 보내고, 나온 종류를 값 파일로 남기며 값 파일에는 진행만 · 기록에는 치트 표시를 붙인다', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 명령: Command[] = [];
    let 목록 = 0;
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'find-all') {
        if (c.inactive !== true) 목록 += 1;
        return { ok: true, found: [{ path: '/Stage' }, { path: '/Enemies' }, ...(목록 > 1 ? [{ path: '/Enemies/Ghost(Clone)', id: '7' }] : [])] };
      }
      if (c.cmd === 'scenes') return { ok: true, active: 'S', loaded: [], loads: 0, unloads: 0 };
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 1 };
      if (c.cmd === 'components') return { ok: true, components: [{ name: 'Ghost', type: 'Game.Ghost' }] };
      if (c.cmd === 'members') return { ok: true, fields: [{ name: 'Hp', type: 'Int32', value: 30 }], properties: [], methods: [] };
      if (c.cmd === 'get') return { ok: true, value: 1 };
      return { ok: true, value: null };
    });
    expect(await 실행([자료, 'stage:둘째', ...웨, '--call', '/M|M.Clear', '--call', '/M|M.Skip|3,x', '--steps', '2', '--wait', '1'], 트리, {}, 길)).toBe(0);
    const 보냄 = (명령 as unknown as Record<string, unknown>[]).filter((c) => c.cmd === 'call').map((c) => `${c.target}|${c.method}|${(c.args as string[]).join(',')}`);
    expect(보냄).toEqual(['/M|M.Clear|', '/M|M.Skip|3,x', '/M|M.Clear|', '/M|M.Skip|3,x']);
    const 파일 = JSON.parse(readFileSync(join(자료, 'game-props', 'Ghost.json'), 'utf8')) as Record<string, unknown>;
    expect(파일).toMatchObject({ 종류: 'Ghost', 출처: '실행 중', 진행만: true, call: ['/M|M.Clear', '/M|M.Skip|3,x'], 칸: { 'Ghost.Hp': 30 } });
    const 기록 = readFileSync(join(자료, 'game-play', readdirSync(join(자료, 'game-play')).find((x) => x.endsWith('-정보모으기.json'))!), 'utf8');
    expect(JSON.parse(기록)).toMatchObject({ 함수: '정보모으기', 치트: true, call: ['/M|M.Clear', '/M|M.Skip|3,x'], 곳: 'stage:둘째', 값: { 정보모으기: { 끝웨이브: 3, 돈단계: 2 } } });
    expect(JSON.parse(기록).값.정보모으기.끝까지).toBeUndefined();
    expect(JSON.parse(readFileSync(join(자료, 'game-cheat.json'), 'utf8'))).toMatchObject({ 장면: 'S' });
  }, 15_000);

  it('웨이브가 끝 웨이브에 닿으면 그치고 끝까지 표시를 남긴다 — 단계마다 웨이브와 지켜볼 값을 적는다. 그 뒤로는 안 연다', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const 명령: Command[] = [];
    let 웨이브 = 0;
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'call' && c.method === 'M.Skip') 웨이브 += 1;
      if (c.cmd === 'get' && c.prop === 'M.CurWave') return { ok: true, value: 웨이브 };
      if (c.cmd === 'get') return { ok: true, value: 100 - 웨이브 * 10 };
      if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }] };
      if (c.cmd === 'scenes') return { ok: true, active: 'S', loaded: [], loads: 0, unloads: 0 };
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 1 };
      return { ok: true };
    });
    const 인자 = [자료, 'stage:둘째', ...웨, '--watch', '지킬것=/Base|Base.HP', '--call', '/M|M.Skip', '--steps', '10', '--wait', '1'];
    expect(await 실행(인자, 트리, {}, 길)).toBe(0);
    expect((명령 as unknown as Record<string, unknown>[]).filter((c) => c.cmd === 'call')).toHaveLength(3);
    const 기록 = JSON.parse(readFileSync(join(자료, 'game-play', readdirSync(join(자료, 'game-play')).find((x) => x.endsWith('-정보모으기.json'))!), 'utf8')) as { 값: { 정보모으기: { 끝까지?: true; 때: { 웨이브: number; 값: Record<string, number> }[] } } };
    expect(기록.값.정보모으기.끝까지).toBe(true);
    expect(기록.값.정보모으기.때.map((x) => [x.웨이브, x.값.지킬것])).toEqual([[1, 90], [2, 80], [3, 70]]);
    expect(await 실행(인자, 트리, {}, 길)).toBe(2);
  }, 20_000);

  describe('판이 끝났으면 멈추고 3 — 16120 은 세계수 -4 · 맵 밖(웨이브 못 읽음)에서 일곱 번을 더 넘겼다', () => {
    const 판 = (웨이브: () => number | null, 체력: () => number | null, 명령: Command[], 장면: () => string = () => 'S') =>
      가짜(명령, (c) => {
        if (c.cmd === 'get' && c.prop === 'M.CurWave') return { ok: true, value: 웨이브() };
        if (c.cmd === 'get') return { ok: true, value: 체력() };
        if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }] };
        if (c.cmd === 'scenes') return { ok: true, active: 장면(), loaded: [], loads: 0, unloads: 0 };
        if (c.cmd === 'timescale-get') return { ok: true, timeScale: 1 };
        return { ok: true };
      });
    const 인자 = (자료: string) => [자료, 'stage:둘째', ...웨, '--watch', '지킬것=/Base|Base.HP', '--call', '/M|M.Skip', '--steps', '10', '--wait', '1'];
    const 보낸수 = (명령: Command[]) => (명령 as unknown as Record<string, unknown>[]).filter((c) => c.cmd === 'call').length;

    it.each([
      ['웨이브를 못 읽으면(맵 밖이거나 --wave 자리가 틀림) 2', (): number | null => null, (): number | null => 50, 2, '--wave 자리'],
      ['지킬 값이 0 이하이면(이미 짐) 3', (): number | null => 0, (): number | null => -4, 3, '판이 끝났다'],
    ])('시작할 때 %s 이고 call 을 안 보낸다', async (_, 웨이브, 체력, 코드, 글) => {
      const { 자료, 트리 } = 자료만들기(0);
      const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
      const 명령: Command[] = [];
      expect(await 실행(인자(자료), 트리, {}, 판(웨이브, 체력, 명령))).toBe(코드);
      expect(보낸수(명령)).toBe(0);
      expect(String(오류.mock.calls.at(-1)?.[0])).toContain(글);
    });

    it('도중에 지킬 값이 0 이하 · 웨이브를 두 번 연달아 못 읽음 · 장면이 바뀜이면 그 단계에서 3 으로 그치고 끝까지를 안 단다. 한 번 못 읽은 것으로는 안 그친다', async () => {
      const 경우 = [
        { 끝: '체력', 보냄: 3, 코드: 3, 글: '3웨이브까지 넘겨' },
        { 끝: '맵 밖', 보냄: 3, 코드: 3, 글: '1웨이브까지 넘겨' },
        { 끝: '장면', 보냄: 2, 코드: 3, 글: '장면이 바뀌었다' },
        { 끝: '한 번', 보냄: 3, 코드: 0, 글: null },
      ] as const;
      for (const x of 경우) {
        const { 자료, 트리 } = 자료만들기(0);
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const 명령: Command[] = [];
        let w = 0;
        const 웨이브 = (): number | null => ((x.끝 === '맵 밖' && w >= 2) || (x.끝 === '한 번' && w === 2) ? null : w);
        const 길 = 판(웨이브, () => (x.끝 === '체력' && w >= 3 ? -2 : 50), 명령, () => (x.끝 === '장면' && w >= 2 ? 'Menu' : 'S'));
        const 원래 = 길 as unknown as (c: Command) => Promise<unknown>;
        const 넘김 = (async (c: Command) => {
          if ((c as unknown as Record<string, unknown>).cmd === 'call') w += 1;
          return 원래(c);
        }) as unknown as Link;
        expect(await 실행(인자(자료), 트리, {}, 넘김), x.끝).toBe(x.코드);
        expect(보낸수(명령), x.끝).toBe(x.보냄);
        const 기록 = JSON.parse(readFileSync(join(자료, 'game-play', readdirSync(join(자료, 'game-play')).find((y) => y.endsWith('-정보모으기.json'))!), 'utf8')) as { 값: { 정보모으기: { 끝까지?: true; 멈춤?: string } } };
        if (x.글 === null) expect(기록.값.정보모으기.끝까지).toBe(true);
        else {
          expect(기록.값.정보모으기.끝까지, x.끝).toBeUndefined();
          expect(기록.값.정보모으기.멈춤, x.끝).toContain(x.글);
        }
      }
    }, 60_000);
  });

  it('넘기기 전에 시간을 멈춘 채 풀에 꺼진 종류를 펼치고, 풀어서 넘긴다', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 명령: Command[] = [];
    let 배율 = 1;
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 배율 };
      if (c.cmd === 'timescale-set') return ((배율 = c.scale as number), { ok: true });
      if (c.cmd === 'get') return { ok: true, value: 1 };
      if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }, { path: '/Pool' }, ...(c.inactive === true ? [{ path: '/Pool/Boss(Clone)', id: '9', active: false }] : [])] };
      if (c.cmd === 'scenes') return { ok: true, active: 'S', loaded: [], loads: 0, unloads: 0 };
      if (c.cmd === 'components') return { ok: true, components: [{ name: 'Boss', type: 'Game.Boss' }] };
      if (c.cmd === 'members') return { ok: true, fields: [{ name: 'Hp', type: 'Int32', value: 900 }], properties: [], methods: [] };
      return { ok: true };
    });
    expect(await 실행([자료, 'stage:둘째', ...웨, '--call', '/M|M.Skip', '--steps', '1', '--wait', '1'], 트리, {}, 길)).toBe(0);
    const 차례 = (명령 as unknown as Record<string, unknown>[]).map((c) => (c.cmd === 'timescale-set' ? `배율${c.scale}` : c.cmd === 'components' ? `펼침${c.target}` : String(c.cmd))).filter((x) => /^(배율|펼침|call$)/.test(x));
    expect(차례).toEqual(['배율0', '펼침//*[@id=9]', '배율1', 'call']);
    expect(JSON.parse(readFileSync(join(자료, 'game-props', 'Boss.json'), 'utf8'))).toMatchObject({ 진행만: true, 칸: { 'Boss.Hp': 900 } });
  }, 15_000);

  it('학습 세션이면 넘기기를 마친 뒤 게임을 멈춘 채 돌려주고 멈춤 표시에 넘기던 배율을 남긴다', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    writeFileSync(join(자료, 'game-learning.now'), '1');
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 명령: Command[] = [];
    let 배율 = 1;
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 배율 };
      if (c.cmd === 'timescale-set') return ((배율 = c.scale as number), { ok: true });
      if (c.cmd === 'get') return { ok: true, value: 1 };
      if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }] };
      if (c.cmd === 'scenes') return { ok: true, active: 'S', loaded: [], loads: 0, unloads: 0 };
      return { ok: true };
    });
    expect(await 실행([자료, 'stage:둘째', ...웨, '--call', '/M|M.Skip', '--steps', '1', '--wait', '1'], 트리, {}, 길)).toBe(0);
    expect(배율).toBe(0);
    expect(멈춤표시읽기(자료)?.배율).toBe(1);
    expect(찍힘.mock.calls.map((x) => String(x[0])).join('\n')).toContain('다음 도구가 부를 때 푼다');
  }, 15_000);

  it('학습 세션이라도 넘기다 장면이 바뀌어 판이 끝났으면 멈추지 않는다 · 메뉴 · 로딩이 게임 시간으로 기다린다', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    writeFileSync(join(자료, 'game-learning.now'), '1');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const 명령: Command[] = [];
    let 배율 = 1;
    let 보냄 = 0;
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 배율 };
      if (c.cmd === 'timescale-set') return ((배율 = c.scale as number), { ok: true });
      if (c.cmd === 'call') return ((보냄 += 1), { ok: true });
      if (c.cmd === 'get') return { ok: true, value: 1 };
      if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }] };
      if (c.cmd === 'scenes') return { ok: true, active: 보냄 > 0 ? 'Menu' : 'S', loaded: [], loads: 0, unloads: 0 };
      return { ok: true };
    });
    expect(await 실행([자료, 'stage:둘째', ...웨, '--call', '/M|M.Skip', '--steps', '3', '--wait', '1'], 트리, {}, 길)).toBe(3);
    expect(배율).toBe(1);
    expect(멈춤표시읽기(자료)).toBeNull();
  }, 15_000);

  it('끝까지 넘긴 맵이라도 출현기 값 파일이 그 장면에 없으면 넘기지 않고 멈춘 채 펼치기만 하고, 남기면 0 · 다음에는 안 연다', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    writeFileSync(join(자료, 'game-play', '20261129000000000-정보모으기.json'), JSON.stringify({ 함수: '정보모으기', 값: { 정보모으기: { 곳: 'stage:둘째', 단계: 3, 끝까지: true } }, 치트: true }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const 명령: Command[] = [];
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'get') return { ok: true, value: 3 };
      if (c.cmd === 'find') return c.target === '/M' ? { ok: true, found: true, path: '/Path3/M', id: '1' } : { ok: true, found: false };
      if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }, { path: '/Path3/M', id: '1' }] };
      if (c.cmd === 'scenes') return { ok: true, active: 'S', loaded: [], loads: 0, unloads: 0 };
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 1 };
      if (c.cmd === 'components') return { ok: true, components: [{ name: 'M', type: 'Game.M' }] };
      if (c.cmd === 'members') return { ok: true, fields: [{ name: 'Delay', type: 'Single', value: 4 }], properties: [], methods: [] };
      return { ok: true };
    });
    const 인자 = [자료, 'stage:둘째', ...웨, '--call', '/M|M.Skip', '--steps', '1', '--wait', '1'];
    expect(await 실행(인자, 트리, {}, 길)).toBe(0);
    expect((명령 as unknown as Record<string, unknown>[]).filter((c) => c.cmd === 'call')).toHaveLength(0);
    expect(readdirSync(join(자료, 'game-props'))).toContain('M@S.json');
    expect(await 실행(인자, 트리, {}, 길)).toBe(2);
  }, 20_000);

  it('call 이 거듭 안 먹히면 그치고 1', async () => {
    const { 자료, 트리 } = 자료만들기(0);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 명령: Command[] = [];
    const 길 = 가짜(명령, (c) => {
      if (c.cmd === 'call') throw new Error('그런 메서드가 없다');
      if (c.cmd === 'get') return { ok: true, value: 1 };
      if (c.cmd === 'find-all') return { ok: true, found: [{ path: '/Stage' }] };
      if (c.cmd === 'scenes') return { ok: true, active: 'S', loaded: [], loads: 0, unloads: 0 };
      if (c.cmd === 'timescale-get') return { ok: true, timeScale: 1 };
      return { ok: true };
    });
    expect(await 실행([자료, 'stage:둘째', ...웨, '--call', '/M|M.없음', '--steps', '10', '--wait', '1'], 트리, {}, 길)).toBe(1);
    expect((명령 as unknown as Record<string, unknown>[]).filter((c) => c.cmd === 'call')).toHaveLength(2);
    expect(JSON.parse(readFileSync(join(자료, 'game-cheat.json'), 'utf8'))).toMatchObject({ 장면: 'S' });
    // 하나도 안 먹혔으면 정보 모으기를 한 것으로 안 친다 — 다음 맵이 열리면 안 된다
    const 기록 = JSON.parse(readFileSync(join(자료, 'game-play', readdirSync(join(자료, 'game-play')).find((x) => x.endsWith('-정보모으기.json'))!), 'utf8')) as { 값: unknown };
    expect(기록.값).toMatchObject({ 정보모으기: { 단계: 0, 돈단계: 2 } });
  }, 15_000);
});
