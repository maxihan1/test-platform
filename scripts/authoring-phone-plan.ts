// 작성 디바이스 돌려 보기를 나누기 계획(device-plan.json)대로 묶고 디바이스에 담는다 — 묶음 계정 · 최종 확인 디바이스 바꾸기 · 계획 틀림 · 멀티 디바이스 (도메인/작성 §3.6 "★ 멀티 디바이스")
// 묶기 규칙은 정식 실행과 같은 함수(admin catalog/devicePlan `묶기`)를 쓴다. 여기는 작성에만 있는 것 — 계정 칸 · 다시 보기 · 최종 확인 · 계획 고치기 — 만 둔다

import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { 출처 } from '@platform/kit/accounts';

import { type 계획줄, type 나누기계획, 묶기 } from '../apps/admin/src/catalog/devicePlan.js';
import type { 돌린판 } from './authoring-gate3.js';
import { type 일, 기록종류 } from './authoring-phone-split.js';

/**
 * 파일마다 묶음 번호와 묶음마다 시드 여부 — 계획에 줄이 있는 파일은 그 줄 번호로 묶고, 계획 밖(줄이 없거나 번호를 못 읽은 파일)은 모두 한 묶음이다.
 * 이번에 돌릴 파일만이 아니라 이번 작성이 닿은 파일 전부로 묶어야 묶음 번호 · 계정이 부를 때마다 같다(계정이 묶음을 따라간다)
 */
export function 파일묶기(파일들: readonly string[], 번호: (파일: string) => string | null, 계획: 나누기계획 | null): { 묶음: Map<string, number>; 시드: boolean[] } {
  const 줄들 = new Map((계획?.units ?? []).map((u) => [u.id, u]));
  const 정렬 = [...파일들].sort();
  const 안: 계획줄[] = [];
  const 밖: string[] = [];
  const 줄의파일 = new Map<string, string[]>();
  for (const f of 정렬) {
    const id = 번호(f);
    const 줄 = id === null ? undefined : 줄들.get(id);
    if (줄 === undefined) {
      밖.push(f);
      continue;
    }
    if (!줄의파일.has(줄.id)) 안.push(줄);
    줄의파일.set(줄.id, [...(줄의파일.get(줄.id) ?? []), f]);
  }
  const 묶음들 = 묶기(안, 밖);
  const 묶음 = new Map<string, number>();
  묶음들.forEach((m, k) => {
    for (const id of m.ids) for (const f of 줄의파일.get(id) ?? [id]) 묶음.set(f, k);
  });
  return { 묶음, 시드: 묶음들.map((m) => m.seed) };
}

/** 묶음마다 계정 번호 — 시드 묶음은 원래 일반 회원(1), 나머지는 남은 계정을 차례로 돌려 받는다. 계정이 하나뿐이면 모두 1 이다 (작성 §3.6 "묶기 · 배정 규칙" 8) */
export function 묶음계정들(시드: readonly boolean[], 계정들: readonly number[]): number[] {
  const 남은 = 시드.some(Boolean) ? 계정들.filter((k) => k !== 1) : [...계정들];
  let j = 0;
  return 시드.map((s) => (s || 남은.length === 0 ? 1 : 남은[j++ % 남은.length]!));
}

export interface 통일 {
  파일: string;
  계정: number;
  뺄폰: string | null;
  /** 이 폰에서 돈다 — 최종 확인에서 Fail 한 케이스를 첫 디바이스에서 처음부터 다시 볼 때 */
  쓸폰?: string;
}

/**
 * 한 디바이스에서 차례로 돌 일 덩어리. 같은 묶음 · 같은 계정을 쓰는 일은 한 덩어리다 — 덩어리끼리만 나란히 돌아 같은 데이터 · 같은 계정을 동시에 쓰지 않는다.
 * 계정에 안 묶이면(로그인 없는 앱 · 게스트 로그인 게임) 묶음으로만 가른다. 일의 계정은 다시 보기가 정한 것, 없으면 묶음 계정이다
 */
