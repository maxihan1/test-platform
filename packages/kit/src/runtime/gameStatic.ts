// 게임 드라이버 get · watch 가 인스턴스 칸에 없는 static 칸을 컴포넌트 전체 타입 이름으로 다시 읽게 한다 (공통/3-공유계약 "게임 테스트 타입" get)

import type { Game } from 'control-cli';

const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/**
 * SDK get 은 인스턴스 칸만 본다. 학습의 members 는 static 칸도 펼쳐 값 파일 · 요구사항에 들어가는데 케이스가 get 으로 못 읽었다(2026-12-03 작성 16139 · static 칸 185건).
 * 첫 칸이 없다는 Unity SDK 문구("<컴포넌트> 에 <칸> 칸이 없습니다")일 때만 그 오브젝트에 붙은 컴포넌트의 전체 타입 이름으로 static 을 읽는다. 짧은 이름은 타입이 여럿이면 SDK 가 고르지 않는다.
 * 다시 읽다 실패하면(그 사이 오브젝트가 사라짐 · static 에도 없음) 처음 오류를 던진다. 실패 유형이 바뀌지 않게.
 * ponytail: 컴포넌트를 짧은 이름이 같은 것으로만 찾는다. 부모 클래스 이름(Button → UIHUDButton)으로 적은 static 은 못 읽는다. 그런 케이스가 나오면 부모 사슬을 SDK 에서 받아야 한다
 */
export function static도읽는get(game: Pick<Game, 'get' | 'components' | 'getStatic'>): Game['get'] {
  return static도(game, game.get.bind(game), game.getStatic.bind(game));
}

/** watch 도 get 과 같은 주소를 받는다 — static 칸은 watchStatic 으로 감시한다(LEFT-F1-46) */
export function static도감시하는watch(game: Pick<Game, 'watch' | 'components' | 'watchStatic'>): Game['watch'] {
  return static도(game, game.watch.bind(game), game.watchStatic.bind(game));
}

function static도<O>(
  game: Pick<Game, 'components'>,
  읽기: (target: string, prop: string, options?: O) => Promise<unknown>,
  정적읽기: (prop: string) => Promise<unknown>,
): (target: string, prop: string, options?: O) => Promise<unknown> {
  return async (target, prop, options) => {
    try {
      return await 읽기(target, prop, options);
    } catch (err) {
      const [컴포넌트, 칸 = '', ...나머지] = prop.split('.');
      const 없음 = `${컴포넌트} 에 ${칸.replace(/\[.*$/, '')} 칸이 없습니다`;
      if (!(글(err).startsWith(없음) || 글(err).includes(` ${없음}`))) throw err;
      try {
        const 타입 = (await game.components(target, options as Parameters<Game['components']>[1])).find((c) => c.name === 컴포넌트)?.type;
        if (타입 !== undefined) return await 정적읽기([타입, 칸, ...나머지].join('.'));
      } catch {
        // 처음 오류가 이유다
      }
      throw err;
    }
  };
}
