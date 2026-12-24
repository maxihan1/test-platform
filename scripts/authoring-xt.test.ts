// 탐색적 테스트 기록 명령. 가짜 게임으로 그림 · 영상 위치 · 게임 오류를 붙이는지, 단계마다 받는 명령이 맞는지, 다섯 번 규칙과 상한의 답을 본다
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Link } from 'control-cli';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 번호환경, 단계환경, 실행 } from './authoring-xt.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { PNG만들기 } from './authoring-xt-png.js';
import { 모든파일 } from './authoring-xt.fixture.js';
import { 기록길, 기록폴더, 줄들읽기, 확인모으기 } from './authoring-xt-record.js';

const 그림 = PNG만들기({ 가로: 2, 세로: 2, 채널: 3, 값: Buffer.alloc(12, 9) });
const 비밀 = 'pw-secret-1';
const 의심 = (덮어: object = {}) => ({ title: '골드가 줄지 않는다', steps: ['상점을 연다', '물약을 산다'], look: '골드', expected: '10 줄어든다', actual: '그대로다', basis: 'INCONSISTENT', basisText: '다른 물건과 다르다', tries: 2, hits: 2, ...덮어 });

let 트리 = '';
let 자료 = '';
let 오류들: { seq: number; time: string; type: string; message: string; stack: string }[] = [];
let 부른: Record<string, unknown>[] = [];
const 게임: Link = async (cmd) => {
  const c = cmd as unknown as Record<string, unknown>;
  부른.push(c);
  if (c.cmd === 'screenshot') return { ok: true, png: 그림.toString('base64') } as never;
  if (c.cmd === 'errors') return { ok: true, last: 오류들.length, errors: 오류들.filter((e) => e.seq > Number(c.since ?? 0)) } as never;
  return { ok: true } as never;
};
const 오류 = (type: string, message: string) => 오류들.push({ seq: 오류들.length + 1, time: '12:00:00', type, message, stack: 'at Shop.Buy()' });
const 적기 = (단계: string, 명령: string, 값: unknown, 덮어: NodeJS.ProcessEnv = {}) =>
  실행([명령, typeof 값 === 'string' ? 값 : JSON.stringify(값)], 트리, { [게임자료환경]: 자료, [단계환경]: 단계, PLATFORM_ADMIN_KEY: JSON.stringify({ value: `Bearer ${비밀}` }), ...덮어 }, 게임);
const 줄들 = () => 줄들읽기(자료, []);

beforeEach(() => {
  [트리, 자료, 오류들, 부른] = [mkdtempSync(join(tmpdir(), 'xt-tree-')), mkdtempSync(join(tmpdir(), 'xt-data-')), [], []];
  mkdirSync(join(자료, 기록폴더));
  mkdirSync(join(트리, '.control-cli'));
  writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1');
  writeFileSync(join(트리, '.control-cli', 'held-session'), 'rec-1');
  const 잡은때 = new Date(Date.now() - 754_000);
  utimesSync(join(트리, '.control-cli', 'held-session'), 잡은때, 잡은때);
});
afterEach(() => [트리, 자료].forEach((d) => rmSync(d, { recursive: true, force: true })));

