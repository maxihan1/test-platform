// 로딩 화면 · 떠 있는 창이 걷힐 때까지 기다리기 — 게임마다 주소만 다르고 하는 일은 같아 kit 에 둔다 (도메인/게임 §3.10 "케이스 형태" 가림 기다리기)
// 2026-11-30 AIM-F2-01 — CGP 는 화면 파일 네 곳이 같은 함수를 따로 들고 있었고, 한도가 지나면 아무 말 없이 넘어가 가려진 채 누르고 읽었다(정식 실행 21244)

import { 기다림한도 } from './context.js';
import type { GameDriver } from './game.js';

/** 켜져 있고 입력을 막나 — 꺼진 오브젝트는 find 가 null 이다. CanvasGroup 이 있으면 blocksRaycasts 가 거짓일 때 안 막는다(늘 켜 두고 투명하게 숨기는 로딩 화면) */
async function 막나(game: Pick<GameDriver, 'find' | 'get'>, 주소: string): Promise<boolean> {
  if ((await game.find(주소)) === null) return false;
  return game.get(주소, 'CanvasGroup.blocksRaycasts').then(
    (v) => String(v) !== 'false',
    // CanvasGroup 이 없는 창은 켜져 있으면 막는다. 연결이 끊겨 못 읽은 것은 다시 찾기가 던져 그대로 올라간다 — 시간 초과로 덮지 않는다
    async () => (await game.find(주소)) !== null,
  );
}

/**
 * 주소들이 하나도 입력을 막지 않을 때까지 기다린다. 한도가 지나면 아직 막는 주소를 달아 던진다 — 가려진 채 누르거나 읽으면 엉뚱한 실패가 난다.
 * 이어 도는 케이스의 준비 구간이면 한도가 30초를 넘지 않는다 (공통/2 §4 「케이스 판정」)
 */
export async function 가림이걷힐때까지(
  game: Pick<GameDriver, 'find' | 'get'>,
  주소들: readonly string[],
  한도ms = 30_000,
  쉬기: (ms: number) => Promise<void> = (ms) => new Promise((깨운다) => setTimeout(깨운다, ms)),
): Promise<void> {
  const 한도 = 기다림한도(한도ms);
  const 끝 = Date.now() + 한도;
  for (;;) {
    let 막는: string | undefined;
    for (const 주소 of 주소들) {
      if (await 막나(game, 주소)) {
        막는 = 주소;
        break;
      }
    }
    if (막는 === undefined) return;
    // 문구는 waitFor 의 「사라지지 않았습니다」와 같은 형태라야 실패 유형이 「시간 초과」로 가른다 (reporting/failureType.ts)
    if (Date.now() >= 끝) throw new Error(`${막는} 이 ${한도 / 1000}초 안에 사라지지 않았습니다 (로딩 화면 · 떠 있는 창이 입력을 막는다)`);
    await 쉬기(200);
  }
}
