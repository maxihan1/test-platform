// 디바이스 나누기 계획(tests/<폴더>/device-plan.json)을 읽고 모양을 보고 묶고 디바이스에 담는다. 작성 스크립트 · 카탈로그 스캔은 파일을, 정식 실행은 DB 계획 칸을 같은 묶기 · 담기 함수에 넣는다 (도메인/작성 §3.6 "★ 멀티 디바이스")

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { caseFiles } from './scanner.js';

export const 계획파일 = 'device-plan.json';

export interface 계획줄 {
  id: string;
  reads: string[];
  writes: string[];
  seed: boolean;
}

export interface 나누기계획 {
  data: { name: string; note: string }[];
  units: 계획줄[];
}

export type 계획결과 = { 계획: 나누기계획; 문제: [] } | { 계획: null; 문제: string[] };

const PROCID_LITERAL = /\bprocId:\s*(['"`])([^'"`]+)\1/;
const TCID_LITERAL = /\btcId:\s*(['"`])([^'"`]+)\1/;

/**
 * 케이스 파일 하나가 계획에서 차지하는 줄 번호 — 프로시저 파일은 procId, 옛 형태 · 게임 미션 파일은 tcId. 못 읽으면 null.
 * 파일 글자로만 가른다 — DB 의 "프로시저 작성" 스위치는 안 본다 (공통/2 K24)
 */
export function 줄번호(글: string): string | null {
  return (글.includes('defineProcedure(') ? PROCID_LITERAL : TCID_LITERAL).exec(글)?.[2] ?? null;
}

const 글자들인가 = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');
const 객체인가 = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** K24 — 모양이 맞으면 계획, 아니면 문제 글들. 번호들은 그 폴더 케이스 파일들의 줄 번호다 */
export function 계획모양(값: unknown, 번호들: ReadonlySet<string>): 계획결과 {
  if (!객체인가(값) || !Array.isArray(값.data) || !Array.isArray(값.units)) {
    return { 계획: null, 문제: ['data · units 두 배열을 가진 객체가 아니다'] };
  }
  const 문제: string[] = [];
  const 이름들 = new Set<string>();
  값.data.forEach((d: unknown, i) => {
    if (!객체인가(d) || typeof d.name !== 'string' || d.name.trim() === '' || typeof d.note !== 'string') {
      문제.push(`data[${i}] 가 { name, note } 글자 둘이 아니다`);
    } else if (이름들.has(d.name)) 문제.push(`data 에 "${d.name}" 이 둘이다 — 같은 데이터는 한 이름으로 적는다`);
    else 이름들.add(d.name);
  });
  const 본번호 = new Set<string>();
  값.units.forEach((u: unknown, i) => {
    if (!객체인가(u) || typeof u.id !== 'string' || !글자들인가(u.reads) || !글자들인가(u.writes) || typeof u.seed !== 'boolean') {
      문제.push(`units[${i}] 가 { id, reads: [], writes: [], seed: 참 · 거짓 } 모양이 아니다`);
      return;
    }
    if (본번호.has(u.id)) 문제.push(`units 에 ${u.id} 가 둘이다`);
    본번호.add(u.id);
    if (!번호들.has(u.id)) 문제.push(`units 의 ${u.id} 는 이 폴더의 프로시저 번호도 프로시저에 안 든 케이스 번호도 아니다. 삭제한 프로시저 줄이면 뺀다`);
    for (const 칸 of ['reads', 'writes'] as const) {
      for (const 이름 of u[칸] as string[]) if (!이름들.has(이름)) 문제.push(`${u.id} 의 ${칸} "${이름}" 이 data 에 없다`);
    }
  });
  return 문제.length === 0 ? { 계획: 값 as unknown as 나누기계획, 문제: [] } : { 계획: null, 문제 };
}

/** 폴더 케이스 파일들의 줄 번호 */
export async function 폴더줄번호들(폴더: string): Promise<Set<string>> {
  const 번호들 = await Promise.all((await caseFiles(폴더)).map(async (f) => 줄번호(await readFile(f, 'utf8'))));
  return new Set(번호들.filter((x) => x !== null));
}

/** 폴더의 계획. 파일이 없으면 null 이고 JSON 이 깨졌거나 모양이 틀리면 문제 글이다. 그 밖의 읽기 실패는 던진다 */
export async function 계획읽기(폴더: string): Promise<계획결과 | null> {
  let 글: string;
  try {
    글 = await readFile(join(폴더, 계획파일), 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
  let 값: unknown;
  try {
    값 = JSON.parse(글);
  } catch (err) {
    return { 계획: null, 문제: [`JSON 으로 읽히지 않는다: ${err instanceof Error ? err.message : String(err)}`] };
  }
  return 계획모양(값, await 폴더줄번호들(폴더));
}

/** 케이스마다 계획 줄 — 프로시저 안 케이스는 그 프로시저 줄을 같이 든다. 줄이 없는 케이스는 빠진다 (카탈로그 §3.1 "멀티 디바이스 · 나누기 계획") */
export function 케이스계획(계획: 나누기계획 | null, specs: readonly { tcId: string; procId?: string }[]): Map<string, 계획줄> {
  const 줄들 = new Map((계획?.units ?? []).map((u) => [u.id, u]));
  return new Map(specs.flatMap((s) => (줄들.has(s.procId ?? s.tcId) ? [[s.tcId, 줄들.get(s.procId ?? s.tcId)!] as const] : [])));
}

export interface 묶음 {
  ids: string[];
  // 원래 일반 회원으로 도는 묶음 — seed 줄은 모두 이 하나에 든다
  seed: boolean;
}

/**
 * 묶기 규칙 1 · 2 · 5 — 같은 데이터를 다루고 그 가운데 하나라도 바꾸면 한 묶음이다(이어지는 것도 따라간다). seed 줄은 모두 한 묶음, 계획 밖 줄은 모두 한 묶음이다.
 * 혼자 도는 줄(규칙 3)과 멀티 디바이스 케이스가 든 줄(규칙 4)은 다른 묶음이 끝난 뒤 따로 돈다 — 부르는 쪽이 빼고 넘긴다.
 * 묶음 차례는 첫 줄이 넘어온 차례다. 계획 밖 묶음은 맨 끝이다 (도메인/작성 §3.6 "묶기 · 배정 규칙")
 */
export function 묶기(줄들: readonly 계획줄[], 계획밖: readonly string[] = []): 묶음[] {
  const 부모 = 줄들.map((_, i) => i);
  const 뿌리 = (i: number): number => {
    while (부모[i] !== i) i = 부모[i] = 부모[부모[i]!]!;
    return i;
  };
  // 작은 번호가 뿌리가 된다 — 묶음 차례가 첫 줄 차례로 정해진다
  const 잇기 = (a: number, b: number): void => {
    const [x, y] = [뿌리(a), 뿌리(b)];
    부모[Math.max(x, y)] = Math.min(x, y);
  };
  const 다루는 = new Map<string, { 줄: number[]; 바꿈: boolean }>();
  줄들.forEach((줄, i) => {
    for (const 이름 of new Set([...줄.reads, ...줄.writes])) {
      const 앞 = 다루는.get(이름) ?? { 줄: [], 바꿈: false };
      앞.줄.push(i);
      앞.바꿈 ||= 줄.writes.includes(이름);
      다루는.set(이름, 앞);
    }
  });
  for (const { 줄, 바꿈 } of 다루는.values()) if (바꿈) for (const i of 줄) 잇기(줄[0]!, i);
  const 시드 = 줄들.flatMap((줄, i) => (줄.seed ? [i] : []));
  for (const i of 시드) 잇기(시드[0]!, i);

  const 모음 = new Map<number, 묶음>();
  줄들.forEach((줄, i) => {
    const 앞 = 모음.get(뿌리(i)) ?? { ids: [], seed: false };
    앞.ids.push(줄.id);
    앞.seed ||= 줄.seed;
    모음.set(뿌리(i), 앞);
  });
  return [...모음.values(), ...(계획밖.length > 0 ? [{ ids: [...계획밖], seed: false }] : [])];
}

/** 한 묶음이 바꾸는 데이터를 다른 묶음이 읽거나 바꾸면 그 글 — 묶기 코드가 규칙을 지키는지 다시 본다 (작성 §3.6 "검증" 1) */
export function 묶음겹침(줄들: readonly 계획줄[], 묶음들: readonly 묶음[]): string[] {
  const 묶음번호 = new Map(묶음들.flatMap((m, k) => m.ids.map((id) => [id, k] as const)));
  const 다루는곳 = new Map<string, { 바꿈: boolean; 묶음: Set<number> }>();
  for (const 줄 of 줄들) {
    const k = 묶음번호.get(줄.id);
    if (k === undefined) continue;
    for (const 이름 of [...줄.reads, ...줄.writes]) {
      const 앞 = 다루는곳.get(이름) ?? { 바꿈: false, 묶음: new Set<number>() };
      앞.바꿈 ||= 줄.writes.includes(이름);
      앞.묶음.add(k);
      다루는곳.set(이름, 앞);
    }
  }
  return [...다루는곳]
    .filter(([, x]) => x.바꿈 && x.묶음.size > 1)
    .map(([이름, x]) => `"${이름}" 을 변경하는 줄과 다루는 줄이 묶음 ${[...x.묶음].map((k) => 묶음들[k]!.ids.join(' · ')).join(' / ')} 로 갈렸다`);
}

/**
 * 작성 "검증" 1 의 계획 검사 — 모양(K24) · 이번 작성이 쓰거나 고친 줄이 다 계획에 있나 · 계산한 묶음끼리 겹치나. 비면 통과다.
 * 바꾼번호들이 null 이면(바뀐 파일을 못 읽었으면) 둘째를 건너뛰되 계획 파일은 있어야 한다. 멀티 디바이스 케이스의 대수는 안 본다 (작성 §3.6 "검증" 1)
 */
export function 계획검사(결과: 계획결과 | null, 바꾼번호들: readonly string[] | null): string[] {
  // 바뀐 파일을 못 읽었으면 이번에 쓴 줄이 있는지 모른다. 그때 계획이 없으면 통과시키지 않는다
  if (결과 === null && 바꾼번호들 === null) return [`${계획파일} 이 없다. 케이스 리뷰에서 이번에 쓰거나 수정한 줄을 적는다`];
  if (결과 === null) return 바꾼번호들!.length > 0 ? [`${계획파일} 이 없다. 이번에 쓰거나 수정한 ${바꾼번호들!.join(' · ')} 의 줄을 적는다`] : [];
  if (결과.계획 === null) return 결과.문제;
  const 있는 = new Set(결과.계획.units.map((u) => u.id));
  const 빠짐 = (바꾼번호들 ?? []).filter((id) => !있는.has(id));
  return [
    ...(빠짐.length > 0 ? [`이번에 쓰거나 수정한 ${빠짐.join(' · ')} 의 줄이 계획에 없다`] : []),
    ...묶음겹침(결과.계획.units, 묶기(결과.계획.units)),
  ];
}

/**
 * 줄마다 실행 시간(ms). 지난 시간이 없는 줄은 아는 줄의 케이스 하나당 평균 × 그 줄 케이스 수로 어림한다.
 * 아는 줄이 없으면 케이스 수 그대로다 — 담기는 크기만 비교한다 (작성 §3.6 "묶기 · 배정 규칙" 7)
 */
export function 줄시간(줄들: readonly { id: string; 케이스수: number; ms: number | null }[]): Map<string, number> {
  const 아는 = 줄들.filter((줄) => 줄.ms !== null);
  const 케이스당 = 아는.length === 0 ? 1 : 아는.reduce((합, 줄) => 합 + 줄.ms!, 0) / Math.max(1, 아는.reduce((합, 줄) => 합 + 줄.케이스수, 0));
  return new Map(줄들.map((줄) => [줄.id, 줄.ms ?? 줄.케이스수 * 케이스당]));
}

/**
 * 긴 묶음부터 지금까지 담긴 시간이 가장 짧은 디바이스에 넣는다. 대수(1 이상)만큼의 목록을 돌려주고 남는 디바이스는 빈 목록이다.
 * 시간이 같으면 넘어온 차례, 담긴 시간이 같으면 앞 디바이스다 (작성 §3.6 "묶기 · 배정 규칙" 7 — Playwright 시간 파일 나누기 · Flank smart sharding 과 같은 방식)
 */
export function 담기<T>(묶음들: readonly T[], 대수: number, 시간: (묶음: T) => number): T[][] {
  const 디바이스 = Array.from({ length: 대수 }, () => ({ 합: 0, 묶음: [] as T[] }));
  const 차례 = 묶음들.map((m, i) => ({ m, t: 시간(m), i })).sort((a, b) => b.t - a.t || a.i - b.i);
  for (const { m, t } of 차례) {
    const 가장빈 = 디바이스.reduce((가장, d) => (d.합 < 가장.합 ? d : 가장));
    가장빈.묶음.push(m);
    가장빈.합 += t;
  }
  return 디바이스.map((d) => d.묶음);
}