describe('탐색 단계', () => {
  it('결함 의심에 화면 PNG · 영상 위치 · 그사이 게임 오류를 붙이고 비밀값을 가린다', async () => {
    오류('Exception', '의심을 해 보기 전의 오류');
    await 적기('탐색', '시도', { text: '다른 것', count: 1, learned: '있다' });
    오류('Error', '예외가 아닌 오류');
    오류('Exception', `NullReference ${비밀}`);
    await 적기('탐색', '시도', { text: '물약을 샀다', count: 2, learned: '있다' });
    const r = await 적기('탐색', '의심', 의심({ actual: `키 ${비밀} 가 보인다` }));
    expect(r.코드).toBe(0);
    expect(r.글).toContain('결함 의심 1번 저장');
    const x = 줄들().at(-1)!;
    if (x.t !== '의심') throw new Error('의심 줄이 아니다');
    expect(x.video).toEqual({ session: 'rec-1', at: expect.closeTo(754, 0) });
    // 시도를 의심보다 먼저 적으므로, 그 시도에서 난 오류까지 거슬러 붙인다
    expect(x.errors).toContain('NullReference');
    expect(x.errors).not.toMatch(/해 보기 전의 오류|예외가 아닌/);
    const 남은 = 모든파일(자료);
    expect(남은.find((f) => f.길 === join(자료, 기록폴더, x.그림!))?.글.slice(1, 4)).toBe('PNG');
    expect(부른.filter((c) => c.cmd === 'screenshot')).toEqual([expect.objectContaining({ format: 'png' })]);
    expect(남은.some((f) => f.글.includes('물약을 샀다'))).toBe(true);
    expect(JSON.stringify(남은) + r.글).not.toContain(비밀);
  });

  it('조작 도우미가 방금 완료되었으면 그때를 영상 위치로 쓴다', async () => {
    mkdirSync(join(자료, 'game-play'));
    writeFileSync(join(자료, 'game-play', 'a.json'), '{}');
    const 때 = new Date(Date.now() - 60_000);
    utimesSync(join(자료, 'game-play', 'a.json'), 때, 때);
    await 적기('탐색', '의심', 의심());
    expect(줄들().at(-1)).toMatchObject({ video: { at: expect.closeTo(694, 0) } });
  });

  it('게임이 답하지 않거나 할당한 PC 가 없어도 글은 저장하고 그림이 없다고 답한다', async () => {
    rmSync(join(트리, '.control-cli'), { recursive: true });
    const r = await 적기('탐색', '의심', 의심());
    expect([r.코드, r.글]).toEqual([0, expect.stringContaining('그림 없이 저장했다')]);
    // 오류를 읽지 못한 것이 "오류 없음"으로 보이면 안 된다
    expect(줄들()).toEqual([expect.objectContaining({ 그림: null, video: null, errors: '게임 오류를 읽지 못했습니다' })]);
  });

  it('그사이 게임을 다시 켜 오류 번호가 1 부터 다시 시작해도 이번 오류를 빠뜨리지 않는다', async () => {
    오류('Exception', '다시 켜기 전 하나');
    오류('Exception', '다시 켜기 전 둘');
    await 적기('탐색', '시도', { text: '앞의 것', count: 1, learned: '있다' });
    오류들 = [];
    for (const 글 of ['다시 켠 뒤 하나', '다시 켠 뒤 둘']) 오류들.push({ seq: 오류들.length + 1, time: '12:09:00', type: 'Exception', message: 글, stack: '' });
    await 적기('탐색', '시도', { text: '물약을 샀다', count: 2, learned: '있다' });
    await 적기('탐색', '의심', 의심());
    const x = 줄들().at(-1)!;
    expect(x.t === '의심' && x.errors).toMatch(/다시 켠 뒤 하나[\s\S]*다시 켠 뒤 둘/);
  });

  it('받지 않으면 이유를 답하고 파일에 남기지 않는다', async () => {
    expect((await 적기('탐색', '의심', 의심({ hits: 1 }))).글).toContain('한 번 더 해 본다');
    expect((await 적기('탐색', '의심', '{깨진 JSON')).코드).toBe(1);
    expect((await 적기('탐색', '비교', { seq: 1, n: 1, same: true })).글).toContain('지금(탐색)은');
    expect(줄들()).toEqual([]);
  });

  it('길면 자르고 잘랐다고 답한다', async () => {
    const r = await 적기('탐색', '못해본것', { text: '가'.repeat(600), why: '이유' });
    expect(r.글).toContain('길어서 잘랐다: text 500자까지');
  });

  it('"없음" 다섯 번째에 목표를 종료하라고 답하고, 그 뒤 시도는 받지 않는다', async () => {
    const 답들 = [];
    for (let i = 0; i < 6; i += 1) 답들.push(await 적기('탐색', '시도', { text: `${String(i)}`, count: 1, learned: '없음' }));
    expect(답들.map((r) => [r.코드, r.글.includes('이 목표를 종료한다')])).toEqual([...Array<[number, boolean]>(4).fill([0, false]), [0, true], [1, true]]);
    expect(줄들()).toHaveLength(5);
  });

  it('결함 의심은 10건까지다', async () => {
    writeFileSync(기록길(자료), `${JSON.stringify({ t: '의심', ...의심() })}\n`.repeat(10));
    expect(await 적기('탐색', '의심', 의심())).toEqual({ 코드: 1, 글: expect.stringContaining('10건까지') });
  });
});

describe('재현 확인과 비교 단계', () => {
  const 맡은 = { [번호환경]: '1,3' };
  it('맡은 번호만 두 번까지 받고, 비교는 해 본 것만 받는다. 남은 것을 알려 준다', async () => {
    expect((await 적기('확인', '확인', { seq: 2, text: '가' }, 맡은)).글).toContain('지시문에 없는 번호');
    expect((await 적기('확인', '확인', { seq: 1, text: '골드 30' }, 맡은)).글).toContain('남은 번호: 1 · 3');
    await 적기('확인', '확인', { seq: 1, text: '골드 20' }, 맡은);
    expect((await 적기('확인', '확인', { seq: 1, text: '또' }, 맡은)).글).toContain('이미 두 번');
    await 적기('확인', '확인', { seq: 3, text: '물약 1' }, 맡은);
    expect((await 적기('비교', '비교', { seq: 3, n: 2, same: true }, 맡은)).글).toContain('1번만 해 봤다');
    expect((await 적기('비교', '비교', { seq: 1, n: 1, same: true }, 맡은)).글).toContain('남은 것: 1번의 2번째 · 3번의 1번째');
    await 적기('비교', '비교', { seq: 1, n: 2, same: false }, 맡은);
    expect((await 적기('비교', '비교', { seq: 3, n: 1, same: false }, 맡은)).글).toContain('모두 저장');
    expect(확인모으기(줄들(), 1)).toEqual([
      { text: '골드 30', same: true, video: { session: 'rec-1', at: expect.any(Number) }, 그림: expect.stringMatching(/\.png$/) }, { text: '골드 20', same: false, video: expect.anything(), 그림: expect.anything() },
    ]);
  });
  it('마무리에는 시도와 의심을 받지 않는다. PC 를 반납한 뒤다', async () => {
    for (const [명령, 값] of [['시도', { text: '가', count: 1, learned: '나' }], ['의심', 의심()]] as const) expect((await 적기('마무리', 명령, 값)).코드).toBe(1);
    expect((await 적기('마무리', '질문', { text: '의도한 것인가요?' })).코드).toBe(0);
    expect(부른).toEqual([]);
  });
});
