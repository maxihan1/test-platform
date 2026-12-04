// 호환성 실행이 상태마다 디바이스를 할당한다 — 모델별 1대 대신하기 · 정기 실행이 예약한 디바이스 (도메인/호환성 §3.13 "실행" 3 · 도메인/정기실행 §3.16 "디바이스 예약")
// runEngine.ts 가 300줄에 닿아 여기 둔다

import { 잡는다, 폰을돌려준다 } from '../execution/farm.js';
import { 예약번호표인가, 예약이지났나 } from '../sched/reserveTicket.js';
import { type 호환성디바이스, 호환성디바이스목록 } from './devices.js';
import type { 실행재료 } from './runEngine.js';
import { 글 } from './runCheck.js';
import { 호환성번호표 } from './runProc.js';

export interface 상태폰 {
  serial: string;
  기기: 호환성디바이스 | undefined;
  화면: string | undefined;
  /** 사용 종료 시각(ms) — 예약 디바이스가 예약 시간이 지났는지 본다 */
  끝?: number;
}

/** 상태의 번호표 — 정기 실행이 예약한 디바이스면 그 예약의 번호표, 아니면 실행 번호로 만든 호환성 번호표다 (러너 §5.2 "번호표") */
export const 상태번호표 = (재: 실행재료, serial: string, seq: number): string => 재.예약.get(serial)?.번호표 ?? 호환성번호표(재.runId, 재.시작, seq);

// 케이스 하나의 상한(5분)으로 그 상태 몫을 어림해 팜이 받는 30 · 60 · 120분 가운데 고르고, 케이스마다 늘리기를 부른다(끝나기 10분 전이 아니면 팜이 거절해 그대로다)
const 잡을분 = (케이스수: number) => [30, 60, 120].find((m) => m >= 케이스수 * 5 + 5) ?? 120;

/**
 * 고른 디바이스를 잡는다. 못 잡았고 "모델별 1대" 세트면 같은 모델의 빈 디바이스를 찾는다. 못 잡으면 null,
 * 팜 목록에 그 디바이스(모델별 1대면 같은 모델)가 아예 없으면 '없음', 예약 구간이 지나 다음 예약이 쓰는 중이면 '예약지남'.
 * 정기 실행이 예약한 디바이스는 같은 모델의 다른 디바이스로 대신하지 않는다 — 예약한 번호와 어긋난다 (§3.13 "실행" 3)
 */
export async function 잡아보기(재: 실행재료, serial: string, model: string, 케이스수: number, 번호표: string): Promise<상태폰 | null | '없음' | '예약지남'> {
  const 예약 = 재.예약.get(serial);
  const 대신 = 재.onePerModel && 예약 === undefined;
  const 목록 = await 호환성디바이스목록();
  if (목록 !== null && !목록.some((d) => d.serial === serial || (대신 && d.model === model))) return '없음';
  const 후보 = [serial, ...(대신 ? (목록 ?? []).filter((d) => d.serial !== serial && d.model === model && d.state === 'IDLE').map((d) => d.serial) : [])];
  let 거절됨 = false;
  for (const x of 후보) {
    try {
      const 잡음 = await 잡는다(재.팜, x, fetch, 잡을분(케이스수), 재.토큰, 번호표, 재.표시);
      거절됨 ||= '거절' in 잡음;
      if ('화면' in 잡음) return { serial: x, 기기: 목록?.find((d) => d.serial === x), 화면: 잡음.화면, ...(잡음.끝 !== undefined && { 끝: 잡음.끝 }) };
    } catch (e) {
      // 답이 늦게 왔을 뿐 팜은 잡았을 수 있다 — 놓고 다음 차례에 다시 본다. 예약 번호표는 놓지 않는다(반납하면 예약이 닫힌다). 다시 요청하면 그 할당을 받는다
      console.error(`[compat] 실행 ${재.runId} 이 ${x} 를 잡다 닿지 못했다: ${글(e)}`);
      if (!예약번호표인가(번호표)) await 폰을돌려준다(재.팜, x, fetch, 재.토큰, 번호표);
    }
  }
  // VISION 이 거절했을 때만이다. 닿지 못한 것은 다음 차례에 다시 본다
  return 거절됨 && 예약이지났나(예약) ? '예약지남' : null;
}
