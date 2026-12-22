// 영역 번호(`CGP-FN-PLANT-012`) 매기기 — 고정 자리 셈 없이 지금 표 유지와 영역 끝 번호 다음만 쓰는 순수 함수 (도메인/작성 §3.6 「영역 번호」)
// 칸 · 덩이는 authoring-slots.ts 가 묶어 넘긴다 — 거꾸로 import 하면 순환이 생겨 타입만 받는다

import { 번호열머리 } from './authoring-conflicts-apply.js';
import { 번호찾기 } from './authoring-ledger.js';
import type { 덩이, 칸재료 } from './authoring-slots.js';

type 종류 = 덩이['종류'];

const 세자리 = (수: number) => String(수).padStart(3, '0');

/**
 * 덩이의 영역 코드 — 요구 번호의 영역이고, 미션 덩이는 요구 번호가 아니라 미션이라 출처에 적힌 첫 요구의 영역을 쓴다
 * (UI · 미션 케이스도 그 요구 영역을 받는다). 설계에 영역이 없으면 undefined
 */
export function 영역찾기(d: Pick<덩이, '요구' | '줄들'>, 요구영역: Readonly<Record<string, string>> = {}): string | undefined {
  const 직접 = 요구영역[d.요구];
  if (직접 !== undefined) return 직접;
  for (const 줄 of d.줄들) {
    for (const 번호 of 번호찾기(줄.출처).번호들) {
      const 영역 = 요구영역[번호];
      if (영역 !== undefined) return 영역;
    }
  }
  return undefined;
}

/**
 * 영역 번호 애플리케이션의 ③ 지금 표 유지와 ④ 새 번호. ① 물려받기는 호출한 쪽이 먼저 끝냈다.
 * 새 번호는 그 (종류, 영역) 번호열의 가장 큰 번호 다음이다 — 쓰인 번호(잡힌)에 든 번호는 다시 안 준다.
 * 덩이들은 칸 차례(원장 차례 → 축 → 항목 번호)로 정렬돼 와서, 처음 매길 때는 그 차례대로 001 부터 붙는다
 */
export function 영역번호매기기(
  덩이들: readonly 덩이[],
  번호: Map<덩이, string>,
  정하기: (d: 덩이, tcId: string) => void,
  잡힌: ReadonlySet<string>,
  재료: Pick<칸재료, '접두사' | '요구영역'>,
  tcId갈래: (tcId: string) => 종류,
  어긋남: string[],
  알림: string[],
): void {
  const { 접두사 } = 재료;
  const 열쇠 = (g: 종류, 영역: string) => `${g}|${영역}`;
  // 같은 영역 · 같은 종류의 번호만 지금 표에서 그대로 둔다. 영역 없는 옛 형태는 안 둔다 — 영역 번호 케이스는 늘 영역을 단다
  for (const d of 덩이들) {
    const 영역 = 영역찾기(d, 재료.요구영역);
    if (번호.has(d) || 영역 === undefined) continue;
    const 둘것 = d.줄들
      .map((줄) => 줄.tcId)
      .find((tcId) => {
        const 열 = 번호열머리(tcId);
        return 열 !== null && 열.머리 === 접두사 && 열.영역 === 영역 && 열.형태 !== '옛' && tcId갈래(tcId) === d.종류 && !잡힌.has(tcId);
      });
    if (둘것 !== undefined) 정하기(d, 둘것);
  }
  const 다음 = new Map<string, number>();
  for (const tcId of 잡힌) {
    const 열 = 번호열머리(tcId);
    if (열 === null || 열.머리 !== 접두사 || 열.영역 === undefined || 열.형태 === '옛') continue;
    const k = 열쇠(열.형태, 열.영역);
    다음.set(k, Math.max(다음.get(k) ?? 0, 열.번호));
  }
  const 알린영역 = new Set<string>();
  for (const d of 덩이들) {
    if (번호.has(d)) continue;
    const 영역 = 영역찾기(d, 재료.요구영역);
    if (영역 === undefined) {
      // 원장 번호가 아닌 덩이는 설계에 영역이 있을 수 없다 — 영역찾기가 출처의 원장 번호를 다 훑고도 못 찾았으니 출처에 번호를 적게 한다
      for (const 줄 of d.줄들) 어긋남.push(d.원장차례 === undefined ? `요구 줄 ${줄.차례 + 1} — 영역 번호 애플리케이션이라 출처에 영역이 있는 원장 번호를 하나 적는다` : `요구 줄 ${줄.차례 + 1} — ${d.요구} 의 영역이 설계(docs/cases/${접두사}.design.json)에 없다`);
      continue;
    }
    const k = 열쇠(d.종류, 영역);
    const 새 = (다음.get(k) ?? 0) + 1;
    if (새 > 999) {
      for (const 줄 of d.줄들) 어긋남.push(`요구 줄 ${줄.차례 + 1} — 새 번호가 999 를 넘는다`);
      if (!알린영역.has(영역)) {
        알린영역.add(영역);
        알림.push(`영역 ${영역} 가 999 를 넘는다 — 사람과 영역을 나눈다`);
      }
      continue;
    }
    다음.set(k, 새);
    정하기(d, `${접두사}-${d.종류}-${영역}-${세자리(새)}`);
  }
}
