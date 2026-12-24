// 알림 줄과 서랍의 탐색적 테스트 줄. 작성 줄과 같은 형태로 와서 제목으로 구분한다 (공통/5-화면공통 §8 "알림" · 공통/3-공유계약 §7.1)

import type { NoticeRecent, NoticeRunning } from './api.js';
import { t, type 언어 } from './i18n.js';
import { 시간글자 } from './remainText.js';

type 진행줄 = Extract<NoticeRunning, { kind: 'authoring' }>;
type 종료줄 = Extract<NoticeRecent, { kind: 'authoring' }>;

export const 탐색줄인가 = (n: { title: string }): boolean => n.title === '탐색적 테스트';

/** 작성 상세로 보내지 않는다. 진행 중이면 진행 화면, 종료되었으면 셋(완료 · 실패 · 중단) 다 그 탐색의 결과다 */
export function 탐색열기(n: 진행줄 | 종료줄): string {
  const 앱 = `?service=${encodeURIComponent(n.prefix)}`;
  return 'finishedAt' in n ? `#/explore/runs/${String(n.requestId)}${앱}` : `#/explore${앱}`;
}

export function 탐색끝난글(n: 종료줄, 언어: 언어): { 모양: 'pass' | 'fail' | 'halt'; 머리: string; 집계: string[] } {
  const 값 = { 번호: n.requestId };
  if (n.status === 'DONE') {
    // 재현 수를 싣지 않는 이전 서버의 응답이면 수만 뺀다
    const 셈 = n.explore ?? null;
    return {
      모양: 'pass',
      머리: t('#{번호} 탐색적 테스트 완료', 언어, 값),
      집계: 셈 === null ? [] : [t('재현된 결함 의심 {수}건', 언어, { 수: 셈.reproduced }), t('재현 안 됨 {수}건', 언어, { 수: 셈.notReproduced })],
    };
  }
  if (n.status === 'STOPPED') return { 모양: 'halt', 머리: t('#{번호} 탐색적 테스트가 중단되었습니다', 언어, 값), 집계: [] };
  const 오류 = n.error?.split('\n')[0]?.trim() ?? '';
  return { 모양: 'fail', 머리: t('#{번호} 탐색적 테스트가 실패했습니다', 언어, 값), 집계: 오류 === '' ? [] : [오류] };
}

/** 작성 단계도 남은 시간도 없다. 지난 시간만 적는다 */
export function 탐색진행글(n: 진행줄, 지금: number, 언어: 언어): string {
  const 값 = { 번호: n.requestId };
  if (n.status === 'PENDING' || n.startedAt === null) return t('#{번호} 탐색적 테스트가 순서를 기다리고 있습니다', 언어, 값);
  const 지난 = 시간글자(Math.max(0, 지금 - Date.parse(n.startedAt)), 언어);
  return [t('#{번호} 탐색적 테스트 실행 중', 언어, 값), t('{지난} 지남', 언어, { 지난 })].join(' · ');
}
