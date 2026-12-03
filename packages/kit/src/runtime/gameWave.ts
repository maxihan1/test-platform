// 웨이브 넘기기. 원하는 종류가 보일 때까지 넘기기 call 을 부르고, 안 보이면 웨이브 번호가 오르고 새 적이 10초 안 나올 때까지 기다렸다가 다시 넘긴다. 게임마다 주소 · 메서드만 다르다 (도메인/게임 §3.10 "게임 함수로 준비" · 2026-12-03 16139 · 16143)
// 출현기는 넘기기를 부른 즉시 번호를 올리지 않고 그 웨이브 몬스터를 다 낸 뒤에 올린다(한 웨이브 25~52초). 도우미가 번호 == 앞+1 을 25초만 기다려 17건이 Fail 났다

import { 기다림한도 } from './context.js';
import type { GameDriver } from './game.js';

export interface 웨이브자리 {
  /** 한 번 넘길 때 차례로 setupCall 로 부른다(예: 남은 적 치우기 → 웨이브 넘기기). 게임 배우기의 웨이브 넘기기가 불러 본 것만 쓴다 */
  넘기기: readonly { 주소: string; 메서드: string; 인자?: (string | number | boolean)[] }[];
  /** 웨이브 번호 칸 */
  웨이브: { 주소: string; 칸: string };
  /** 살아 있는 적 수(출현기 칸 · 적 묶음 findAll 수). 번호가 그대로여도 적 수가 움직이는 동안은 출현 중으로 보고 기다린다. 없으면 번호가 늦게 오르는 출현기에서 30초에 끊긴다 */
  적수: () => Promise<number>;
}

export interface 웨이브넘기기설정 {
  /** 넘기는 최대 횟수 */
  최대넘김?: number;
  /** 웨이브 번호 · 적 수가 이만큼 그대로면 던진다. 이어 도는 케이스의 준비 구간이면 30초를 넘지 않는다(공통/2 §4) */
  변화없음ms?: number;
  쉬기?: (ms: number) => Promise<void>;
  시계?: () => number;
}

/**
 * 나왔나()가 참이 될 때까지 웨이브를 넘긴다. 참이면 웨이브 번호가 오르길 기다리지 않고 바로 참을 돌려준다. 최대넘김까지 넘겨도 거짓이면 거짓.
 * 한 번 넘긴 뒤에는 번호가 앞+1 이상이 될 때까지 기다린다(투표 웨이브처럼 2 오를 수 있어 == 로 보지 않는다). 그동안 번호 · 적 수가 10초 그대로면 같은 넘기기 call 들을 다시 부른다.
 * 번호가 오른 뒤에도 새 적이 10초 안 나올 때까지(번호가 오르거나 적 수가 늘면 다시 센다 · 오른 뒤 120초까지) 나왔나()를 보고, 그래도 없을 때만 다음을 넘긴다.
 * 시간 상한은 변화가 없는 시간에만 건다. 한 웨이브 출현이 30초를 넘어도 번호나 적 수가 바뀌는 동안은 진행 중이다(2026-12-03 사용자 · BossRoom3 52.5초)
 */
