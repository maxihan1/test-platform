// 게임 드라이버 texts · changes 가 받아 둔 번호 뒤 줄이 밀렸으면 던지게 한다 (공통/3-공유계약 "게임 테스트 타입" texts · changes)

import type { Game } from 'control-cli';

/**
 * SDK 는 최근 500줄만 든다. 받아 둔 번호 뒤 줄이 밀렸으면 찾던 줄이 빠졌을 수 있어 "안 떴다 · 안 바뀌었다"로 판정하지 않게 던진다.
 * 번호 없이 부르는 첫 부름(last 받기)은 오래 켜진 게임이면 늘 밀린 줄이 있어 보지 않는다
 */
export function 밀리면던지는기록(game: Pick<Game, 'texts' | 'changes'>): Pick<Game, 'texts' | 'changes'> {
  const 글기록 = game.texts.bind(game);
  const 값기록 = game.changes.bind(game);
  const 밀림 = (이름: string, since: number, dropped: number | undefined): void => {
    if (since > 0 && dropped !== undefined && dropped > 0) throw new Error(`${이름}이 500줄을 넘겨 ${since}번 뒤 ${dropped}줄이 밀렸습니다. 매 프레임 변경되는 칸(위치 · 시간)을 watch 하지 않고, 동작 바로 앞에서 last 를 받습니다`);
  };
  return {
    texts: async (since = 0) => {
      const 답 = await 글기록(since);
      밀림('화면 글자 기록', since, 답.dropped);
      return 답;
    },
    changes: async (since = 0) => {
      const 답 = await 값기록(since);
      밀림('값 변경 기록', since, 답.dropped);
      return 답;
    },
  };
}
