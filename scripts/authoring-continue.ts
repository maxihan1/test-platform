// 남은 요구로 이어 작성 — 에이전트가 기준(main) 표로 남은 번호를 세고 자식에게 절을 준다 (도메인/작성 §3.6 「★ 원장」 「남은 요구로 이어 작성」)
// 저장된 셈(later · missing)은 쓰지 않는다 — 사본이라 사람이 병합 뒤 표를 고치면 낡는다. 판단은 여기 순수 함수, 읽기 · 쓰기는 authoring-ledger-io

import { TCID } from '../apps/admin/src/catalog/rules.js';
import type { 원장 } from './authoring-ledger.js';
import { type 기준결정, 덮는번호들, 요구줄들, 원장대조, 제외번호들 } from './authoring-ledger-check.js';

/** 자식에게 주는 남은 번호 사본 — 자료 폴더 안. 판정은 에이전트 메모리의 원장으로 한다(자식이 고쳐도 안 흔들린다) */
export const 이어작성사본이름 = 'continue.json';

/** 이어 작성 요청 params.heldLater — 서버가 원본 반영의 「다음에 작성」 보류 tcId 를 싣는다(재실행도 물려받는다). 모양이 틀린 값은 버린다 */
export function 다시쓸읽기(것: { params?: unknown }): string[] {
  const v = (것.params as { heldLater?: unknown } | undefined)?.heldLater;
  return Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : [];
}
/** 이어 작성 요청 params.prepRetry — 서버가 만들 때 "원본 작성이 받은 가이드 버전 < 지금 가이드 버전"이면 참으로 싣는다. 모양이 틀리면 거짓 */
export function 준비다시읽기(것: { params?: unknown }): boolean {
  return (것.params as { prepRetry?: unknown } | undefined)?.prepRetry === true;
}
/** 줄 프롬프트에 싣는 번호 수 — 나머지는 사본에서 읽는다. 124개를 다 실으면 프롬프트가 번호로 찬다 */
const 절에싣는수 = 20;

export interface 이어작성입력 {
  원본: number;
  남은: string[];
  /** 다시 쓸 넘긴 케이스 tcId. 없으면 키가 없다 */
  다시쓸?: string[];
  /** 넘긴 케이스가 커버하던 요구사항 번호. 남은 번호와 겹치지 않는다. 모니터 목표 · 앱 비교 범위가 이어 작성이 맡은 번호로 센다(학습번호들). 사본(continue.json)에는 싣지 않는다 */
  다시쓸번호?: string[];
  사본: string;
}

/** [다음에 작성]으로 넘긴 케이스 한 건과 그 "제거함(tcId)" 줄들이 커버하던 번호 */
export type 넘긴케이스 = NonNullable<기준결정['다시쓸']>[number];
const 제거한tcId = (tcId: string) => /^제거함\((.+)\)$/.exec(tcId)?.[1];

/**
 * 기준 표에서 넘긴 케이스(params.heldLater)의 "제거함(tcId)" 줄을 찾는다. 번호는 덮는번호들로 센다. 다시 쓴 줄이 커버하는지 같은 함수로 보려는 것이다.
 * `원장번호` 를 주면 지금 기획서에 없는 번호는 뺀다. 없는 요구사항으로 다시 쓰라고 하면 자식이 쓸 수 없어 업로드 거절만 되풀이된다.
 * 줄이 없거나(반영 뒤 사람이 표를 수정했다) 남는 번호가 없는 tcId 는 `없음` 이다. 다시 쓸 수 없어 PR 본문 · 막힘 사유로 사람에게 보인다
 */
