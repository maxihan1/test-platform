// 반영 때 design.json · device-plan.json · 도우미 가이드를 열쇠(요구 번호 · 데이터 이름 · 줄 번호 · 도우미 이름)별 세 판으로 합친다 — 같은 애플리케이션의 두 요청이 각자 더한 것을 둘 다 살린다 (AFX D3 · R12 · PRP-F0-01)
// git 의 줄 단위 합치기는 같은 자리에 더한 두 요구를 충돌로 보고, 깨끗이 합쳐도 JSON 이 깨질 수 있어 늘 다시 쓴다

import { type 계획줄, type 나누기계획, 계획모양 } from '../apps/admin/src/catalog/devicePlan.js';
import { 얼린글, 얼린설계읽기 } from './authoring-design-ai.js';
import { 계획틀림이름인가 } from './authoring-phone-plan.js';

/** 한쪽만 바꾼 열쇠는 그쪽, 양쪽이 같게 바꿨으면 그대로, 다르게 바꿨으면 `풀기` 가 푼 것이고 못 풀면 충돌. 지운 것도 바꾼 것이다(지운 쪽이 있으면 풀지 않는다). 차례는 main 차례 뒤에 요청에만 있는 것 */
export function 열쇠별합치기<T>(
  바탕: readonly T[], main: readonly T[], 요청: readonly T[], 열쇠: (x: T) => string, 풀기: (바탕: T | undefined, main: T, 요청: T) => T | null = () => null,
): { 목록: T[] } | { 충돌: string[] } {
  const 글 = (목록: readonly T[]) => new Map(목록.map((x) => [열쇠(x), JSON.stringify(x)] as const));
  const [바, 메, 요] = [글(바탕), 글(main), 글(요청)];
  const 것 = (목록: readonly T[]) => new Map(목록.map((x) => [열쇠(x), x] as const));
  const [바것, 메것, 요것] = [것(바탕), 것(main), 것(요청)];
  const 목록: T[] = [];
  const 충돌: string[] = [];
  for (const k of new Set([...메.keys(), ...요.keys(), ...바.keys()])) {
    const [b, m, r] = [바.get(k), 메.get(k), 요.get(k)];
    const 고른 = m === r || r === b ? 메것.get(k) : m === b ? 요것.get(k) : m === undefined || r === undefined ? null : 풀기(바것.get(k), 메것.get(k)!, 요것.get(k)!);
    if (고른 === null) 충돌.push(k);
    else if (고른 !== undefined) 목록.push(고른);
  }
  return 충돌.length > 0 ? { 충돌 } : { 목록 };
}

type 합친글 = { 글: string } | { 사유: string };

/** 얼린 설계 세 판 → 요구 단위로 합친 글. 바탕이 없으면(두 요청이 각자 처음 얼림) 빈 설계다 */
export function 설계합치기(바탕: string | null, main: string, 요청: string): 합친글 {
  const 읽기 = (글: string) => {
    try {
      const r = 얼린설계읽기(JSON.parse(글));
      return r.오류.length > 0 ? null : r.설계.요구;
    } catch {
      return null;
    }
  };
  const [바, 메, 요] = [바탕 === null ? [] : 읽기(바탕), 읽기(main), 읽기(요청)];
  if (바 === null || 메 === null || 요 === null) return { 사유: '설계(design.json)를 못 읽어 반영하지 못했다' };
  const r = 열쇠별합치기(바, 메, 요, (x) => x.번호);
  return '충돌' in r ? { 사유: `main 과 이 요청이 같은 요구사항의 설계를 다르게 얼렸다 — ${r.충돌.slice(0, 5).join(' · ')}` } : { 글: 얼린글({ 요구: r.목록 }) };
}

