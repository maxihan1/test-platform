// 케이스 · 부품 파일을 고친 때를 수정 시각이 아니라 내용이 바뀐 때로 본다 — 돌려 보기 · 끝 검사가 케이스파일읽기로 같이 쓴다 (SPEC 도메인/작성 §7 「이어하기」). 이전 내용으로 복원하면 그 내용이던 구간도 준다(작성-운영.md)
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 결과 폴더 안 표 이름 — 이어하기가 돌린 기록과 같이 남긴다(기록남기며비우기) */
export const 내용때표 = 'file-times.json';

/** 지난 내용 한 건. 해시와 그 내용이던 구간 [시작, 끝), 그때 held 줄 수다 */
type 옛줄 = [해시: string, 시작: number, 끝: number, held수: number];
/** 셋째 값은 그 내용의 held 줄 수 — 0 이면 적지 않는다. held 를 지운 것은 내용이 바뀐 것으로 본다. 넷째 값은 지난 내용 최근 `옛상한` 건이다(없으면 적지 않는다) */
type 줄 = [해시: string, 때: number, held수?: number, 옛?: 옛줄[]];
const 옛줄인가 = (x: unknown): x is 옛줄 => Array.isArray(x) && x.length === 4 && typeof x[0] === 'string' && x.slice(1).every((n) => typeof n === 'number');
const 줄인가 = (x: unknown): x is 줄 =>
  Array.isArray(x) && x.length >= 2 && x.length <= 4 && typeof x[0] === 'string' && typeof x[1] === 'number' &&
  (x.length < 3 || typeof x[2] === 'number') && (x.length < 4 || (Array.isArray(x[3]) && x[3].every(옛줄인가)));

/** 키마다 남기는 지난 내용 수. A → B → C → A 처럼 세 번 앞 내용으로 복원해도 그때 구간을 찾는다 */
export const 옛상한 = 3;
/** 같은 내용이던 구간 [시작, 끝). 그 사이에 시작한 실행은 그 내용으로 돈 것이다 */
export type 구간 = readonly [시작: number, 끝: number];
/** 지금 내용을 처음 본 때와 지금과 같은 내용이던 지난 구간들 */
export type 내용시각 = { 때: number; 옛: 구간[] };

/**
 * 쓰기 직전에 다시 읽어 이번 줄만 덮는다 — 보조 여럿이 같은 표를 쓴다. 새 이름에 쓰고 이름을 바꿔 읽는 쪽이 반쯤 쓴 표를 안 보게 한다.
 * 결과 폴더는 자식이 쓰는 곳이라 루트(끝 검사)가 자식이 심은 링크를 따라 남의 파일을 덮지 않게 짐작 못 할 이름을 `wx`(이미 있으면 — 링크여도 — 실패)로 만든다
 */
function 표덮기(길: string, 이번: Record<string, 줄>): boolean {
  const 임시 = `${길}.${randomUUID()}`;
  try {
    writeFileSync(임시, JSON.stringify({ ...표읽기(길), ...이번 }), { mode: 0o600, flag: 'wx' });
    renameSync(임시, 길);
    return true;
  } catch {
    // 결과 폴더가 없으면(끝 검사만 도는 자리) 못 적는다 — 이번 판정은 정한 때로 하고, 다음에도 수정 시각으로 돌아갈 뿐이다
    rmSync(임시, { force: true });
    return false;
  }
}

function 표읽기(길: string): Record<string, 줄> {
  try {
    if (!lstatSync(길).isFile()) return {};
    const 몸: unknown = JSON.parse(readFileSync(길, 'utf8'));
    if (typeof 몸 !== 'object' || 몸 === null) return {};
    return Object.fromEntries(Object.entries(몸).filter(([, v]) => 줄인가(v))) as Record<string, 줄>;
  } catch {
    return {}; // 없거나 깨진 표는 빈 표다 — 수정 시각으로 돌아가 한 번 더 돌 뿐이다
  }
}

