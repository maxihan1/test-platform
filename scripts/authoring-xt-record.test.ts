// 탐색적 테스트 기록의 형태. 비밀값 가리기 · 자르기 · 다섯 번 규칙 · 재현 판정을 보고, 꽉 채운 기록을 서버 검사가 받는지 본다
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 기록모양 } from '../apps/admin/src/explore/record.js';
import { PNG만들기, PNG인가, PNG줄이기 } from './authoring-xt-png.js';
import { type 종류, type 줄, 기록길, 기록폴더, 모으기, 상한, 없음인가, 재현판정, 줄들읽기, 줄만들기, 확인모으기 } from './authoring-xt-record.js';

const 의심입력 = (덮어: object = {}) => ({
  title: '골드가 줄지 않는다', steps: ['상점을 연다', '물약을 산다'], look: '골드와 물약 수', expected: '골드가 10 줄어든다', actual: '골드가 그대로다', basis: 'INCONSISTENT', basisText: '다른 물건은 줄어든다', tries: 3, hits: 2, ...덮어,
});
const 줄로 = (t: 종류, v: object, 비밀: string[] = []): 줄 => {
  const r = 줄만들기(t, v, 비밀);
  if ('이유' in r) throw new Error(r.이유);
  return r.줄;
};
const 이유 = (t: 종류, v: unknown): string => {
  const r = 줄만들기(t, v, []);
  return '이유' in r ? r.이유 : '';
};
const 시도 = (learned: string) => 줄로('시도', { text: '해 봤다', count: 1, learned });

let 자료 = '';
afterEach(() => 자료 !== '' && rmSync(자료, { recursive: true, force: true }));
const 쓰기 = (글: string): string => {
  자료 = mkdtempSync(join(tmpdir(), 'xt-'));
  mkdirSync(join(자료, 기록폴더));
  writeFileSync(기록길(자료), 글);
  return 자료;
};

describe('줄만들기', () => {
  it('결함 의심은 근거 · 절차 · 기대 결과 · 실제 결과가 비었거나 두 번보다 적게 봤으면 받지 않는다', () => {
    for (const 칸 of ['title', 'look', 'expected', 'actual', 'basisText']) expect(이유('의심', 의심입력({ [칸]: ' ' }))).toContain(칸);
    expect(이유('의심', 의심입력({ steps: [] }))).toContain('steps');
    expect(이유('의심', 의심입력({ basis: 'FEEL' }))).toContain('basis');
    expect(이유('의심', 의심입력({ tries: 3, hits: 1 }))).toContain('한 번 더');
    expect(이유('의심', 의심입력({ tries: 1, hits: 2 }))).toContain('tries');
    expect(이유('의심', 의심입력())).toBe('');
  });

  it('절차나 볼 것에 결과가 적혀 있으면 받지 않는다. 재현 확인 AI 가 미리 알게 된다', () => {
    expect(이유('의심', 의심입력({ look: '골드가 그대로다 인지 본다' }))).toContain('결과가 적혀 있다');
    expect(이유('의심', 의심입력({ steps: ['물약을 산다', '골드가 줄지 않는다'] }))).toContain('결과가 적혀 있다');
  });

  it('절차가 30줄을 넘으면 몇 줄씩 이어 붙인다. 결함이 나오는 마지막 동작이 빠지지 않는다', () => {
    const 동작들 = Array.from({ length: 45 }, (_, i) => `${'가'.repeat(40)} 동작 ${String(i + 1)}.`);
    const r = 줄만들기('의심', 의심입력({ steps: 동작들 }), []);
    if ('이유' in r || r.줄.t !== '의심') throw new Error('저장하지 않았다');
    expect(r.줄.steps.length).toBeLessThanOrEqual(30);
    expect(r.줄.steps.join(' → ')).toBe(동작들.join(' → '));
    expect(r.잘린.join()).toContain('steps 30줄');
  });

  it('시도의 두 글을 합쳐도 500자 안이고, 알게 된 것이 알림 없이 사라지지 않는다', () => {
    const r = 줄만들기('시도', { text: '가'.repeat(500), count: 1, learned: '나'.repeat(300) }, []);
    if ('이유' in r) throw new Error(r.이유);
    const 글 = 모으기([r.줄]).tried[0]!.text;
    expect([...글]).toHaveLength(500);
    expect(글).toContain('나'.repeat(200));
    expect(r.잘린).toHaveLength(2);
  });

  it('시도는 알게 된 것을 꼭 적는다', () => {
    expect(이유('시도', { text: '가', count: 1 })).toContain('없음');
    expect(이유('시도', { text: '가', count: 0, learned: '나' })).toContain('count');
    expect(['없음', '없다', '없음.', '없습니다'].every(없음인가)).toBe(true);
    expect(없음인가('없는 줄 알았는데 있다')).toBe(false);
  });

  it('비밀값을 가린 뒤에 자른다. 잘린 자리에 비밀값 앞부분이 남지 않는다', () => {
    const r = 줄만들기('질문', { text: `${'가'.repeat(495)}pw-secret-1 뒤` }, ['pw-secret-1']);
    expect(JSON.stringify(r)).not.toContain('pw-');
    expect(r).toMatchObject({ 잘린: ['text 500자'] });
    const 의심 = 줄로('의심', 의심입력({ steps: ['비밀번호 pw-secret-1 로 로그인'], actual: 'Bearer key-9 가 보인다', errors: 'NullReferenceException pw-secret-1' }), ['pw-secret-1', 'key-9']);
    expect(JSON.stringify(의심)).not.toMatch(/pw-secret-1|key-9/);
  });
});

