// 커버리지 항목 검사 — 얼린 설계의 항목 하나가 케이스 하나로 덮였는지 요구사항 표의 「항목」 열과 비교한다 (도메인/작성 §3.6 「AI 구조화 설계」 「커버리지 항목」)
// 표 글은 모른다 — 읽기는 authoring-ledger-check.ts 가 하고 읽은 줄을 넘긴다(거꾸로 import 하면 순환이 생긴다)

import { 번호찾기 } from './authoring-ledger.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';
import { type 표줄, 기준줄열쇠, 오류추정줄인가, 줄상태, 화면잡이줄인가 } from './authoring-slots.js';

/** 「항목」 열을 실은 표 줄 — 열이 없는 옛 표는 항목이 없다 */
export type 항목줄 = 표줄 & { 항목?: string };

const 빈표시 = new Set(['', '-', '—', '–', '없음']);

/** 항목 칸 글 → 항목 번호들. 쉼표 · 가운뎃점 · 빈칸으로 나눠 읽는다 */
export const 항목번호들 = (글: string | undefined): string[] =>
  (글 ?? '').split(/[,·/+\s]+/).map((t) => t.trim().toUpperCase()).filter((t) => !빈표시.has(t));

/** 항목에 닿는 줄만 — UI · 미션 · 버튼 반응 · 제거함은 커버리지 항목이 아니다(R19 · 칸 규칙 그대로). 오류 추정 줄은 기법이 오류 추정인 항목만 채운다 */
const 항목줄인가 = (줄: 항목줄): boolean =>
  줄.축.trim() !== 'UI' && 줄.축.trim() !== '미션' && (오류추정줄인가(줄.출처) || !화면잡이줄인가(줄.출처)) && !줄.tcId.startsWith('제거함(');

/**
 * 커버리지 오류 — `<요구> <항목> — <무엇>` 줄들. 얼림은 안 보는 요구(제외 · 줄이 없는 요구 · 줄이 전부 기준 줄인 요구)를 뺀 설계다.
 * ① 항목마다 줄이 있어야 한다 ② 케이스(tcId) 하나가 항목 둘 이상을 덮으면 안 된다
 * ③ 정식 비기준 경계 · 예외 줄은 항목 열이 차 있어야 하고, 어느 줄이든 설계에 없는 번호를 적으면 안 된다.
 * 상태 표시 줄 · 기준 줄은 ③ 을 안 받는다(지금 칸 규칙 그대로) — 그래도 ① ② 는 그 줄도 센다
 * ④ 새로 쓴 정식 정상 줄이 있는 요구는 설계에 정상 항목이 하나는 있어야 한다. 물려받음(main 에 얼린 설계를 그대로 쓰는 요구)은 AI 가 설계를 못 바꿔서 안 본다
 */
export function 커버리지검사(얼림: 얼린설계, 줄들: readonly 항목줄[], 기준줄: ReadonlySet<string>, 물려받음: ReadonlySet<string> = new Set()): string[] {
  const 설계 = new Map(얼림.요구.map((r) => [r.번호, new Map(r.항목.map((h) => [h.번호, h]))]));
  const 오류: string[] = [];
  const 덮음 = new Map<string, Set<string>>();
  const 케이스항목 = new Map<string, Set<string>>();
  const 덮기 = (요구: string, 번호: string) => 덮음.set(요구, (덮음.get(요구) ?? new Set<string>()).add(번호));
  const 정상줄요구 = new Set<string>();
  for (const 줄 of 줄들) {
    if (!항목줄인가(줄)) continue;
    const 오류추정 = 오류추정줄인가(줄.출처);
    const [요구, ...뒤번호] = 번호찾기(줄.출처).번호들;
    // API 줄은 요구사항 번호 뒤에 같이 적는다(tpx-cases api.md). 응답 코드 하나가 항목 하나라 그 API 줄의 항목은 이 줄이 커버하고, 케이스의 항목 수에는 안 센다(AFX-F3-01 D9).
    // 항목이 둘 이상인 API 줄은 어느 것을 커버했는지 몰라 안 친다. 그 API 줄을 첫 번호로 적은 줄이 항목 열로 커버한다
    if (!오류추정) {
      for (const 번호 of 뒤번호) {
        const 항목번호 = 번호.startsWith('API ') ? [...(설계.get(번호)?.keys() ?? [])] : [];
        if (항목번호.length === 1) 덮기(번호, 항목번호[0] ?? '');
      }
    }
    const 항목들 = 설계.get(요구 ?? '');
    if (요구 === undefined || 항목들 === undefined) continue;
    const 번호들 = 항목번호들(줄.항목);
    const 새줄 = 줄상태(줄.출처) === '정식' && !기준줄.has(기준줄열쇠(줄));
    if (새줄 && 줄.축.trim() === '정상' && !물려받음.has(요구)) 정상줄요구.add(요구);
    if (새줄 && 번호들.length === 0 && (줄.축.trim() === '경계' || 줄.축.trim() === '예외')) {
      오류.push(`${요구} — ${줄.축.trim()} 줄(${줄.tcId === '' ? `표 ${String(줄.차례 + 1)}째 줄` : 줄.tcId})의 항목 열이 비었다. 그 줄이 덮는 설계 항목 번호를 적는다`);
    }
    for (const 번호 of 번호들) {
      // 오류 추정 줄은 점검 목록으로 찌른 줄이라 설계가 요구한 틀린 입력은 못 채운다
      if (!항목들.has(번호) || (오류추정 && 항목들.get(번호)?.기법 !== '오류 추정')) {
        if (새줄) 오류.push(`${요구} ${번호} — 설계에 없는 항목이다. 설계의 항목 번호(${[...항목들.keys()].join(' · ')})를 적는다`);
        continue;
      }
      덮기(요구, 번호);
      if (줄.tcId !== '') 케이스항목.set(줄.tcId, (케이스항목.get(줄.tcId) ?? new Set<string>()).add(`${요구} ${번호}`));
    }
  }
  // 정상 동작이 하나뿐인 요구도 항목 하나다. 정상 줄을 썼는데 정상 항목이 없으면 동작 셋을 케이스 하나로 묶어도 안 잡힌다
  for (const 요구 of 정상줄요구) {
    if (![...(설계.get(요구)?.values() ?? [])].some((h) => h.축 === '정상')) 오류.push(`${요구} — 정상 줄이 있는데 설계에 정상 항목이 없다. 동작마다 정상 항목을 더해 다시 얼리고 항목 열에 적는다`);
  }
  for (const [요구, 항목들] of 설계) {
    for (const [번호, h] of 항목들) {
      if (!(덮음.get(요구)?.has(번호) ?? false)) 오류.push(`${요구} ${번호} — 케이스가 없다(${h.축} 「${h.값}」). 줄을 더하고 항목 열에 ${번호} 를 적는다`);
    }
  }
  for (const [tcId, 덮은것] of 케이스항목) {
    if (덮은것.size > 1) 오류.push(`${[...덮은것][0] ?? tcId} — 케이스 ${tcId} 가 항목 ${String(덮은것.size)}개(${[...덮은것].join(' · ')})를 덮는다. 케이스 하나는 항목 하나다`);
  }
  return 오류;
}
