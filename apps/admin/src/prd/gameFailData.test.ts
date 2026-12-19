// 게임 테스트 수정 자료가 오브젝트 목록을 가린 뒤 자르기 전에 장면 줄과 글이 있는 줄을 앞으로 모으는지 본다 (도메인/작성-통로-기획서 trace 게임 항목)
import { describe, expect, it, vi } from 'vitest';

// DB · 볼륨을 읽는 모듈은 가짜로 바꾼다. 이 파일이 맡은 것은 읽은 글을 어떻게 넘기는가다
const 파일들 = vi.hoisted(() => new Map<string, string>());
vi.mock('./failItem.js', () => ({
  실패항목읽기: async () => ({ historyId: 7, 단위: null, 비밀: ['토큰값'], 항목: null, fail: { file: null, caseSha256: null, step: null, error: null, assertion: null } }),
}));
vi.mock('../execution/farmEvidence.js', () => ({ 게임실패파일읽기: async (_run: number, _단위: number, 이름: string) => 파일들.get(이름) ?? null }));
vi.mock('../execution/traceIngest.js', () => ({ 글가린다: (글: string, 비밀: string[]) => 비밀.reduce((g, v) => g.split(v).join('********'), 글) }));

const { 게임실패자료 } = await import('./gameFailData.js');

// Cats Go! 목록처럼 장식 오브젝트 경로가 앞에 길게 있고 글이 있는 줄은 뒤에 있다
const 장식 = Array.from({ length: 800 }, (_, i) => `/Stage/Deco/Leaf Group[${i}]/Leaf`);
const 목록 = [
  '# 장면 Garden · 화면 1080×2400 · 켜진 오브젝트 804개',
  ...장식.slice(0, 400),
  '/Hud/Plant/Count "3/5"',
  ...장식.slice(400),
  '/Hud/Login/Token "토큰값"',
  '/Hud/Popup/Close 잠김',
  '/Hud/Popup/Title "<b>수확</b> 완료" 잠김',
  '',
].join('\n');

describe('게임실패자료', () => {
  it('오브젝트 목록은 장면 줄과 글이 있는 줄을 앞으로 모으고 나머지는 원래 순서로 뒤에 붙인 뒤 20,000자로 자른다', async () => {
    파일들.set('game-tree.txt', 목록);
    const 자료 = await 게임실패자료(1, 99, 'CAT-FN-PLANT-004');
    if ('error' in 자료) throw new Error(자료.detail);
    const 줄들 = 자료.game.tree!.split('\n');
    expect(목록.length).toBeGreaterThan(20_000);
    expect(자료.game.tree!.length).toBe(20_000);
    expect(줄들.slice(0, 5)).toEqual([
      '# 장면 Garden · 화면 1080×2400 · 켜진 오브젝트 804개',
      '/Hud/Plant/Count "3/5"',
      '/Hud/Login/Token "********"',
      '/Hud/Popup/Title "<b>수확</b> 완료" 잠김',
      '/Stage/Deco/Leaf Group[0]/Leaf',
    ]);
    expect(줄들[5]).toBe('/Stage/Deco/Leaf Group[1]/Leaf');
  });

  it('게임 오류 파일은 순서를 바꾸지 않고 가린 뒤 자르기만 한다', async () => {
    const 오류 = ['# 게임 오류 2건', '#1 12:00:01 Exception: 토큰값 만료', '/Hud/Plant/Count "3/5"', ''].join('\n');
    파일들.set('game-errors.txt', 오류);
    const 자료 = await 게임실패자료(1, 99, 'CAT-FN-PLANT-004');
    if ('error' in 자료) throw new Error(자료.detail);
    expect(자료.game.errors).toBe(오류.replace('토큰값', '********'));
  });
});