/**
 * 도우미 가이드 세 버전 → `## <도우미 이름>` 항목 단위로 합친 글 (PRP-F0-01 · tpx-cases helpers.md).
 * 두 요청이 같은 자리 뒤에 각자 도우미를 더하면 git 이 충돌로 봐서 케이스를 다시 작성했다. 항목 끝 빈 줄은 비교하지 않는다.
 * 첫 항목 앞 머리말(제목 줄)은 항목이 아니다 — 두 요청이 각자 처음 만들면 제목이 달라 늘 충돌이라 main 것을 남기고 맨 앞에 둔다
 */
export function 도우미가이드합치기(바탕: string | null, main: string, 요청: string): 합친글 {
  const 나누기 = (글: string) => {
    const [머리 = '', ...덩이들] = 글.split(/^(?=## )/m);
    const 시작이항목 = 머리.startsWith('## ');
    const 항목들 = (시작이항목 ? [머리, ...덩이들] : 덩이들).map((덩이) => ({ 이름: /^## (.*)/.exec(덩이)![1]!.trim(), 글: 덩이.trimEnd() }));
    return { 머리: 시작이항목 ? '' : 머리.trimEnd(), 항목들 };
  };
  const [바, 메, 요] = [나누기(바탕 ?? ''), 나누기(main), 나누기(요청)];
  // 같은 이름이 두 번이면 열쇠로 묶을 때 앞 항목이 말없이 사라진다
  const 두번 = [메, 요].flatMap((판) => 판.항목들.map((x) => x.이름).filter((이름, i, 이름들) => 이름들.indexOf(이름) !== i));
  if (두번.length > 0) return { 사유: `도우미 가이드에 같은 도우미 항목이 두 번 있다 — ${[...new Set(두번)].slice(0, 5).join(' · ')}` };
  const r = 열쇠별합치기(바.항목들, 메.항목들, 요.항목들, (x) => x.이름);
  if ('충돌' in r) return { 사유: `main 과 이 요청이 도우미 가이드의 같은 항목을 다르게 고쳤다 — ${r.충돌.slice(0, 5).join(' · ')}` };
  return { 글: `${[메.머리 || 요.머리, ...r.목록.map((x) => x.글)].filter((x) => x !== '').join('\n\n')}\n` };
}

/**
 * 작성 중 실행 확인은 두 요청이 같은 줄의 writes 에 각자 계획 틀림 이름을 더할 수 있다(그 줄이 두 작성에서 다 같이 돌았다). 그 이름을 뺀 줄끼리 합쳐지면 둘 다 남긴다 (AFX 2-1).
 * 계획 틀림 이름도 세 버전으로 본다. 한쪽이 더한 이름은 남기고, 바탕에 있던 이름은 양쪽에 다 남았을 때만 둔다. 한쪽이 data 와 같이 지운 이름이 살아나면 합친 계획이 깨진다.
 * 공통 조상은 모양 검사를 안 해 writes 가 배열이 아닐 수 있다
 */
function 틀림이름합치기(바탕: 계획줄 | undefined, main: 계획줄, 요청: 계획줄): 계획줄 | null {
  const 뺀글 = (u: 계획줄 | undefined) => JSON.stringify(u !== undefined && Array.isArray(u.writes) ? { ...u, writes: u.writes.filter((w) => !계획틀림이름인가(w)) } : u);
  const [b, m, r] = [뺀글(바탕), 뺀글(main), 뺀글(요청)];
  if (m !== r && r !== b && m !== b) return null;
  const 고른 = m === b && r !== b ? 요청 : main;
  const 자동 = (u: 계획줄 | undefined) => (u !== undefined && Array.isArray(u.writes) ? u.writes.filter(계획틀림이름인가) : []);
  const [바자, 메자, 요자] = [자동(바탕), 자동(main), 자동(요청)];
  const 남길 = new Set([...메자, ...요자].filter((w) => !바자.includes(w) || (메자.includes(w) && 요자.includes(w))));
  return { ...고른, writes: [...고른.writes.filter((w) => !계획틀림이름인가(w) || 남길.has(w)), ...[...남길].filter((w) => !고른.writes.includes(w))] };
}

/** 나누기 계획 세 판 → 데이터는 이름 · 줄은 번호 단위로 합친 글. 합친 뒤 줄이 없는 데이터를 가리키면 사유 */
export function 계획합치기(바탕: string | null, main: string, 요청: string): 합친글 {
  const 읽기 = (글: string): 나누기계획 | null => {
    try {
      const 값 = JSON.parse(글) as unknown;
      // 줄 번호는 폴더 케이스와 안 비교한다 — 그 검사는 카탈로그 스캔 · 계획 검사가 한다
      const ids = new Set(Array.isArray((값 as { units?: unknown }).units) ? (값 as { units: { id?: unknown }[] }).units.map((u) => String(u.id)) : []);
      return 계획모양(값, ids).계획;
    } catch {
      return null;
    }
  };
  // 공통 조상은 비교할 재료일 뿐이라 모양 검사를 하지 않는다 — 옛 계획이 틀렸다고 양쪽이 고친 것까지 못 합치면 그 애플리케이션의 반영이 손으로 고칠 때까지 막힌다
  const 바탕읽기 = (글: string | null): 나누기계획 => {
    try {
      const 값 = (글 === null ? {} : JSON.parse(글)) as { data?: unknown; units?: unknown };
      return { data: Array.isArray(값.data) ? (값.data as 나누기계획['data']) : [], units: Array.isArray(값.units) ? (값.units as 나누기계획['units']) : [] };
    } catch {
      return { data: [], units: [] };
    }
  };
  const [바, 메, 요] = [바탕읽기(바탕), 읽기(main), 읽기(요청)];
  if (메 === null || 요 === null) return { 사유: '나누기 계획(device-plan.json)을 못 읽어 반영하지 못했다' };
  const data = 열쇠별합치기(바.data, 메.data, 요.data, (d) => d.name);
  const units = 열쇠별합치기(바.units, 메.units, 요.units, (u) => u.id, 틀림이름합치기);
  const 충돌 = [...('충돌' in data ? data.충돌 : []), ...('충돌' in units ? units.충돌 : [])];
  if ('충돌' in data || '충돌' in units) return { 사유: `main 과 이 요청이 나누기 계획의 같은 줄을 다르게 고쳤다 — ${충돌.slice(0, 5).join(' · ')}` };
  const 합친 = { data: data.목록, units: units.목록 };
  const 문제 = 계획모양(합친, new Set(합친.units.map((u) => u.id))).문제;
  return 문제.length > 0 ? { 사유: `합친 나누기 계획이 깨졌다 — ${문제.slice(0, 3).join(' · ')}` } : { 글: `${JSON.stringify(합친, null, 2)}\n` };
}

/**
 * 반영 겹침 처리가 이 요청의 케이스 · 프로시저 번호를 바꿨으면 나누기 계획의 줄 번호도 바꾸고 뺀 케이스 줄은 지운다.
 * 안 바꾸면 main 줄과 같은 번호 · 다른 내용으로 부딪혀 다시 작성하거나, 새 번호 프로시저가 계획 줄 없이 병합된다. 못 읽는 계획은 그대로 둔다(K24 가 본다)
 */
export function 계획번호바꾸기(글: string, 바뀜: readonly { 옛: string; 새?: string }[]): string {
  const 표 = new Map(바뀜.map((b) => [b.옛, b.새]));
  try {
    const 값 = JSON.parse(글) as { units?: unknown };
    if (!Array.isArray(값.units) || !값.units.some((u) => 표.has(String((u as { id?: unknown }).id)))) return 글;
    const units = 값.units.flatMap((u) => {
      const id = String((u as { id?: unknown }).id);
      if (!표.has(id)) return [u];
      const 새 = 표.get(id);
      return 새 === undefined ? [] : [{ ...(u as object), id: 새 }];
    });
    return `${JSON.stringify({ ...값, units }, null, 2)}\n`;
  } catch {
    return 글;
  }
}