/**
 * 케이스 파일(.spec.ts) 해시에서 뺄 held 줄 — held 를 단 것만으로 프로시저를 다시 실행하지 않는다. kit 은 그 케이스를 건너뛰고 작성 판정은 Pass 로 센다(폰판정들).
 * MDA #16183 은 최종 확인 뒤 held 를 달 때마다 그 프로시저를 다시 실행했다(2026-12-06 사용자). held 줄 수가 줄면(held 를 지움) 내용이 바뀐 것으로 본다 — 그 케이스는 다시 실행해야 한다.
 * ponytail: 줄 하나에 held 만 있는 형태만 본다. 다른 필드와 한 줄에 적었거나 여러 줄 글이면 지금처럼 다시 실행한다. 한 케이스의 held 를 지우며 다른 케이스에 달면 수가 같아 다시 실행하지 않는다
 */
const held줄 = /^[ \t]*held[ \t]*:[ \t]*(['"`])(?:(?!\1)[^\n])*\1[ \t]*,?[ \t]*\r?\n/gm;

/** 케이스 글의 내용 해시 — held 줄은 뺀다. 기획서와 다름 이어받기(authoring-diff-carry)도 케이스 조각마다 같은 해시를 쓴다 */
export const 케이스해시 = (글: string): string => createHash('sha256').update(글.replace(held줄, '')).digest('hex');

/**
 * 파일마다 내용 해시와 그 내용을 처음 본 수정 시각을 결과 폴더에 적어 두고, 내용이 같으면 그 시각을 돌려준다.
 * GNU `sed -i` · `touch` 는 내용이 그대로여도 수정 시각을 올려 Pass 였던 케이스가 다시 돌았다(BRP #15938 · 19건 7분).
 * 처음 보는 파일 · 내용이 바뀐 파일은 지금 수정 시각을 쓴다. 보조 여럿이 같은 표를 쓰므로 쓰기 직전에 다시 읽어 이번에 본 줄만 덮는다 — 남의 낡은 줄을 되살리지 않게
 */
export const 내용때 = (기록폴더: string, 파일들: readonly { 경로: string; 글: string; 때: number }[]): Map<string, number> =>
  new Map([...내용기록(기록폴더, 파일들)].map(([경로, s]) => [경로, s.때]));

/**
 * `내용때` 에 더해 지금과 같은 내용이던 지난 구간을 준다. 내용이 바뀔 때 앞 내용을 그 구간(처음 본 수정 시각부터 다음 내용의 수정 시각까지)과 같이 줄에 남긴다.
 * 이전 내용으로 복원하면 그 구간에 시작한 실행을 지금 내용으로 돈 것으로 쓴다(작성 하네스 개선 8번 · 2026-12-18 사용자 승인). CAT #16143 · #16146 · #16139 는 복원한 뒤 또 실행했다.
 * held 줄이 그때보다 적으면 같은 내용이 아니다. held 를 지운 케이스는 다시 실행해야 한다.
 * ponytail: 내용은 부를 때만 본다. 두 부름 사이에 두 번 바뀌면 가운데 내용으로 돈 실행이 앞 내용 구간에 든다. 지금도 A → B → A 를 부름 사이에 하면 B 로 돈 실행을 A 로 읽는다
 */
export function 내용기록(기록폴더: string, 파일들: readonly { 경로: string; 글: string; 때: number }[]): Map<string, 내용시각> {
  const 길 = join(기록폴더, 내용때표);
  const 앞 = 표읽기(길);
  const 이번: Record<string, 줄> = {};
  for (const f of 파일들) {
    const 케이스 = f.경로.endsWith('.spec.ts');
    const held수 = 케이스 ? (f.글.match(held줄) ?? []).length : 0;
    const 해시 = 케이스 ? 케이스해시(f.글) : createHash('sha256').update(f.글).digest('hex');
    const 전 = 앞[f.경로];
    const 앞옛 = 전?.[3] ?? [];
    const 새줄 = (때: number, 옛: 옛줄[]): 줄 => (옛.length > 0 ? [해시, 때, held수, 옛] : held수 > 0 ? [해시, 때, held수] : [해시, 때]);
    const 앞held = 전?.[2] ?? 0;
    if (전 === undefined) 이번[f.경로] = 새줄(f.때, []);
    else if (전[0] !== 해시 || held수 < 앞held) 이번[f.경로] = 새줄(f.때, f.때 > 전[1] ? [...앞옛, [전[0], 전[1], f.때, 앞held] satisfies 옛줄].slice(-옛상한) : 앞옛);
    else 이번[f.경로] = held수 === 앞held ? 전 : 새줄(전[1], 앞옛);
  }
  if (Object.entries(이번).some(([k, v]) => 앞[k] !== v)) 표덮기(길, 이번);
  return new Map(
    파일들.map((f) => {
      const [해시, 때, held수 = 0, 옛 = []] = 이번[f.경로]!;
      return [f.경로, { 때, 옛: 옛.filter(([h, , , n]) => h === 해시 && held수 >= n).map(([, 시작, 끝]): 구간 => [시작, 끝]) }];
    }),
  );
}

/**
 * 보류 등록 명령이 변경한 케이스 글을 변경 전 글의 시각으로 적는다 — held 를 달고 차례 · 계정 칸만 옮긴 것으로 그 프로시저를 다시 실행하지 않는다(작성-케이스.md "보류는 등록 명령 하나로 단다" 2).
 * 변경 전 글이 표의 그 줄과 같은 내용일 때만 잇는다. 내용기록이 시각을 잇는 기준(held 줄을 뺀 해시가 같고 held 줄 수가 줄지 않음)과 같다. 이었으면 true
 */
export function 내용때잇기(기록폴더: string, 경로: string, 전글: string, 후글: string): boolean {
  const 길 = join(기록폴더, 내용때표);
  const 전 = 표읽기(길)[경로];
  const held수 = (글: string): number => (글.match(held줄) ?? []).length;
  if (전 === undefined || 전[0] !== 케이스해시(전글) || held수(전글) < (전[2] ?? 0)) return false;
  const 수 = held수(후글);
  const 옛 = 전[3] ?? [];
  const 새: 줄 = 옛.length > 0 ? [케이스해시(후글), 전[1], 수, 옛] : 수 > 0 ? [케이스해시(후글), 전[1], 수] : [케이스해시(후글), 전[1]];
  return 표덮기(길, { [경로]: 새 });
}

/**
 * 케이스가 닿는 키(파일 · 함수)를 모아 본 시각. 때는 가장 늦은 키의 때이고, 옛은 모든 키가 지금 내용과 같던 지난 구간이다.
 * 키마다 지난 같은 구간과 지금 구간([때, ∞))을 겹친다. 하나라도 그 뒤에 처음 보는 내용이 되었으면 그 구간은 없다
 */
export function 겹침(시각들: readonly 내용시각[]): 내용시각 {
  const 때 = Math.max(0, ...시각들.map((s) => s.때));
  let 옛: 구간[] = [[-Infinity, 때]];
  for (const s of 시각들) {
    const 같음: 구간[] = [...s.옛, [s.때, Infinity]];
    옛 = 옛.flatMap(([a, b]) => 같음.flatMap(([c, d]): 구간[] => (Math.max(a, c) < Math.min(b, d) ? [[Math.max(a, c), Math.min(b, d)]] : [])));
  }
  return { 때, 옛: 옛.sort((x, y) => x[0] - y[0]) };
}

/**
 * `일` 동안 바뀐 표를 남기지 않는다 — 테스트 수정 묶음의 일부러 고장 내 보기 실행(`--고장`)이 쓴다. 고장 낸 내용이 표에 남으면 복원한 파일이 새 내용으로 읽혀
 * 앞 확인 실행이 "고친 뒤 안 돈 것"이 됐다(PR 헤더의 안 돈 케이스 · 다시 돌림 0번). 표를 그대로 두면 복원한 내용이 앞 내용과 같아 앞 확인 실행의 때를 쓴다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
 */
export async function 내용때그대로<T>(기록폴더: string, 일: () => Promise<T>): Promise<T> {
  const 길 = join(기록폴더, 내용때표);
  const 앞 = existsSync(길) ? readFileSync(길, 'utf8') : null;
  try {
    return await 일();
  } finally {
    if (앞 === null) rmSync(길, { force: true });
    else {
      const 임시 = `${길}.${randomUUID()}`;
      writeFileSync(임시, 앞, { mode: 0o600, flag: 'wx' });
      renameSync(임시, 길);
    }
  }
}
