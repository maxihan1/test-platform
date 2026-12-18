// 케이스 · 부품 파일을 고친 때를 수정 시각이 아니라 내용이 바뀐 때로 본다 — 돌려 보기 · 끝 검사가 케이스파일읽기로 같이 쓴다 (SPEC 도메인/작성 §7 「이어하기」)
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 결과 폴더 안 표 이름 — 이어하기가 돌린 기록과 같이 남긴다(기록남기며비우기) */
export const 내용때표 = 'file-times.json';

/** 셋째 값은 그 내용의 held 줄 수 — 0 이면 적지 않는다. held 를 지운 것은 내용이 바뀐 것으로 본다 */
type 줄 = [해시: string, 때: number, held수?: number];
const 줄인가 = (x: unknown): x is 줄 =>
  Array.isArray(x) && (x.length === 2 || (x.length === 3 && typeof x[2] === 'number')) && typeof x[0] === 'string' && typeof x[1] === 'number';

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
 * ponytail: 줄 하나에 held 만 있는 꼴만 본다. 다른 필드와 한 줄에 적었거나 여러 줄 글이면 지금처럼 다시 실행한다. 한 케이스의 held 를 지우며 다른 케이스에 달면 수가 같아 다시 실행하지 않는다
 */
const held줄 = /^[ \t]*held[ \t]*:[ \t]*(['"`])(?:(?!\1)[^\n])*\1[ \t]*,?[ \t]*\r?\n/gm;

/** 케이스 글의 내용 해시 — held 줄은 뺀다. 기획서와 다름 이어받기(authoring-diff-carry)도 케이스 조각마다 같은 해시를 쓴다 */
export const 케이스해시 = (글: string): string => createHash('sha256').update(글.replace(held줄, '')).digest('hex');

/**
 * 파일마다 내용 해시와 그 내용을 처음 본 수정 시각을 결과 폴더에 적어 두고, 내용이 같으면 그 시각을 돌려준다.
 * GNU `sed -i` · `touch` 는 내용이 그대로여도 수정 시각을 올려 초록이던 케이스가 다시 돌았다(BRP #15938 · 19건 7분).
 * 처음 보는 파일 · 내용이 바뀐 파일은 지금 수정 시각을 쓴다. 보조 여럿이 같은 표를 쓰므로 쓰기 직전에 다시 읽어 이번에 본 줄만 덮는다 — 남의 낡은 줄을 되살리지 않게
 */
export function 내용때(기록폴더: string, 파일들: readonly { 경로: string; 글: string; 때: number }[]): Map<string, number> {
  const 길 = join(기록폴더, 내용때표);
  const 앞 = 표읽기(길);
  const 이번: Record<string, 줄> = {};
  for (const f of 파일들) {
    const 케이스 = f.경로.endsWith('.spec.ts');
    const held수 = 케이스 ? (f.글.match(held줄) ?? []).length : 0;
    const 해시 = 케이스 ? 케이스해시(f.글) : createHash('sha256').update(f.글).digest('hex');
    const 전 = 앞[f.경로];
    const 새줄 = (때: number): 줄 => (held수 > 0 ? [해시, 때, held수] : [해시, 때]);
    const 앞held = 전?.[2] ?? 0;
    이번[f.경로] = 전 === undefined || 전[0] !== 해시 || held수 < 앞held ? 새줄(f.때) : held수 === 앞held ? 전 : 새줄(전[1]);
  }
  if (Object.entries(이번).some(([k, v]) => 앞[k] !== v)) {
    // 새 이름에 쓰고 이름을 바꿔 읽는 쪽이 반쯤 쓴 표를 안 보게 한다. 결과 폴더는 자식이 쓰는 곳이라 루트(끝 검사)가 자식이 심은 링크를 따라 남의 파일을 덮지 않게
    // 짐작 못 할 이름을 `wx`(이미 있으면 — 링크여도 — 실패)로 만든다
    const 임시 = `${길}.${randomUUID()}`;
    try {
      writeFileSync(임시, JSON.stringify({ ...표읽기(길), ...이번 }), { mode: 0o600, flag: 'wx' });
      renameSync(임시, 길);
    } catch {
      // 결과 폴더가 없으면(끝 검사만 도는 자리) 못 적는다 — 이번 판정은 위에서 정한 때로 하고, 다음에도 수정 시각으로 돌아갈 뿐이다
      rmSync(임시, { force: true });
    }
  }
  return new Map(파일들.map((f) => [f.경로, 이번[f.경로]![1]]));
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