export async function 웨이브넘기기(
  game: Pick<GameDriver, 'get' | 'setupCall'>,
  자리: 웨이브자리,
  나왔나: () => Promise<boolean>,
  설정: 웨이브넘기기설정 = {},
): Promise<boolean> {
  const { 최대넘김 = 16, 쉬기 = (ms) => new Promise((깨운다) => setTimeout(깨운다, ms)), 시계 = Date.now } = 설정;
  const 한도 = 기다림한도(설정.변화없음ms ?? 30_000);
  // 게임 배우기의 웨이브 넘기기가 다시 넘길 때 늦게 나오는 적까지 기다리는 값과 같다(새 적이 10초 안 나오면 그침 · 한 웨이브 120초까지 · authoring-game-info-unseen.ts)
  const 출현그침 = Math.min(10_000, 한도);
  const 출현상한 = 120_000;
  // 넘긴 뒤 번호가 오르기 전에 번호 · 적 수가 이만큼 그대로면 넘기기를 다시 부른다. 출현이 그쳤다고 보는 값과 같다
  const 다시부름 = 출현그침;
  const 번호 = async (): Promise<number> => {
    const 읽음 = await game.get(자리.웨이브.주소, 자리.웨이브.칸);
    // null · 빈 글자를 0 으로 읽으면 "웨이브 0 이 안 넘어갔다"로 엉뚱하게 끝난다
    const v = typeof 읽음 === 'number' ? 읽음 : typeof 읽음 === 'string' && 읽음.trim() !== '' ? Number(읽음) : Number.NaN;
    if (Number.isNaN(v)) throw new Error(`${자리.웨이브.주소} ${자리.웨이브.칸} 를 수로 못 읽었습니다`);
    return v;
  };
  for (let n = 0; n < 최대넘김; n += 1) {
    if (await 나왔나()) return true;
    const 앞 = await 번호();
    const 넘기기부르기 = async (): Promise<void> => {
      for (const 부 of 자리.넘기기) await game.setupCall(부.주소, 부.메서드, 부.인자 ?? []);
    };
    await 넘기기부르기();
    let 부른수 = 1;
    let 부른때 = 시계();
    let 지난 = '';
    let 바뀐때 = 시계();
    let 못읽음: string | undefined;
    let 오른때: number | undefined;
    let 늘은때 = 0;
    let 지난번호 = Number.NaN;
    let 지난적 = Number.NaN;
    for (;;) {
      if (await 나왔나()) return true;
      // 넘긴 직후 출현기 · 적 묶음을 잠깐 못 읽는 것은 waitForValue 처럼 아직으로 본다. 상한까지 이어지면 마지막 오류를 단다
      let 상태 = 지난;
      let 지금: number | undefined;
      let 적: number | undefined;
      try {
        지금 = await 번호();
        적 = await 자리.적수();
        상태 = `${지금}|${적}`;
        못읽음 = undefined;
      } catch (e) {
        못읽음 = e instanceof Error ? e.message : String(e);
      }
      if (지금 !== undefined && 지금 < 앞) throw new Error(`웨이브 번호가 ${앞} 에서 ${지금} 으로 내려갔습니다 (게임에서 졌거나 처음 웨이브로 돌아갔다)`);
      if (상태 !== 지난) [지난, 바뀐때] = [상태, 시계()];
      if (지금 !== undefined && 지금 >= 앞 + 1) {
        // 번호가 먼저 오르고 새 웨이브 적이 몇 초에 걸쳐 나오는 게임이 있다. 곧장 다음 넘기기(남은 적 치우기)를 부르면 찾는 적이 나오기 전에 넘기거나 나오자마자 치워 마지막 웨이브까지 간다(2026-12-03 16143)
        // 처치로 적 수가 줄어드는 것은 출현이 아니라 다시 세지 않는다. 줄고 느는 것을 다 세면 타워가 적을 잡는 동안 영영 안 그친다
        const 때 = 시계();
        오른때 ??= 때;
        if (지금 !== 지난번호 || (적 !== undefined && 적 > 지난적)) 늘은때 = 때;
        지난번호 = 지금;
        if (적 !== undefined) 지난적 = 적;
        if (때 - 늘은때 >= 출현그침 || 때 - 오른때 >= 출현상한) break;
      }
      // 문구는 waitFor 의 "초 안에 … 않았습니다" 형태라야 실패 유형이 시간 초과로 간다 (reporting/failureType.ts)
      else if (시계() - 바뀐때 >= 한도)
        throw new Error(`웨이브 ${앞} 이 ${한도 / 1000}초 안에 넘어가지 않았습니다 (넘기기를 ${부른수}번 불렀다 · ${다시부름 / 1000}초마다 다시 부름 · 그동안 웨이브 번호 · 적 수가 그대로${못읽음 === undefined ? '' : ` · 마지막 읽기 오류: ${못읽음}`})`);
      // 게임이 넘기기를 가끔 한 번 안 받는다(2026-12-03 16143 · 16144 같은 맵 2번). 게임 배우기의 웨이브 넘기기처럼 같은 call 들을 다시 부른다. 번호가 오른 뒤에는 위에서 출현을 기다리고 안 부른다
      else if (시계() - Math.max(바뀐때, 부른때) >= 다시부름) {
        await 넘기기부르기();
        부른수 += 1;
        부른때 = 시계();
      }
      await 쉬기(300);
    }
  }
  return 나왔나();
}
