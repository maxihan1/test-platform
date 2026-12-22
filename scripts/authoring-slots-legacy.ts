// 영역 번호가 아닌 애플리케이션의 번호 매기기 — 고정 자리 · 지금 표 유지 · 가장 큰 번호 다음 (도메인/작성 §3.6 「칸과 번호」). authoring-slots.ts 가 300줄을 넘어 뗐다
// 칸 · 덩이는 authoring-slots.ts 가 묶어 넘긴다 — 거꾸로 import 하면 순환이 생겨 타입만 받는다

import { TCID, 번호열쇠 } from '../apps/admin/src/catalog/rules.js';
import { 번호열머리 } from './authoring-conflicts-apply.js';
import type { 원장자리, 기능자리들 } from './authoring-slots-fn.js';
import type { 덩이 } from './authoring-slots.js';

type 종류 = 덩이['종류'];

const 세자리 = (수: number) => String(수).padStart(3, '0');

/**
 * ③ 고정 자리 · 지금 표에 이미 매긴 뒤 번호 유지 · ④ 가장 큰 번호 다음. ① 물려받기 · ② 옛 표 번호는 호출한 쪽이 먼저 끝냈다.
 * 다음 번호를 셀 때 영역 형식 tcId(`CGP-FN-PLANT-012`)는 건너뛴다 — 번호열이 따로라 일반 번호를 영역 번호 다음으로 밀면 안 된다
 */
export function 옛번호매기기(
  덩이들: readonly 덩이[],
  번호: Map<덩이, string>,
  정하기: (d: 덩이, tcId: string) => void,
  잡힌: ReadonlySet<string>,
  재료: { 접두사: string; 원장: readonly 원장자리[]; 기능: ReturnType<typeof 기능자리들>; 끝: Record<종류, number> },
  tcId갈래: (tcId: string) => 종류,
  어긋남: string[],
): void {
  const { 접두사, 원장, 기능, 끝 } = 재료;
  for (const d of 덩이들) {
    if (번호.has(d) || d.상태 !== '정식' || d.번째 !== 0 || d.원장차례 === undefined || 끝[d.종류] === 0) continue;
    const 자리 = d.종류 === 'UI' ? d.원장차례 : d.축 === 'UI' || d.축 === '미션' ? undefined : 기능.자리.get(d.요구)?.[d.축];
    if (자리 === undefined) continue;
    const 고정 = `${접두사}-${d.종류}-${세자리(자리)}`;
    if (!잡힌.has(번호열쇠(고정))) 정하기(d, 고정);
  }
  // 지금 표에 이미 매긴 뒤 번호는 둔다 — 앞 차례에 칸이 생길 때마다 다시 매기면 이미 쓴 케이스 파일과 어긋난다
  // 덩이 안에서 번호가 적힌 줄을 찾는다 — 첫 줄만 보면 같은 칸 앞자리에 새 줄을 끼울 때 번호가 밀린다(2026-10-04 spec-review)
  // 고정 범위 안이어도 요구 부분이 아닌 자리(확인 필요 항목 부분)면 둔다 — 작성 중 오류 추정 항목이 원장 끝에 붙어 범위가 늘자
  // 이미 쓴 보류 케이스 23건 번호가 밀렸다(GAME-F2-16 · #14672). 고정이 이번에 준 번호(잡힌)와 겹치면 그래도 고정이 먼저다
  const 요구자리: Record<종류, Set<number>> = { UI: new Set(), FN: new Set(), GS: new Set() };
  const 본 = new Set<string>();
  원장.forEach((h, i) => {
    if (본.has(h.번호)) return;
    본.add(h.번호);
    if (h.확인필요) return;
    요구자리.UI.add(i + 1);
    for (const 자리 of Object.values(기능.자리.get(h.번호) ?? {})) 요구자리.FN.add(자리);
  });
  const 둘만한가 = (d: 덩이, tcId: string) => {
    const 열 = 번호열머리(tcId);
    // 옛 형태(종류 글자 없음)는 안 둔다 — 새 번호는 -UI- · -FN- 을 단다(R17)
    if (!TCID.test(tcId) || 열?.머리 !== 접두사 || 열.형태 === '옛' || tcId갈래(tcId) !== d.종류) return false;
    // 미션 번호는 고정 자리가 없다 — 쓴 번호가 안 겹치면 둔다
    if (d.종류 === 'GS') return !잡힌.has(번호열쇠(tcId));
    return (열.번호 > 끝[d.종류] || !요구자리[d.종류].has(열.번호)) && !잡힌.has(번호열쇠(tcId));
  };
  for (const d of 덩이들) {
    if (번호.has(d)) continue;
    const 둘것 = d.줄들.map((줄) => 줄.tcId).find((tcId) => 둘만한가(d, tcId));
    if (둘것 !== undefined) 정하기(d, 둘것);
  }
  const 다음: Record<종류, number> = { UI: 끝.UI, FN: 끝.FN, GS: 0 };
  for (const 열쇠 of 잡힌) {
    const 열 = 번호열머리(열쇠);
    // GS 는 따로 센다 — 기능 다음 번호를 밀면 안 되고, 미션이 새 번호를 받을 때는 GS 끼리 센 최대 다음이다
    if (열 === null || 열.머리 !== 접두사 || 열.영역 !== undefined) continue;
    const 종류: 종류 = 열.형태 === 'UI' ? 'UI' : 열.형태 === 'GS' ? 'GS' : 'FN';
    다음[종류] = Math.max(다음[종류], 열.번호);
  }
  for (const d of 덩이들) {
    if (번호.has(d)) continue;
    다음[d.종류] += 1;
    if (다음[d.종류] > 999) {
      for (const 줄 of d.줄들) 어긋남.push(`요구 줄 ${줄.차례 + 1} — 새 번호가 999 를 넘는다`);
      continue;
    }
    정하기(d, `${접두사}-${d.종류}-${세자리(다음[d.종류])}`);
  }
}