describe('모으기', () => {
  it('더 알게 된 것이 없는 시도가 다섯 번 이어지면 그만이고, 결함 의심이나 알게 된 것이 끼면 다시 센다', () => {
    const 없음 = Array.from({ length: 4 }, () => 시도('없음'));
    expect(모으기([...없음, 시도('있다'), ...없음]).그만).toBe(false);
    expect(모으기([...없음, 줄로('의심', 의심입력()), ...없음]).그만).toBe(false);
    expect(모으기([...없음, 시도('없음')]).그만).toBe(true);
    expect(모으기([...없음, 시도('없음'), 시도('뒤늦게 알았다')]).그만).toBe(true);
    expect(모으기([시도('0.2초 먼저 된다'), 시도('없음')]).tried.map((x) => x.text)).toEqual(['해 봤다 (알게 된 것: 0.2초 먼저 된다)', '해 봤다']);
  });

  it('상한을 꽉 채우고 넘친 글을 넣어도 서버 검사가 그대로 받는다', () => {
    const 긴 = '🐱가'.repeat(5_000);
    const 줄들: 줄[] = [
      ...Array.from({ length: 상한.시도 + 5 }, () => 줄로('시도', { text: 긴, count: 1e9, learned: 긴 })),
      ...Array.from({ length: 상한.못해본것 + 5 }, () => 줄로('못해본것', { text: 긴, why: 긴 })),
      ...Array.from({ length: 상한.질문 + 5 }, () => 줄로('질문', { text: `\u0000\ud800${긴}` })),
      ...Array.from({ length: 상한.의심 + 5 }, () => 줄로('의심', 의심입력({
        title: `제목 ${긴}`, steps: Array.from({ length: 60 }, () => `단계 ${긴}`), look: `볼 것 ${긴}`, expected: `기대 ${긴}`, actual: `실제 ${긴}`, basisText: 긴, tries: 1e9, hits: 1e9,
        values: Array.from({ length: 30 }, () => ({ at: 긴, text: 긴 })), errors: 긴, pos: [1.5, -2], video: { session: 'a'.repeat(80), at: 1e9 },
      }))),
    ];
    const g = 모으기(줄들);
    const 재현 = { state: 'NOT_REPRODUCED', seen: [{ text: '가', same: false }], why: null, video: null };
    const 본문 = { status: 'DONE', endReason: 'TIME', device: 'pc-pc1', held: false, tried: g.tried, notTried: g.notTried, questions: g.questions, findings: g.findings.map(({ 그림: _그림, ...f }) => ({ ...f, repro: 재현 })) };
    const 답 = 기록모양.safeParse(본문);
    expect(답.error?.issues.slice(0, 3)).toBeUndefined();
    expect([g.tried.length, g.notTried.length, g.questions.length, g.findings.length, g.findings[0]!.steps.length, g.findings[0]!.values.length]).toEqual([200, 30, 20, 10, 30, 20]);
    expect(Buffer.byteLength(JSON.stringify(본문))).toBeLessThan(2 * 1024 * 1024);
  });
});

