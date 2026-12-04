// 알림 서랍의 "디바이스 예약 실패" 줄 — 서랍에만 서고 본문 위 줄 · 토스트에는 안 선다 (공통/5-화면공통 §8 "알림" · 도메인/정기실행 §3.16 "디바이스 예약")

import type { NoticeReserveFail } from './api.js';
import { t, type 언어 } from './i18n.js';
import { 날요일글 } from './schedReserve.js';

/** 읽음 목록의 키. 실행 · 작성 · 승인 전 키와 겹치지 않는다 */
export const 예약실패열쇠 = (r: NoticeReserveFail) => `sched_reserve:${String(r.setId)}:${r.plannedOn}`;

export function 예약실패줄만들기(r: NoticeReserveFail, 언어: 언어) {
  return {
    열쇠: 예약실패열쇠(r),
    머리: [t('디바이스 예약 실패', 언어), r.setName, `${날요일글(r.plannedOn, 언어)} ${r.at}`].join(' · '),
    서비스: r.projectName,
    열기: `#/sched?project=${String(r.projectId)}&on=${r.plannedOn}`,
  };
}

/** 손이 가야 하는 줄이라 승인 전 줄처럼 [전체]와 안 읽었을 때의 [안 읽음]에만 선다. 서버가 날짜 빠른 것 먼저 준다 */
export function 서랍예약실패목록(줄들: readonly NoticeReserveFail[], 읽음: ReadonlySet<string>, 거르개: string): NoticeReserveFail[] {
  if (거르개 === 'all') return [...줄들];
  if (거르개 === 'unread') return 줄들.filter((r) => !읽음.has(예약실패열쇠(r)));
  return [];
}
