// 테스트 수정 묶음의 시간 예산 — 케이스당 2분(시작 준비 포함), 디바이스 할당 대기와 브라우저 실행 자리 대기는 빼고 센다. 넘으면 자식 세션을 끊는다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
// 게임 할당 명령(authoring-game-hold)이 대기를 적으려고 부르므로 무거운 모듈을 import 하지 않는다

import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const 케이스예산ms = 2 * 60_000;

/** 임시 자리(AUTHORING_GATE3_DIR) 안의 대기 기록 — 줄마다 기다린 ms */
const 대기파일 = 'device-wait.txt';

/** 디바이스 할당을 기다린(기다릴) ms 를 더한다. 임시 자리가 없으면(에이전트 밖에서 부른 명령) 적지 않는다 */
export function 대기더하기(임시: string | undefined, ms: number): void {
  if (!임시 || !existsSync(임시) || ms <= 0) return;
  appendFileSync(join(임시, 대기파일), `${String(Math.round(ms))}\n`);
}

export function 대기합ms(임시: string): number {
  const 파일 = join(임시, 대기파일);
  return existsSync(파일) ? readFileSync(파일, 'utf8').split('\n').reduce((n, x) => n + (Number(x) || 0), 0) : 0;
}

/**
 * 예산 감시 — 간격마다 (지금 − 시작 − 디바이스 대기 − 자리 대기)가 케이스 수 × 2분을 넘었나 본다. 넘으면 신호를 끊는다.
 * 자리 대기는 간격마다 `자리대기` 를 보고 서 있었으면 앞 간격만큼 센다. PC · 휴대폰이 같이 기다려도 한 번만 센다.
 * 넘긴 것은 환경 탓이 아니라 시간 안에 못 고친 것이다. 끊은 뒤 그때까지 한 것으로 파일마다 판정한다(authoring-test-fix-files)
 */
export function 예산감시(o: { 시작: number; 케이스수: number; 임시: string; 자리대기?: () => boolean; 지금?: () => number; 간격ms?: number }) {
  const 끊기 = new AbortController();
  const 지금 = o.지금 ?? Date.now;
  let 앞때 = 지금();
  let 자리대기ms = 0;
  const 시계 = setInterval(() => {
    const 때 = 지금();
    if (o.자리대기?.() === true) 자리대기ms += 때 - 앞때;
    앞때 = 때;
    if (때 - o.시작 - 대기합ms(o.임시) - 자리대기ms <= o.케이스수 * 케이스예산ms) return;
    끊기.abort();
    clearInterval(시계);
  }, o.간격ms ?? 5_000);
  시계.unref();
  return {
    넘었나: (): boolean => 끊기.signal.aborted,
    끄기: (): void => clearInterval(시계),
    /** 교대 감시의 끊기와 묶는다 — 컨텍스트 교대와 예산 가운데 먼저 오는 것이 자식을 끊는다 */
    붙이기: <T extends { 끊기: AbortSignal }>(감: T): T => ({ ...감, 끊기: AbortSignal.any([감.끊기, 끊기.signal]) }),
  };
}
export type 예산 = ReturnType<typeof 예산감시>;

/** 예산으로 끊긴 자식은 스스로 끝낸 것처럼 본다 — 끊김(CRASH)으로 중단하지 않고 그때까지 한 것으로 판정해 올린다 */
export const 예산끊김풀기 = <R extends { 코드: number | null; 마감으로끊김?: boolean }>(r: R, 예산: 예산 | undefined): R =>
  예산?.넘었나() === true && r.마감으로끊김 === true ? { ...r, 코드: 0 } : r;
