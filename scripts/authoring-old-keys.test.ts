import { describe, expect, it } from 'vitest';

import { 옛칸읽기 } from './authoring-old-keys.js';

describe('옛칸읽기', () => {
  it('옛 칸 이름만 있으면 새 칸 이름으로 옮기고 옛 칸은 뺀다', () => {
    expect(옛칸읽기({ 요구: 'R-1', ['갈래']: '같음', ['까닭']: '폰을 못 잡음' })).toEqual({ 요구: 'R-1', 종류: '같음', 이유: '폰을 못 잡음' });
  });

  it('새 칸 이름이 이미 있으면 그것을 쓰고, 옛 칸이 없으면 같은 객체를 돌려준다', () => {
    expect(옛칸읽기({ 이유: '새것', ['까닭']: '옛것' })).toEqual({ 이유: '새것' });
    const x = { 이유: 'a' };
    expect(옛칸읽기(x)).toBe(x);
  });

  it('객체가 아니면 그대로 돌려준다', () => {
    expect(옛칸읽기(null as unknown as Record<string, unknown>)).toBeNull();
  });
});