export function 통짜기(일들: readonly { 파일: string; 계정: number | null; 뺄폰: string | null; 쓸폰?: string }[], 묶음: ReadonlyMap<string, number>, 묶음계정: readonly number[], 계정묶임: boolean): 통일[][] {
  const 붙은 = 일들.map((j) => {
    const k = 묶음.get(j.파일) ?? -1;
    return { 파일: j.파일, 뺄폰: j.뺄폰, ...(j.쓸폰 === undefined ? {} : { 쓸폰: j.쓸폰 }), 묶음: k, 계정: j.계정 ?? 묶음계정[k] ?? 1 };
  });
  const 부모 = 붙은.map((_, i) => i);
  const 뿌리 = (i: number): number => (부모[i] === i ? i : (부모[i] = 뿌리(부모[i]!)));
  const 잇기 = (a: number, b: number) => void (부모[뿌리(b)] = 뿌리(a));
  const 처음 = new Map<string, number>();
  붙은.forEach((j, i) => {
    for (const 열쇠 of [`묶음${j.묶음}`, ...(계정묶임 ? [`계정${j.계정}`] : [])]) {
      if (처음.has(열쇠)) 잇기(처음.get(열쇠)!, i);
      else 처음.set(열쇠, i);
    }
  });
  const 통들 = new Map<number, 통일[]>();
  붙은.forEach((j, i) => 통들.set(뿌리(i), [...(통들.get(뿌리(i)) ?? []), { 파일: j.파일, 계정: j.계정, 뺄폰: j.뺄폰, ...(j.쓸폰 === undefined ? {} : { 쓸폰: j.쓸폰 }) }]));
  return [...통들.values()].map((t) => t.sort((a, b) => a.계정 - b.계정 || a.파일.localeCompare(b.파일)));
}

/**
 * 긴 덩어리부터 담긴 시간이 가장 짧은 디바이스에 담되 피할 디바이스(다시 보기가 뺀 폰 · 최종 확인의 첫 디바이스)는 비켜 간다. 다 피해야 하면 겹침이 가장 작은 디바이스에 담고 못피함에 센다.
 * 겹침은 그 디바이스를 피해야 하는 파일의 실행 시간 합이다. 가장 빈 디바이스에 담았더니 MDA 12-09 최종 확인 86번 중 68번이 앞과 같은 디바이스였다.
 * admin `담기`(정식 실행)와 같은 방식에 피하기만 더했다 (작성 §3.6 "묶기 · 배정 규칙" 7 · "검증" 3)
 */
export function 피해담기<T>(통들: readonly T[], 폰들: readonly string[], 시간: (t: T) => number, 피할: (t: T) => ReadonlySet<string>, 겹침: (t: T, 폰: string) => number = () => 0): { 담음: Map<string, T[]>; 못피함: T[] } {
  const 합 = new Map(폰들.map((p) => [p, 0]));
  const 담음 = new Map<string, T[]>(폰들.map((p) => [p, []]));
  const 못피함: T[] = [];
  const 차례 = 통들.map((t, i) => ({ t, 걸림: 시간(t), i })).sort((a, b) => b.걸림 - a.걸림 || a.i - b.i);
  for (const { t, 걸림 } of 차례) {
    const 가장빈 = (후보: readonly string[]) => 후보.reduce((a, b) => (합.get(b)! < 합.get(a)! ? b : a));
    const 비킨 = 폰들.filter((p) => !피할(t).has(p));
    if (비킨.length === 0 && 피할(t).size > 0) 못피함.push(t);
    const 덜겹침 = Math.min(...폰들.map((p) => 겹침(t, p)));
    const 폰 = 가장빈(비킨.length > 0 ? 비킨 : 폰들.filter((p) => 겹침(t, p) === 덜겹침));
    담음.get(폰)!.push(t);
    합.set(폰, 합.get(폰)! + 걸림);
  }
  return { 담음, 못피함 };
}

