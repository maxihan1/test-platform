// 로딩 화면 · 떠 있는 창이 걷힐 때까지 기다리기 — 게임은 find · get 두 명령만 흉내 낸다

import { describe, expect, it } from 'vitest';

import { 가림이걷힐때까지 } from './gameCover.js';

const 안쉼 = async (): Promise<void> => {};

/** 주소마다 [켜졌나, blocksRaycasts] 를 차례로 돌려준다 — 값이 다 나가면 마지막 값을 되풀이한다. blocksRaycasts 가 undefined 면 CanvasGroup 이 없다 */
function 가짜게임(차례: Record<string, Array<[boolean, boolean | undefined]>>) {
  const 지금 = (주소: string): [boolean, boolean | undefined] => (차례[주소]!.length > 1 ? 차례[주소]!.shift()! : 차례[주소]![0]!);
  const 켜짐: Record<string, [boolean, boolean | undefined]> = {};
  const 물은: string[] = [];
  return {
    물은,
    find: async (주소: string) => {
      물은.push(주소);
      켜짐[주소] = 지금(주소);
      return 켜짐[주소]![0] ? { path: 주소 } : null;
    },
    get: async (주소: string) => {
      const v = 켜짐[주소]?.[1];
      if (v === undefined) throw new Error(`${주소} 에 CanvasGroup 이 없습니다`);
      return v;
    },
  };
}

describe('가림이걷힐때까지', () => {
  it('로딩 화면이 입력을 막지 않고 창이 꺼질 때까지 기다린다 — 늘 켜 둔 로딩 화면은 blocksRaycasts 로 본다', async () => {
    const game = 가짜게임({
      '/LoadingScreen': [[true, true], [true, true], [true, false]],
      '/Popup': [[true, undefined], [true, undefined], [false, undefined]],
    });
    await 가림이걷힐때까지(game, ['/LoadingScreen', '/Popup'], 30_000, 안쉼);
    // 로딩 화면이 두 번 막고, 없어진 뒤 창이 한 번 더 막았다 — CanvasGroup 이 없는 창은 한 번 더 찾아 켜져 있나 본다
    expect(game.물은).toEqual(['/LoadingScreen', '/LoadingScreen', '/LoadingScreen', '/Popup', '/Popup', '/LoadingScreen', '/Popup']);
  });

  it('연결이 끊겨 못 읽으면 시간 초과로 덮지 않고 그 오류를 그대로 올린다', async () => {
    let 물음 = 0;
    const game = {
      find: async () => {
        물음 += 1;
        if (물음 > 1) throw new Error('게임 연결이 끊겼습니다');
        return { path: '/LoadingScreen' };
      },
      get: async () => {
        throw new Error('게임 연결이 끊겼습니다');
      },
    };
    await expect(가림이걷힐때까지(game, ['/LoadingScreen'], 30_000, 안쉼)).rejects.toThrow('게임 연결이 끊겼습니다');
  });

  it('한도가 지나면 아직 막는 주소를 달아 시간 초과 문구로 던진다 — 가려진 채 넘어가지 않는다', async () => {
    const game = 가짜게임({ '/Popup': [[true, undefined]] });
    await expect(가림이걷힐때까지(game, ['/Popup'], 0, 안쉼)).rejects.toThrow('/Popup 이 0초 안에 사라지지 않았습니다');
  });
});
