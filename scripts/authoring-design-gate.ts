// 관문 0 의 설계 줄 — `npm run check:ledger -- --agent` 가 찍는 설계 · 커버리지 · 기법 줄과 막힘 여부를 정한다. ledger.ts 가 이 함수 하나만 부른다

import { 얼린설계읽기 } from './authoring-design-ai.js';
import { type 설계항목, 설계대조, 설계요약줄 } from './authoring-design-check.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';
import { 설계거절행들, 요구줄들 } from './authoring-ledger-check.js';
import { 기법대조 } from './authoring-technique-check.js';

/**
 * 설계 대조 줄과 막힘 여부. `설계글` 은 docs/cases/<접두사>.design.json 글(없으면 null), `기준설계` 는 원장 사본의 기준설계 키(없으면 undefined).
 * 케이스 글을 주면(`--tests`) 기법 어긋남도 본다. 줄 형태는 올리기 판정과 같은 말이다 (작성 §3.6 「관문 0」)
 */
export function 설계관문(입력: {
  원장: readonly 설계항목[];
  표글: string;
  제외번호: ReadonlySet<string>;
  기준줄: readonly string[];
  설계글: string | null;
  기준설계?: unknown;
  케이스글?: ReadonlyMap<string, string>;
}): { 줄: string[]; 막힘: boolean } {
  const 앞줄: string[] = [];
  let 기준: 얼린설계 | null = null;
  if (입력.기준설계 !== undefined && 입력.기준설계 !== null) {
    const 읽은 = 얼린설계읽기(입력.기준설계);
    if (읽은.오류.length > 0) 앞줄.push(...읽은.오류.map((m) => `설계 형식 오류: 기준 설계 ${m}`));
    else 기준 = 읽은.설계;
  }
  const 줄들 = 요구줄들(입력.표글);
  const 기준줄 = new Set(입력.기준줄);
  const 설계 = 설계대조(입력.원장, 줄들, 설계거절행들(입력.표글), 입력.제외번호, 기준줄, { 글: 입력.설계글, 기준 });
  const 줄 = [설계요약줄(입력.원장.length, 설계), ...앞줄];
  if (설계.빠짐.length > 0) 줄.push(`설계 칸 빠짐: ${설계.빠짐.join(' · ')}`);
  for (const m of 설계.형식오류) 줄.push(`설계 형식 오류: ${m}`);
  for (const m of 설계.커버리지) 줄.push(`커버리지: ${m}`);
  if (설계.거절.length > 0) 줄.push(`설계 거절: ${설계.거절.join(' · ')}`);
  // 기법은 케이스 파일을 읽어야 본다 — 자식이 케이스를 쓴 뒤 --tests 와 함께 부른다 (작성 §3.6 「기법 어긋남」)
  const 기법 = 입력.케이스글 === undefined ? [] : 기법대조(입력.원장, 줄들, 입력.케이스글, 기준줄, 설계.얼림);
  for (const m of 기법) 줄.push(`기법 어긋남: ${m}`);
  return { 줄, 막힘: 앞줄.length > 0 || 설계.빠짐.length > 0 || 설계.형식오류.length > 0 || 설계.커버리지.length > 0 || 기법.length > 0 };
}
