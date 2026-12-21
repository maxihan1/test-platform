// 금방 사라지는 문구(진행 창 · 스낵바 · 토스트) 확인을 가르는 공용 기준 — 빠른 검사 "사라지는 문구 근거" 와 실행 명령의 못 읽음 집계가 같이 쓴다 (tpx-cases 5-stable-app.md "기다림")

import type { 돌린판 } from './authoring-gate3.js';

// 진행 창 · 스낵바 · 토스트 · "저장 중…" · "Downloading…"
const 사라지는문구 = /스낵바|토스트|진행\s*(?:창|문구|표시|막대)|(?:중|ing)\s*(?:…|\.\.\.)/;
// "안 뜬다" · 사라졌나 · 닫혔나는 늦게 읽어도 맞는 판정이라 뺀다
const 부정문장 = /않는다|않음|없다|사라진다|사라짐|닫힌다/;

/** 확인 문장이 금방 사라지는 문구가 뜨는 것을 보는 문장인가 */
export const 사라지는문구확인인가 = (문장: string): boolean => 사라지는문구.test(문장) && !부정문장.test(문장);

/**
 * 케이스가 사라지는 문구 확인만 못 읽고 끝났으면 그 문장. 같은 케이스의 다른 확인 문장이 하나 이상 Pass 이고 Fail 이 없어야 한다(동작은 서버 · 로그 확인 문장으로 Pass 했다).
 * 못 읽은 문장은 verify.unread 가 남긴 마지막 NA 문장이다. 아니면 null — 지금처럼 "수정할 케이스" Fail 이다
 */
export function 사라진문구만못읽음(확인들: readonly { statement?: unknown; status?: unknown }[]): string | null {
  const 못읽은 = 확인들.filter((x) => x.status === 'NA' && typeof x.statement === 'string').at(-1);
  if (못읽은 === undefined || !사라지는문구확인인가(못읽은.statement as string)) return null;
  return 확인들.some((x) => x.status === 'FAIL') || !확인들.some((x) => x.status === 'PASS') ? null : (못읽은.statement as string);
}

/** 이번 부름(`시작` 뒤)에 사라지는 문구 확인만 못 읽은 케이스 한 줄 — 없으면 null. 결과 요약에 이 줄을 싣게 한다(5-stable-app.md "기다림" 3) */
export function 사라진문구말(판들: ReadonlyMap<string, readonly 돌린판[]>, 시작: number): string | null {
  const 것들 = new Map<string, string>();
  for (const [열쇠, 들] of 판들)
    for (const 판 of 들.filter((p) => p.시작 >= 시작)) {
      if (판.사라진문구 !== undefined) 것들.set(열쇠.split('\0')[0]!.split('/').pop()!.replace(/\.spec\.ts$/, ''), 판.사라진문구);
      for (const c of 판.케이스들 ?? []) if (c.사라진문구 !== undefined) 것들.set(c.tcId, c.사라진문구);
    }
  if (것들.size === 0) return null;
  const 줄 = [...것들].map(([t, 문장]) => `${t}("${문장.slice(0, 40)}")`);
  return `사라지는 문구 못 읽음 ${것들.size}건 — 서버 확인은 Pass 라 다시 실행하지 않고 보류도 달지 않는다. 결과 요약에 "사라지는 문구 못 읽음:" 줄로 싣는다: ${줄.slice(0, 10).join(' · ')}${줄.length > 10 ? ` · 외 ${줄.length - 10}건` : ''}`;
}