describe('줄들읽기', () => {
  it('형태가 틀린 줄과 쓰다가 끊긴 줄은 버리고, 파일에 원문으로 적힌 비밀값도 가린다', () => {
    const 폴더 = 쓰기([JSON.stringify({ t: '질문', text: '비밀 pw-1234' }), '{"t":"질문","te', JSON.stringify({ t: '모름' }), JSON.stringify({ t: '의심', title: '근거 없음' }), 'null'].join('\n'));
    expect(줄들읽기(폴더, ['pw-1234'])).toEqual([{ t: '질문', text: '비밀 ••••••' }]);
  });

  it('기록 파일이 링크면 읽지 않는다. 에이전트는 root 라 다른 파일을 읽어 서버로 보낼 수 있다', () => {
    const 폴더 = 쓰기('');
    writeFileSync(join(폴더, '밖.txt'), JSON.stringify({ t: '질문', text: '밖의 글' }));
    rmSync(기록길(폴더));
    symlinkSync(join(폴더, '밖.txt'), 기록길(폴더));
    expect(줄들읽기(폴더, [])).toEqual([]);
  });
});

describe('재현판정', () => {
  const 본 = (답들: (boolean | null)[]) =>
    확인모으기([
      ...답들.map((_, i) => 줄로('확인', { seq: 1, text: `본 것 ${String(i + 1)}`, video: { session: 's', at: i }, 그림: `g${String(i + 1)}.png` })),
      ...답들.flatMap((same, i) => (same === null ? [] : [줄로('비교', { seq: 1, n: i + 1, same })])),
    ], 1);

  it.each([
    [[true, false], 'REPRODUCED', 'g1.png'], [[false, true], 'REPRODUCED', 'g2.png'], [[false, false], 'NOT_REPRODUCED', 'g2.png'], [[false], 'NOT_REPRODUCED', 'g1.png'],
    [[false, null], 'NOT_CHECKED', 'g2.png'], [[null, null], 'NOT_CHECKED', 'g2.png'], [[], 'NOT_CHECKED', null],
  ] as const)('답 %j 이면 %s 이고 그림은 %s 다', (답들, state, 그림) => {
    const r = 재현판정(본([...답들]), '60분 안에 해 보지 못했습니다');
    expect([r.재현.state, r.그림]).toEqual([state, 그림]);
    expect(r.재현.why).toBe(state !== 'NOT_CHECKED' ? null : 답들.length === 0 ? '60분 안에 해 보지 못했습니다' : '탐색 때 본 것과 같은지 답을 받지 못했습니다');
  });

  it('세 번째로 적은 것은 세지 않는다', () => {
    expect(확인모으기([1, 2, 3].map((n) => 줄로('확인', { seq: 1, text: String(n) })), 1).map((x) => x.text)).toEqual(['1', '2']);
  });
});

describe('PNG줄이기', () => {
  const 그림 = (가로: number, 세로: number, 채널: 3 | 4) => PNG만들기({ 가로, 세로, 채널, 값: Buffer.from(Array.from({ length: 가로 * 세로 * 채널 }, (_, i) => (i * 7919) % 251)) });

  it('상한 안이면 그대로 두고, 넘으면 들어갈 때까지 절반으로 줄인다', () => {
    const 원본 = 그림(64, 40, 3);
    expect(PNG줄이기(원본)).toBe(원본);
    for (const 채널 of [3, 4] as const) {
      const 큰 = 그림(64, 40, 채널);
      const 줄인 = PNG줄이기(큰, 큰.length - 1);
      expect(PNG인가(줄인)).toBe(true);
      expect([줄인.readUInt32BE(16), 줄인.readUInt32BE(20)]).toEqual([32, 20]);
    }
  });

  it('PNG 가 아니면 던진다', () => {
    expect(() => PNG줄이기(Buffer.from('jpg'))).toThrow('PNG 가 아닌');
  });
});