export function 넘긴케이스들(표글: string, 넘긴: ReadonlySet<string>, 원장번호?: ReadonlySet<string>): { 있음: 넘긴케이스[]; 없음: string[] } {
  const 번호 = new Map<string, Set<string>>();
  for (const 줄 of 요구줄들(표글)) {
    const t = 제거한tcId(줄.tcId);
    if (t !== undefined && 넘긴.has(t)) 번호.set(t, new Set([...(번호.get(t) ?? []), ...덮는번호들(줄.출처).filter((b) => 원장번호?.has(b) ?? true)]));
  }
  const 있음 = [...번호].filter(([, 번호들]) => 번호들.size > 0).map(([tcId, 번호들]) => ({ tcId, 번호들: [...번호들] }));
  return { 있음, 없음: [...넘긴].filter((t) => !있음.some((k) => k.tcId === t)) };
}

/**
 * 아직 다시 쓰지 않은 넘긴 케이스. 표에 "제거함(tcId)" 줄이 남았거나, 그 줄이 커버하던 번호를 새 케이스 줄이 커버하지 않으면 남은 것이다.
 * 새 케이스 줄은 기준에 없던 tcId(`쓰인` 밖)이고 `있는케이스` 를 주면 케이스 파일도 있어야 한다.
 * 같은 요구사항의 기존 케이스가 그 번호를 커버해도 다시 쓴 것으로 치지 않는다. 번호로만 봐서 넘긴 케이스 38건이 누락됐다 (D6)
 * 새 케이스 줄 하나는 넘긴 케이스 하나로만 센다. 같은 번호의 넘긴 케이스 둘 가운데 하나만 다시 쓰고 다른 줄을 지웠을 때 둘 다 쓴 것으로 치지 않게 번호마다 새 줄 수를 덜어 간다.
 * 어느 줄이 어느 넘긴 케이스인지는 모른다. 그래서 거절 글은 tcId 뒤에 요구사항 번호를 적어 그 번호로 새 줄을 더하게 한다
 */
export function 다시쓸남음(표글: string, 넘긴: readonly 넘긴케이스[], 쓰인: ReadonlySet<string>, 있는케이스?: ReadonlySet<string>): 넘긴케이스[] {
  const 줄들 = 요구줄들(표글);
  const 남은줄 = new Set(줄들.map((줄) => 제거한tcId(줄.tcId)));
  const 새줄수 = new Map<string, number>();
  for (const 줄 of 줄들.filter((줄) => TCID.test(줄.tcId) && !쓰인.has(줄.tcId) && (있는케이스?.has(줄.tcId) ?? true))) for (const b of 덮는번호들(줄.출처)) 새줄수.set(b, (새줄수.get(b) ?? 0) + 1);
  return 넘긴.filter((k) => {
    if (남은줄.has(k.tcId) || k.번호들.some((b) => (새줄수.get(b) ?? 0) === 0)) return true;
    for (const b of k.번호들) 새줄수.set(b, (새줄수.get(b) ?? 0) - 1);
    return false;
  });
}

/**
 * 남은 번호 — 원장 가운데 기준 표에서 「빠짐」이거나 「다음 요청」 제외이거나 역할 계정이 이제 있는 「계정 미등록」인 것, 원장 순서로.
 * "준비 경로 없음"은 서버가 가이드를 그 뒤에 저장했다고 본 이어 작성(`준비다시` · params.prepRetry)에서만 든다. 가이드가 그대로면 또 같은 제외만 쓴다.
 * 이 줄은 같은 번호에 케이스가 있어도 든다. 그 밖에 케이스로 덮은 것 · 닫힌 제외(되돌릴 수 없음 · 자료 없음 · 요구 아님 · 기준 표에 있던 사람이 뺌)는 앞 요청이 끝낸 것이다.
 * 올리기 판정과 같은 대조(에이전트 모드)를 쓴다 — 둘이 다르면 셈에 남은 것이 이어 작성에서 안 잡히거나 그 반대가 된다
 */