/** 계획 틀림이 자동으로 지은 이름인가. 요청 번호 없는 옛 형태(`같이 돌면 실패 3`)도 든다. 반영이 두 요청의 이름을 같은 줄에 둘 다 남길 때 본다. 요청 번호가 숫자가 아니어도 알아보게 번호 자리는 글자를 가리지 않는다 */
export const 계획틀림이름인가 = (이름: string): boolean => /^같이 돌면 실패 (#[^\s-]+-)?\d+$/.test(이름);

/**
 * 같이 돌면 실패한 케이스를 그때 다른 디바이스에서 돌던 줄들과 한 묶음이 되게 계획을 고친다. data 에 이름을 더하고 그 줄들의 writes 에 넣는다. 줄이 없는 번호는 새 줄로 더한다 (작성 §3.6 "검증" 2).
 * 이름에 요청 번호를 넣는다. 같은 main 에서 출발한 두 작성이 둘 다 "같이 돌면 실패 1" 을 지어 반영 때 충돌했다(AFX 2-1)
 */
export function 계획틀림더하기(계획: 나누기계획 | null, 줄번호들: readonly string[], 실패: string, 요청: string | undefined): 나누기계획 {
  const 앞 = 계획 ?? { data: [], units: [] };
  const 머리 = `같이 돌면 실패 ${요청 ? `#${요청}-` : ''}`;
  const 번호 = 1 + Math.max(0, ...앞.data.map((d) => (d.name.startsWith(머리) && /^\d+$/.test(d.name.slice(머리.length)) ? Number(d.name.slice(머리.length)) : 0)));
  const 이름 = `${머리}${번호}`;
  const ids = [...new Set(줄번호들)];
  const units = 앞.units.map((u) => (ids.includes(u.id) ? { ...u, writes: [...u.writes, 이름] } : u));
  for (const id of ids) if (!앞.units.some((u) => u.id === id)) units.push({ id, reads: [], writes: [이름], seed: false });
  return { data: [...앞.data, { name: 이름, note: `${실패} 가 같이 돌다 실패하고 혼자 통과${요청 ? ` · 작성 #${요청}` : ''}` }], units };
}

/** 두 구간이 겹치나 — 같이 돈 줄을 실패한 회차 구간으로 고른다 */
export const 겹치나 = (a: readonly [number, number], b: readonly [number, number]): boolean => a[0] < b[1] && b[0] < a[1];

/** 멀티 디바이스 케이스 — 선언의 `devices: 2`. 글자로만 본다(kit 을 불러 읽으면 파일마다 수 초가 든다) */
export const 멀티인가 = (글: string): boolean => /\bdevices:\s*2\b/.test(글);

/** 멀티 디바이스 케이스가 계정 칸에 쓴 역할 가운데 이 앱 줄에 아이디 · 비밀번호가 다 찬 계정이 없는 것 — 있으면 작성은 그 케이스를 안 돌린다 (작성 §3.6 "멀티 디바이스 케이스" 둘째 계정) */
export function 없는역할들(글: string, 계정글: string | undefined, 주소: string): string[] {
  let 줄들: { baseUrl?: unknown; role?: unknown; loginId?: unknown; loginPassword?: unknown }[] = [];
  try {
    const 값: unknown = JSON.parse(계정글 || '[]');
    줄들 = Array.isArray(값) ? 값 : [];
  } catch {
    줄들 = [];
  }
  const 있는 = new Set(줄들.filter((a) => 출처(a.baseUrl) === 출처(주소) && typeof a.loginId === 'string' && a.loginId !== '' && typeof a.loginPassword === 'string' && a.loginPassword !== '').map((a) => a.role));
  const 역할들 = [...new Set([...글.matchAll(/\baccount:\s*(['"`])(.*?)\1/g)].map(([, , r = '']) => r.trim()).filter((r) => r !== ''))];
  return 역할들.filter((r) => !있는.has(r));
}

/** 멀티 디바이스 기록의 폰 자리 — 첫째 + 둘째. 판정은 이 글자를 폰 하나로 읽어 역할을 바꾼 쌍(B+A)을 다른 폰으로 센다 */
export const 쌍이름 = (첫: string, 둘: string): string => `${첫}+${둘}`;

/** 멀티 디바이스 케이스를 돌릴 두 대 — 최종 확인 · 다시 보기는 앞 쌍의 역할을 바꾼다(두 대가 지금도 있을 때). 두 대가 없으면 null */
export function 두대고르기(폰들: readonly string[], 앞쌍: string | null, 바꾼다: boolean): [string, string] | null {
  if (폰들.length < 2) return null;
  const [a, b] = 앞쌍?.split('+') ?? [];
  if (바꾼다 && a !== undefined && b !== undefined && 폰들.includes(a) && 폰들.includes(b)) return [b, a];
  return [폰들[0]!, 폰들[1]!];
}

export type 단계 = '같이' | '혼자' | '멀티';

/**
 * 이번 부름에 돌 단계와 덩어리 — 같이 도는 일이 다 끝난 뒤 혼자 도는 일(관리자 같은 역할 — 디바이스 한 대 · 원래 계정), 그 뒤 멀티 디바이스 케이스(두 대)다.
 * 혼자 · 멀티는 덩어리 하나다 (작성 §3.6 "묶기 · 배정 규칙" 3 · 4)
 */
export function 통들짜기(일들: readonly 일[], 묶음: ReadonlyMap<string, number>, 시드: readonly boolean[], 계정들: readonly number[], 계정묶임: boolean): { 단계: 단계; 통들: 통일[][] } {
  const 같이 = 일들.filter((j) => !j.혼자 && !j.멀티);
  // 돌 일이 없으면 같이 단계 · 덩어리 0 — 멀티로 읽혀 디바이스 두 대를 괜히 잡지 않게
  if (같이.length > 0 || 일들.length === 0) return { 단계: '같이', 통들: 통짜기(같이, 묶음, 묶음계정들(시드, 계정들), 계정묶임) };
  const 혼자 = 일들.filter((j) => j.혼자 && !j.멀티);
  const 단계: 단계 = 혼자.length > 0 ? '혼자' : '멀티';
  const 고른 = 혼자.length > 0 ? 혼자 : 일들;
  return { 단계, 통들: 고른.length === 0 ? [] : [고른.map((j) => ({ 파일: j.파일, 계정: j.계정 ?? 1, 뺄폰: j.뺄폰, ...(j.쓸폰 === undefined ? {} : { 쓸폰: j.쓸폰 }) }))] };
}

/** 덩어리가 비켜 갈 폰 — 다시 보기가 뺀 폰과 최종 확인의 첫 디바이스. 쓸폰이 지금 폰들 가운데 있으면 그 밖의 폰을 다 비켜 간다 */
export function 통피할(통: readonly 통일[], 처음폰: (파일: string) => string | null, 폰들: readonly string[] = []): Set<string> {
  const 쓸 = 통.find((j) => j.쓸폰 !== undefined && 폰들.includes(j.쓸폰))?.쓸폰;
  if (쓸 !== undefined) return new Set(폰들.filter((p) => p !== 쓸));
  return new Set(통.flatMap((j) => [j.뺄폰, 처음폰(j.파일)].filter((p): p is string => p !== null)));
}

/**
 * 최종 확인에서 같은 계정으로 이어진 묶음들의 앞 디바이스가 할당한 디바이스를 모두 차지하면 덩어리째로는 피할 곳이 없다. 앞 디바이스가 같은 묶음만 이번에 담고 나머지 묶음은 미룬다.
 * 묶음은 나누지 않는다. 같은 데이터를 쓰는 파일을 두 부름에 나누면 실행 순서가 정식 실행과 달라져 결과가 달라질 수 있다. 묶음의 앞 디바이스는 그 파일들의 앞 디바이스 가운데 실행 시간 합이 가장 긴 것이다.
 * 이번에 담는 것은 할당한 디바이스 가운데 시간 합이 가장 긴 앞 디바이스의 묶음과, 앞 디바이스가 없거나 할당하지 않은 디바이스인 묶음이다. 미룬 파일은 최종 확인 기록이 없어 다음 부름이 실행한다 (작성 §3.6 "검증" 3)
 */
function 앞폰나누기(통: readonly 통일[], 폰들: readonly string[], 시간: (파일: string) => number, 처음폰: (파일: string) => string | null, 묶음번호: (파일: string) => number): { 이번: 통일[]; 미룸: string[] } {
  const 가장긴 = (합: ReadonlyMap<string, number>) => [...합].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))[0]?.[0] ?? null;
  const 더하기 = (합: Map<string, number>, p: string | null, t: number) => void (p !== null && 합.set(p, (합.get(p) ?? 0) + t));
  const 묶음합 = new Map<number, Map<string, number>>();
  for (const j of 통) {
    const k = 묶음번호(j.파일);
    if (!묶음합.has(k)) 묶음합.set(k, new Map());
    더하기(묶음합.get(k)!, 처음폰(j.파일), 시간(j.파일));
  }
  const 앞폰 = (j: 통일) => 가장긴(묶음합.get(묶음번호(j.파일))!);
  const 앞 = new Map<string, number>();
  for (const j of 통) 더하기(앞, 폰들.includes(앞폰(j) ?? '') ? 앞폰(j) : null, 시간(j.파일));
  if (폰들.length < 2 || 폰들.some((p) => !앞.has(p))) return { 이번: [...통], 미룸: [] };
  const 고른 = 가장긴(앞);
  const 미룰 = (j: 통일) => 앞폰(j) !== 고른 && 폰들.includes(앞폰(j) ?? '');
  return { 이번: 통.filter((j) => !미룰(j)), 미룸: 통.filter(미룰).map((j) => j.파일) };
}

/**
 * 덩어리를 디바이스에 담아 돌릴 차례로 — 한 디바이스에 덩어리가 여럿이면 차례로 돌고, 덩어리 안에서는 계정마다 따로 묶는다(계정을 갈아 끼운다). 묶음 안 파일은 하나씩 따로 띄운다(authoring-run3-phone-batch).
 * 최종 확인에서 앞 디바이스로 나눠 미룬 파일은 미룸으로 돌려준다. 묶음번호는 파일의 나누기 계획 묶음이다. 주지 않으면 덩어리 전체를 한 묶음으로 보고 나누지 않는다
 */
export function 묶음으로(통들: readonly 통일[][], 폰들: readonly string[], 시간: (파일: string) => number, 처음폰: (파일: string) => string | null, 묶음번호: (파일: string) => number = () => 0): { 묶음들: { 폰: string; 계정: number; 파일들: string[] }[]; 못피함: string[]; 미룸: string[] } {
  const 나눔 = 통들.map((통) => 앞폰나누기(통, 폰들, 시간, 처음폰, 묶음번호));
  const 겹침 = (t: 통일[], 폰: string) => t.reduce((합, j) => 합 + ([j.뺄폰, 처음폰(j.파일)].includes(폰) ? 시간(j.파일) : 0), 0);
  const { 담음, 못피함 } = 피해담기(나눔.map((n) => n.이번), 폰들, (t) => t.reduce((합, j) => 합 + 시간(j.파일), 0), (t) => 통피할(t, 처음폰, 폰들), 겹침);
  const 묶음들 = 폰들.flatMap((폰) =>
    (담음.get(폰) ?? []).flatMap((통) =>
      [...new Set(통.map((j) => j.계정))].map((계정) => ({ 폰, 계정, 파일들: 통.filter((j) => j.계정 === 계정).map((j) => j.파일) })),
    ),
  );
  return { 묶음들, 못피함: 못피함.flatMap((t) => t.map((j) => j.파일)), 미룸: 나눔.flatMap((n) => n.미룸) };
}

/**
 * 실행 차례 — 방금 수정한 프로시저(앞 기록 뒤에 파일이 변경됐다) → 앞에서 Fail 한 프로시저(순서 확인 기록을 뺀 가장 늦은 기록이 Fail) → 나머지.
 * 수정이 맞았는지와 남은 Fail 을 먼저 보게 한다(작성-프로시저.md "돌려 보기"). 같은 데이터 묶음의 파일은 그 묶음에서 가장 앞선 순위를 같이 써 묶음 안 차례는 그대로다.
 * 같은 순위에서는 앱 데이터를 남기는 케이스만 든 데이터 묶음을 앞에 모은다. 지우는 케이스가 사이에 끼면 다음 케이스가 다시 로그인한다(러너.md §5.2 "데이터 남기고 시작").
 * 한 디바이스의 묶음들도 가장 앞선 파일로 줄 세운다. 같으면 원래 차례이고, 디바이스는 처음 나온 차례로 모은다
 */
export function 실행차례<B extends { 폰: string; 파일들: string[] }>(묶음들: readonly B[], 앞판들: ReadonlyMap<string, readonly 돌린판[]>, 대상: Readonly<Record<string, number>>, 묶음번호: (파일: string) => number, 남기나: (파일: string) => boolean): B[] {
  const 순위 = (f: string) => {
    const 늦은 = (앞판들.get(f) ?? []).filter((p) => !기록종류(p.기록).순서).reduce<돌린판 | undefined>((a, b) => (a === undefined || b.시작 > a.시작 ? b : a), undefined);
    return 늦은 === undefined ? 2 : 늦은.시작 < (대상[f] ?? 0) ? 0 : 늦은.상태들.includes('unexpected') ? 1 : 2;
  };
  const 열쇠 = (f: string) => (묶음번호(f) < 0 ? `파일 ${f}` : `묶음 ${묶음번호(f)}`);
  const 묶음순위 = new Map<string, number>();
  const 지움 = new Set<string>();
  for (const f of 묶음들.flatMap((b) => b.파일들)) {
    묶음순위.set(열쇠(f), Math.min(묶음순위.get(열쇠(f)) ?? 2, 순위(f)));
    if (!남기나(f)) 지움.add(열쇠(f));
  }
  const 앞 = (f: string) => 묶음순위.get(열쇠(f))! * 2 + (지움.has(열쇠(f)) ? 1 : 0);
  const 폰순서 = [...new Set(묶음들.map((b) => b.폰))];
  return 묶음들
    .map((b, i) => ({ b: { ...b, 파일들: [...b.파일들].sort((x, y) => 앞(x) - 앞(y)) }, i }))
    .sort((x, y) => 폰순서.indexOf(x.b.폰) - 폰순서.indexOf(y.b.폰) || Math.min(...x.b.파일들.map(앞)) - Math.min(...y.b.파일들.map(앞)) || x.i - y.i)
    .map((x) => x.b);
}

/** 같이 돈 한 차례 — 한 디바이스 · 한 계정 · 한 Playwright 기록 · 한 파일. 처음은 그 묶음에서 맨 먼저 돈 파일이다(같은 묶음에서 앞에 돈 케이스가 없다. 한 디바이스가 묶음 여럿을 차례로 돌면 앞 묶음의 케이스는 보지 않는다) */
export interface 배치줄 {
  폰: string;
  계정: number;
  기록: string;
  파일: string;
  시작: string;
  처음: boolean;
}

/**
 * 같이 돌다 Fail 한 파일 — 디바이스 두 대 이상이 같이 돈 차례만 본다. 구간은 Fail 한 때 [시작, 끝]들이다.
 * 프로시저는 kit 이 남긴 Fail 한 케이스의 구간이고(프로시저 전체 시간으로 보면 상관없는 줄까지 묶음을 합친다 — AFX-F4-01), 없으면 첫 Fail 한 시험의 Fail 한 회차다. 모르면 null — 같은 차례에 돈 줄을 다 같이 돈 것으로 본다
 */
export function 같이실패들(배치: readonly 배치줄[], 판들: ReadonlyMap<string, 돌린판[]>): { 줄: 배치줄; 파일: string; 구간: [number, number][] | null }[] {
  if (new Set(배치.map((b) => b.폰)).size < 2) return [];
  return 배치.flatMap((줄) => {
    const 판 = 판들.get(줄.파일)?.find((p) => p.기록 === 줄.기록);
    if (판 === undefined || !판.상태들.includes('unexpected')) return [];
    const 케이스구간 = (판.케이스들 ?? []).filter((k) => k.상태 === '빨강' && k.구간 !== undefined).map((k) => k.구간!);
    return [{ 줄, 파일: 줄.파일, 구간: 케이스구간.length > 0 ? 케이스구간 : 판.빨간구간 === undefined ? null : [판.빨간구간] }];
  });
}

/** Fail 한 때 다른 디바이스에서 돈 파일들 (작성 §3.6 "검증" 2 "그 케이스가 실패한 시각에 다른 디바이스에서 돌던 줄들") */
export function 같이돈파일들(실패: { 줄: 배치줄; 구간: [number, number][] | null }, 배치: readonly 배치줄[], 판들: ReadonlyMap<string, 돌린판[]>): string[] {
  return 배치
    .filter((b) => b.폰 !== 실패.줄.폰)
    .filter((b) => {
      const 판 = 판들.get(b.파일)?.find((p) => p.기록 === b.기록);
      return 판 !== undefined && (실패.구간 === null || (판.구간들 ?? []).some((g) => 실패.구간!.some((r) => 겹치나(g, r))));
    })
    .map((b) => b.파일);
}

/** 결과 요약에 남길 나누기 사건 — 결과 폴더 `phone-plan-notes.txt` 의 "<종류>\t<파일>" 줄. 끝 검사가 읽는다 */
export type 나누기사건 = '계획틀림' | '멀티못함' | '둘째계정없음' | '끝같은폰' | '주전환' | '한대';
const 사건파일 = (결과폴더: string) => join(결과폴더, 'phone-plan-notes.txt');
export const 사건적기 = (결과폴더: string, 종류: 나누기사건, 파일들: readonly string[]): void => {
  if (파일들.length > 0) appendFileSync(사건파일(결과폴더), 파일들.map((f) => `${종류}\t${f}\n`).join(''));
};
export function 사건읽기(결과폴더: string): Map<나누기사건, Set<string>> {
  const 모음 = new Map<나누기사건, Set<string>>();
  if (!existsSync(사건파일(결과폴더))) return 모음;
  for (const 줄 of readFileSync(사건파일(결과폴더), 'utf8').split('\n')) {
    const [종류, 파일] = 줄.split('\t');
    if (종류 === undefined || 파일 === undefined || 파일 === '') continue;
    모음.set(종류 as 나누기사건, new Set([...(모음.get(종류 as 나누기사건) ?? []), 파일]));
  }
  return 모음;
}
