// 대시보드 · 실행 요약이 쓰는 셈 — 시각 글자 · 숫자 올라가기. 화면 글자는 여기서 안 만든다(Dashboard 가 t() 로 만든다)

import { useEffect, useRef, useState } from 'react';

import type { 언어 } from './i18n.js';
import { 서울 } from './seoul.js';

/** `2026-10-07` → `10/7`. 서버가 이미 사용자 시간대로 자른 날 글자라 Date 를 거치지 않는다 */
export function 날짜글자(day: string): string {
  const [, 월, 일] = day.split('-');
  return `${Number(월)}/${Number(일)}`;
}

/** 표 안의 시각. 연도 없이 월 · 일 · 시 · 분만 — 14일 창이라 연도가 필요 없다 */
export function 짧은시각(iso: string, 언어: 언어): string {
  return new Intl.DateTimeFormat(언어 === 'en' ? 'en-US' : 'ko-KR', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 서울,
  }).format(new Date(iso));
}

/** 큰 숫자가 올라가는 시간. styles.css 의 `--dur-count` 와 같은 값이다 */
const 올라가는시간 = 400;
/** 화면을 연 지 이만큼 뒤에 올라가기 시작한다 — 막대 · 선과 같은 출발이다 (DESIGN.md 원칙 4 「처음 열 때만」) */
const 늦춤 = 100;

const 움직임줄임 = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 큰 숫자가 0 에서 올라간다. **처음 한 번만이다** — 끝난 뒤 값이 바뀌면 곧바로 새 값을 보인다.
 * 「움직임 줄이기」를 켠 사람에게는 처음부터 값이다. 끝났다고 적는 시점은 시작이 아니라 완주다 —
 * 개발 모드의 이중 실행이 첫 번째 타이머를 끄고 나서 두 번째가 곧장 값으로 가는 일을 막는다
 */
export function use올라가기(목표: number): number {
  const 줄임 = useRef(움직임줄임());
  const 끝남 = useRef(줄임.current);
  const [값, set값] = useState(줄임.current ? 목표 : 0);
  useEffect(() => {
    if (끝남.current) {
      set값(목표);
      return undefined;
    }
    const 시작 = Date.now();
    const 타이머 = setInterval(() => {
      const 진행 = Math.min(1, Math.max(0, (Date.now() - 시작 - 늦춤) / 올라가는시간));
      set값(Math.round(목표 * (1 - (1 - 진행) ** 3)));
      if (진행 === 1) {
        끝남.current = true;
        clearInterval(타이머);
      }
    }, 16);
    return () => clearInterval(타이머);
  }, [목표]);
  return 값;
}
