// 앱 기획서 맞대기 표의 항목 검사 둘 — 서로 다른 화면의 배운 줄을 한 항목에 묶었나 · "앱에만" 항목의 화면 근거가 배운 줄 문장에 있나 (도메인/작성 §3.6 "★ 앱 배우기" 장치 ③)
// authoring-app-compare.ts 가 300줄에 닿아 떼어 냈다. 게임 authoring-learn-prd-row.ts 의 "여러대상" 과 같은 생각이다

import type { 맞대기항목 } from './authoring-app-compare.js';
import type { 앱배운줄 } from './authoring-app-learned.js';
import { 행사이 } from './authoring-learn-prd-row.js';

const 지침 = 'tpx-cases references/requirement-granularity.md';
const 빼기 = (글: string): string => 글.replace(/<[^>]*>/g, '').replace(/\s+/g, '');

/**
 * 같음 · 다름 항목에 서로 다른 화면 키의 배운 줄이 둘 이상 붙었나. 대상(화면) 하나 = 항목 하나다.
 * 흐름(FLOW)은 여러 화면을 지나는 일이라 빼고, 두 화면이 서로 맞는지 말하는 행 사이 규칙 문장도 뺀다
 */
export function 여러화면묶음(항목들: readonly 맞대기항목[], 줄: ReadonlyMap<string, 앱배운줄>, 문장: (번호: string) => string): string[] {
  return 항목들.flatMap((x) => {
    const 줄들 = x.갈래 === '기획서에만' ? [] : x.배운줄.flatMap((k) => 줄.get(k) ?? []);
    const 화면들 = [...new Set(줄들.flatMap((l) => (l.screen === null ? [] : [l.screen])))];
    if (화면들.length < 2 || 줄들.some((l) => l.kind === 'FLOW') || 행사이.test(문장(x.요구))) return [];
    return [`${x.요구}(${x.갈래}) — 서로 다른 화면 ${String(화면들.length)}개(${화면들.slice(0, 5).join(' · ')})의 배운 줄을 한 항목에 묶었다. 화면 하나 = 항목 하나로 나눈다(${지침})`];
  });
}

/** "앱에만" 으로 더한 항목의 근거 "화면" quote 가 그 배운 줄의 문장이나 이름에 그대로 들어 있나 — 문장을 다시 쓰며 없던 말이 근거로 들어가지 않게 */
export function 앱에만근거글(자리: string, 번호: string, 배운줄열쇠: string, 줄: 앱배운줄 | undefined, 근거들: readonly { from: string; ref?: string; quote: string }[]): string[] {
  if (줄 === undefined) return [];
  const 글 = 빼기(`${줄.learned.text} ${줄.name}`);
  // ref 가 그 줄의 화면 키인 근거만 본다 — crawl 파일에서 온 둘째 화면 근거는 그 줄의 문장이 아니다(app.md §6)
  return 근거들.filter((b) => b.from === '화면' && 줄.screen !== null && b.ref === 줄.screen && !글.includes(빼기(b.quote))).map((b) => `${자리} — ${번호} 의 화면 근거 "${b.quote.slice(0, 40)}" 이 배운 줄 ${배운줄열쇠} 의 문장에 없다. 근거는 그 줄의 문장을 그대로 옮긴다`);
}
