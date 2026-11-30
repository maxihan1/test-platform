// 앱 배운 줄 확인 대봄 · 버그 후보 지킴 — 해 본 기록 둘 · 기획서를 본 세션 · 지우기 · 뒤집기 · 적기 명령 연결
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 버그후보막기, 확인대보기 } from './authoring-app-confirm.js';
import { 실행 as 적기 } from './authoring-app-learn-note.js';
import type { 앱배운줄, 적은앱줄 } from './authoring-app-learned.js';

const 줄 = (kind: string, key: string, learned: 적은앱줄['learned'], screen: string | null = 'app:.A/x'): 앱배운줄 => ({ kind, key, name: `${key} 이름`, screen, learned: learned as 앱배운줄['learned'] });
const 확인 = (data: object = {}): 적은앱줄['learned'] => ({ text: '501자째부터 안 들어간다', belief: 'CONFIRMED', seen: 2, build: '59', data: { 한도: 500, ...data } });
const 가 = '20261201010101000-가.json';
const 나 = '20261201010202000-나.json';
const 다 = '20261201010303000-다.json';
const 읽기 = '20261201010404000-읽기.json';

let 자료 = '';
const 기록 = (이름: string, 줄들: string[], 해봄 = true) => {
  mkdirSync(join(자료, 'app-try'), { recursive: true });
  writeFileSync(join(자료, 'app-try', 이름), JSON.stringify({ 해봄, 명령: 줄들.map((x) => ({ 줄: x, 코드: 0, 출력: '' })) }));
};
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'app-confirm-'));
  기록(가, ['npx appium-cli -s=probe fill "~글" "a"', 'npx appium-cli -s=probe tap "~보내기"']);
  기록(나, ['npx appium-cli -s=probe fill "~글" "b"', 'npx appium-cli -s=probe tap "~보내기"']);
  기록(다, ['npx appium-cli -s=probe fill "~글" "a"', 'npx appium-cli -s=probe tap "~보내기"', 'npx appium-cli -s=probe screen']);
  기록(읽기, ['npx appium-cli -s=probe screen'], false);
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(자료, { recursive: true, force: true });
});

describe('확인대보기', () => {
  it('동작 줄은 조건이 다른 해 본 기록 둘이 있어야 한다 — 같은 명령을 다시 돌린 기록은 한 번이다', () => {
    const 대본 = (해본것: string[]) => 확인대보기([줄('RULE', 'rule:글', 확인({ 해본것 }))], [], 자료);
    expect(대본([가, 나])).toBeNull();
    expect(대본([가, 다])).toMatch(/조건이 다른 해 본 기록 2개.*지금 1개/);
    expect(대본([가])).toMatch(/지금 1개/);
    expect(대본([])).toMatch(/지금 0개/);
  });

  it('없는 기록 · 화면 읽기만 한 기록 · 이름꼴이 아닌 것은 해 본 기록이 아니다', () => {
    expect(확인대보기([줄('RULE', 'rule:글', 확인({ 해본것: [가, 읽기] }))], [], 자료)).toMatch(/읽기.json 은 해 본 기록이 아니다/);
    expect(확인대보기([줄('RULE', 'rule:글', 확인({ 해본것: [가, '20261201999999999-없음.json'] }))], [], 자료)).toMatch(/없음.json 은 해 본 기록이 아니다/);
    expect(확인대보기([줄('RULE', 'rule:글', 확인({ 해본것: [가, '../x.json'] }))], [], 자료)).toMatch(/해 본 기록이 아니다/);
  });

  it('SCREEN 은 한 번 봐도 확인이고 덜 봄은 대지 않는다', () => {
    expect(확인대보기([줄('SCREEN', 'screen:가', 확인())], [], 자료)).toBeNull();
    expect(확인대보기([줄('RULE', 'rule:글', { text: '덜 봤다', belief: 'SEEN' })], [], 자료)).toBeNull();
  });

  it('기획서를 본 세션(app-compare.start)은 확인을 못 주지만 이미 확인인 줄에 번호만 덧단 다시 적기는 받는다', () => {
    writeFileSync(join(자료, 'app-compare.start'), '{}');
    expect(확인대보기([줄('SCREEN', 'screen:가', 확인())], [], 자료)).toMatch(/기획서를 본 세션은 확인을 못 준다/);
    const 앞 = 줄('RULE', 'rule:글', 확인({ 해본것: [가, 나] }));
    expect(확인대보기([줄('RULE', 'rule:글', 확인({ 해본것: [가, 나], 요구: ['MTA-REQ-001'] }))], [앞], 자료)).toBeNull();
    expect(확인대보기([줄('RULE', 'rule:글', 확인({ 해본것: [가, 나], 한도: 400 }))], [앞], 자료)).toMatch(/확인을 못 준다/);
    expect(확인대보기([줄('RULE', 'rule:글', { ...확인({ 해본것: [가, 나] }), text: '다른 말' })], [앞], 자료)).toMatch(/확인을 못 준다/);
  });
});

