// 몬테카를로 손 분포 — 씨앗 난수 · 행동 복원 추출 · 첫 웨이브 당기기. 사람 싱크 도구(scripts/funqa-sync/montecarlo.ts)와 fun QA 시뮬레이션이 같은 방법으로 회차를 뽑게 한 곳에 둔다 (도메인/게임-플레이 "시뮬레이션" · 결정 48)
import type { 모델 } from './simInput.js';

/** 씨앗으로 정한 난수(mulberry32) — 같은 씨앗이면 같은 회차들이 나온다 */
export function 난수만들기(씨: number): () => number {
  let a = 씨 >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 복원 추출 — 고른 판(부르는 쪽이 판들[⌊난수 × 판 수⌋] 로 고른다)의 행동 수만큼 그 판에서 행동을 뽑는다(판 사이 차이와 판 안 차이를 둘 다 싣는다) */
export function 복원추출<T>(판: readonly T[], 난수: () => number): T[] {
  return Array.from({ length: 판.length }, () => 판[Math.floor(난수() * 판.length)]!);
}

/** 첫 웨이브를 당긴 웨이브 — 첫 적이 시뮬 0초(캐릭터가 첫 행동을 고르는 때)부터 여유초 뒤에 나오게 첫 웨이브 쉬는초를 맞춘다. 여유가 없으면 그대로. 여유는 맵마다 달라 표본과 같은 맵에만 쓴다 */
export function 첫웨이브당기기(웨이브: 모델['웨이브'], 여유초: number | undefined): 모델['웨이브'] {
  if (여유초 === undefined) return 웨이브;
  const [첫, ...나머지] = 웨이브;
  // 첫 웨이브는 시작초가 있으면 시작초, 없으면 쉬는초에 시작한다(worldDefault). 음수가 되어도 첫 적은 여유초에 나온다
  const 시작 = 여유초 - Math.min(...첫!.출현.map((o) => o.처음초));
  return [첫!.시작초 === undefined ? { ...첫!, 쉬는초: 시작 } : { ...첫!, 시작초: 시작 }, ...나머지];
}