export function 남은번호(
  원장값: 원장,
  표글: string,
  있는케이스: Set<string>,
  기준: Pick<기준결정, '사람이뺌' | '다음요청' | '제거함'>,
  등록역할?: Set<string>,
  준비다시 = false,
): string[] {
  const r = 원장대조(원장값.항목, 표글, { 있는케이스, 에이전트: true, 사람이뺌: 기준.사람이뺌, 다음요청: 기준.다음요청, 제거함: 기준.제거함 });
  // 계정 미등록은 그 역할 계정을 이제 넣었을 때만 남은 번호다 — 계정이 없는 채로 다시 맡기면 또 보류만 쓴다
  const 계정등록 = [...r.계정보류].filter(([, 역할]) => 등록역할?.has(역할) ?? false).map(([b]) => b);
  // 준비 경로 없음은 표를 그대로 읽는다. 집계(r.제외번호)는 케이스가 있는 번호를 빼는데, API 는 "일반 회원이면 403" 케이스를 쓰고 정상 동작만 이 제외로 남긴다 (작성-케이스 "★ 준비 경로 요청" · 2026-12-18)
  const 준비 = 준비다시 ? [...제외번호들(표글, '준비 경로 없음')] : [];
  const 남음 = new Set([...r.빠짐, ...[...r.제외번호].filter(([, 종류]) => 종류 === '다음 요청').map(([b]) => b), ...계정등록, ...준비]);
  return 원장값.항목.map((h) => h.번호).filter((b) => 남음.has(b));
}

/**
 * 자식을 띄우지 않고 FAILED 로 끝낼 이유. 없으면 null.
 * 끝났다는 뜻으로 적고 폐기를 권한다 — 폐기하면 원본이 풀린다(게이트 1 사용자 — 실패로 닫고 안내). 설정 · 자료 문제라 다시 해도 같다
 */
export function 이어작성막힘(원장값: 원장 | { 없음: string }, 남은: string[], 넘긴: { 다시쓸: number; 없음: readonly string[] } = { 다시쓸: 0, 없음: [] }): string | null {
  if ('없음' in 원장값) return `원장이 없어 남은 요구를 모른다 — ${원장값.없음}. 이 요청은 폐기해도 된다`;
  if (남은.length === 0 && 넘긴.다시쓸 === 0) {
    const 줄없음 = 넘긴.없음.length === 0 ? '' : `. [다음에 작성]으로 넘긴 케이스 ${넘긴.없음.join(' · ')} 는 기준 표에 "제거함" 줄이 없거나(반영 뒤 사람이 표를 수정했다) 그 요구사항이 지금 기획서에 없어 다시 쓸 수 없다`;
    return `남은 요구가 없다 — 앞 요청들이 기획서 요구를 모두 케이스로 만들었거나 제외했다${줄없음}. 이 요청은 폐기해도 된다`;
  }
  return null;
}

/** 줄 프롬프트의 이어 작성 절. 무엇을 어떻게 하는지는 자식 스킬 참고 파일이 정본이다 */
export function 이어작성절(입력: 이어작성입력): string[] {
  const 앞 = (목록: readonly string[]) => `${목록.slice(0, 절에싣는수).join(' · ')}${목록.length > 절에싣는수 ? ' …(전체는 사본)' : ''}`;
  const 다시쓸 = 입력.다시쓸 ?? [];
  return [
    '',
    '--- 이어 작성 ---',
    `이 요청은 작성 요청 ${String(입력.원본)} 이 반영된 뒤 남은 것만 맡는다.`,
    ...(입력.남은.length === 0 ? [] : [`남은 요구사항 ${String(입력.남은.length)}건: ${앞(입력.남은)}`]),
    ...(다시쓸.length === 0 ? [] : [`[다음에 작성]으로 넘긴 케이스 ${String(다시쓸.length)}건(표의 "제거함(tcId)" 줄을 새 번호로 다시 쓴다): ${앞(다시쓸)}`]),
    `전체 목록: ${입력.사본}`,
    '`.claude/skills/tpx-author/references/continue.md` 를 먼저 읽고 따라라. 표의 다른 줄과 앞 요청의 케이스는 손대지 마라.',
  ];
}