describe('버그후보막기', () => {
  const 서버 = [줄('ODD', 'odd:가', { text: '두 번 저장된다', belief: 'SEEN' }), 줄('ODD', 'odd:뒤', { text: '옛 뒤집힘', belief: 'OVERTURNED' }), 줄('RULE', 'rule:가', { text: 'x', belief: 'SEEN' })];

  it('올라간 버그 후보를 지우거나 다른 종류로 바꾸거나 뒤집음으로 올리면 막는다', () => {
    expect(버그후보막기(서버, [줄('ODD', 'odd:가', null)])).toMatch(/지우거나 다른 종류/);
    expect(버그후보막기(서버, [줄('RULE', 'odd:가', { text: '두 번 저장된다', belief: 'SEEN' })])).toMatch(/지우거나 다른 종류/);
    expect(버그후보막기(서버, [줄('ODD', 'odd:가', { text: '두 번 저장된다', belief: 'OVERTURNED' })])).toMatch(/뒤집지 못한다/);
    expect(버그후보막기([], [줄('ODD', 'odd:새', { text: 'x', belief: 'OVERTURNED' })])).toMatch(/뒤집지 못한다/);
  });

  it('같은 글을 다른 ODD 열쇠로 옮기는 것 · 이미 뒤집혀 저장된 줄 · 올리지 않은 줄의 지우기 · 다른 종류 줄은 받는다', () => {
    expect(버그후보막기(서버, [줄('ODD', 'odd:가', null), 줄('ODD', 'odd:옮김', { text: '두 번  저장된다', belief: 'SEEN' })])).toBeNull();
    expect(버그후보막기(서버, [줄('ODD', 'odd:뒤', { text: '옛 뒤집힘', belief: 'OVERTURNED' })])).toBeNull();
    expect(버그후보막기(서버, [줄('ODD', 'odd:안올림', null), 줄('RULE', 'rule:가', null)])).toBeNull();
  });
});

describe('적기 명령 연결', () => {
  it('확인 근거가 모자라면 아무것도 안 적고, 올라간 버그 후보 지우기도 막는다', () => {
    const 몸 = (x: 앱배운줄[]) => JSON.stringify(x);
    expect(적기([자료], 몸([줄('RULE', 'rule:글', 확인({ 해본것: [가] }))]))).toBe(1);
    expect(적기([자료], 몸([줄('RULE', 'rule:글', 확인({ 해본것: [가, 나] }))]))).toBe(0);
    writeFileSync(join(자료, 'app-learned.txt'), '# 앱 배운 것\n\n## 이상한 것 (ODD) — 1줄\n- odd:가 · 이름 · 화면 app:.A/x · 배움 {"text":"두 번 저장된다","belief":"SEEN"}\n');
    expect(적기([자료], 몸([줄('ODD', 'odd:가', null)]))).toBe(1);
  });
});
