// 요구 하나의 보류를 「아직 계정이 없는 역할」 · 「계정은 넣었고 이어 작성만 남은 역할」 · 「가이드에 준비 경로가 없음」으로 가른다 — 화면 줄과 추적표 엑셀이 같이 쓴다 (도메인/작성 §3.6 「★ 역할별 계정」 「보이는 셋」 · 「★ 준비 경로 요청」)

/** 원장 대조의 제외 종류 이름 — 셈 `excluded` 의 키. 화면 글자가 아니라 서버가 주는 값이다 */
export const 계정미등록종류 = '계정 미등록';
export const 준비없음종류 = '준비 경로 없음';

export interface 보류모양 {
  reqs: Record<string, string[]>;
  roles: { role: string; registered: boolean }[];
  /** 번호 → 만들 상태. guideSaved 는 그 제외를 적은 작성 뒤에 가이드를 저장했나 */
  prep?: { reqs: Record<string, string>; guideSaved: boolean };
}

export interface 줄보류 {
  미등록: string[];
  등록됨: string[];
  /** 가이드에 준비 경로가 없어 못 쓴 요구면 그 상태와 가이드를 그 뒤에 저장했나 */
  준비?: { 상태: string; 가이드저장: boolean };
}

/** 이 요구가 보류가 아니면 null */
export function 줄보류of(held: 보류모양, reqId: string): 줄보류 | null {
  const 역할들 = held.reqs[reqId] ?? [];
  const 상태 = held.prep?.reqs[reqId];
  if (역할들.length === 0 && 상태 === undefined) return null;
  const 등록 = new Set(held.roles.filter((r) => r.registered).map((r) => r.role));
  return {
    미등록: 역할들.filter((r) => !등록.has(r)),
    등록됨: 역할들.filter((r) => 등록.has(r)),
    ...(상태 === undefined ? {} : { 준비: { 상태, 가이드저장: held.prep?.guideSaved === true } }),
  };
}

/** 같은 상태끼리 묶어 센다 — 많은 것 먼저. 카드와 작성 상세가 같은 줄을 보인다 */
export function 준비묶음(reqs: Record<string, string>): { 상태: string; 번호들: string[] }[] {
  const 묶음 = new Map<string, string[]>();
  for (const [번호, 상태] of Object.entries(reqs)) 묶음.set(상태, [...(묶음.get(상태) ?? []), 번호]);
  return [...묶음]
    .map(([상태, 번호들]) => ({ 상태, 번호들: 번호들.sort() }))
    .sort((a, b) => b.번호들.length - a.번호들.length || a.상태.localeCompare(b.상태, 'ko'));
}
