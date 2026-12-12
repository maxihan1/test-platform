// 4인 패드 감싸기의 키 옮기기 · 고양이 주소 바꾸기 검사(FQS-F4-03)
import { describe, expect, it } from 'vitest';

import { 내주소, 스틱값, 키나누기 } from './pad-game.js';

describe('패드 감싸기', () => {
  it('방향키 대각선은 길이 1 스틱이다', () => {
    const [x, y] = 스틱값(['UpArrow', 'RightArrow']);
    expect(x).toBeCloseTo(Math.SQRT1_2);
    expect(y).toBeCloseTo(Math.SQRT1_2);
    expect(스틱값(['UpArrow', 'DownArrow'])).toEqual([0, 0]);
  });
  it('키 묶음을 방향키와 패드 버튼으로 나누고 모르는 키는 던진다', () => {
    expect(키나누기('LeftArrow+X', { X: 'Pad.Y' })).toEqual({ 방향키: ['LeftArrow'], 버튼: ['Pad.Y'] });
    expect(() => 키나누기('Q', {})).toThrow('Q');
    expect(키나누기('Return', { Return: '' })).toEqual({ 방향키: [], 버튼: [] });
  });
  it('맨 위 고양이 주소와 미리보기 찾기만 k 번 고양이로 바꾼다', () => {
    expect(내주소('/Player(Clone)', 2)).toBe('/Player(Clone)[2]');
    expect(내주소('/Player(Clone)/VisualRoot', 1)).toBe('/Player(Clone)[1]/VisualRoot');
    expect(내주소('/Player(Clone)[0]', 3)).toBe('/Player(Clone)[0]');
    expect(내주소("//*[contains(@name,'_Preview(Clone)')]", 1)).toBe("/Player(Clone)[1]//*[contains(@name,'_Preview(Clone)')]");
    expect(내주소("//*[@name='MonsterSpawner']", 1)).toBe("//*[@name='MonsterSpawner']");
  });
});
