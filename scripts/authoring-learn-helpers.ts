// 배운 조작 도우미 이어 쓰기 — 다시 작성하면 새 트리라 앞 작성이 배운 판 함수가 사라졌다. 학습 세션이 끝날 때마다 작업 바탕에 남기고 다음 작성의 배우기 앞에 가져온다 (도메인/게임 §3.10 「게임 배우기」 조작 도우미 이어 쓰기 · 2026-11-25 사용자)
// 트리는 자식이 쓰는 자리다 — 링크를 따라가지 않고 자식을 거둔 뒤에만 읽는다
import { chownSync, existsSync, mkdirSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 계정섞였나 } from './authoring-reverse.js';
import { 새로쓰기, 안전히읽기, 폴더인가 } from './authoring-screens-keep-io.js';

// 보조가 쓰는 임시 도우미(draft-)는 메인이 합치고 지운다
const 이름형태 = /^(?!draft-)[a-z][a-z0-9-]{0,40}\.helper\.ts$/;
const 파일상한 = 200_000;
const 개수상한 = 40;

export interface 도우미자리 {
  /** 작업 바탕 — 조작 도우미를 다음 작성에 넘기는 자리(`판.게임바탕` · 에이전트만 쓴다) */
  바탕: string;
  접두사: string;
  트리: string;
  /** `tests/` 아래 폴더 이름 */
  폴더: string;
}

const 둘곳 = (o: 도우미자리): string => join(o.바탕, 'game-helpers', o.접두사);

/** 트리의 도우미 폴더 — tests 부터 어느 것도 링크가 아닐 때만 */
function 트리도우미(o: 도우미자리): string | null {
  const 자리 = join(o.트리, 'tests', o.폴더, 'helpers');
  return 폴더인가(자리) && realpathSync(자리) === join(realpathSync(o.트리), 'tests', o.폴더, 'helpers') ? 자리 : null;
}

/** 남긴 파일 이름 — 트리와 같게 남긴다(AI 가 지운 것은 지운다). 비밀번호가 든 것은 남기지 않는다.
 *  지킬: 이번 작성의 트리에 한 번도 없던 저장본(도우미잇기). AI 가 지운 것이 아니라서 안 지운다. 트리에 나타난 이름은 여기서 빼 그 뒤로는 트리를 따른다 */
export function 도우미남기기(o: 도우미자리, 비밀: readonly string[], 지킬?: Set<string>): string[] {
  const 자리 = 트리도우미(o);
  if (자리 === null) return [];
  const 남긴: string[] = [];
  const 이름들 = readdirSync(자리).filter((n) => 이름형태.test(n));
  for (const 이름 of 이름들) 지킬?.delete(이름);
  for (const 이름 of 이름들.slice(0, 개수상한)) {
    const 글 = 안전히읽기(자리, 이름, 파일상한);
    if (글 === null || 계정섞였나([글], 비밀)) continue;
    mkdirSync(둘곳(o), { recursive: true });
    새로쓰기(join(둘곳(o), 이름), 글);
    남긴.push(이름);
  }
  if (폴더인가(둘곳(o))) for (const 이름 of readdirSync(둘곳(o)).filter((n) => !남긴.includes(n) && 지킬?.has(n) !== true)) rmSync(join(둘곳(o), 이름), { force: true });
  return 남긴;
}

/** 도우미가 가져다 쓰는 파일이 다 있나 — 화면 파일(`../pages/…`)은 남기지 않아 새 main 트리에 없을 수 있다. 빠진 채 두면 조작 도우미도 타입 검사도 안 돈다 */
const 쓸수있나 = (글: string, 자리: string, 있는: ReadonlySet<string>): boolean =>
  [...글.matchAll(/from\s+'(\.{1,2}\/[^']+)'/g)].every(([, 길]) => {
    const 파일 = join(자리, 길!.replace(/\.js$/, '.ts'));
    return 있는.has(파일) || existsSync(파일);
  });

/** 트리에 없는 것만 가져온다 — 있는 것은 main 이나 이어받은 폴더의 것이 더 새롭다. 자식이 고칠 수 있게 자식 것으로 넘긴다 */
export function 도우미가져오기(o: 도우미자리, 자식: { uid: number; gid: number } | null): string[] {
  if (!폴더인가(둘곳(o))) return [];
  const 테스트 = join(o.트리, 'tests');
  if (!폴더인가(테스트) || realpathSync(테스트) !== join(realpathSync(o.트리), 'tests')) return [];
  for (const 자리 of [join(테스트, o.폴더), join(테스트, o.폴더, 'helpers')]) {
    if (폴더인가(자리)) continue;
    try {
      mkdirSync(자리);
    } catch {
      return []; // 링크나 파일이 그 자리에 있다
    }
    if (자식 !== null) chownSync(자리, 자식.uid, 자식.gid);
  }
  const 자리 = 트리도우미(o);
  if (자리 === null) return [];
  const 가져온: string[] = [];
  const 남은 = new Map(readdirSync(둘곳(o)).filter((n) => 이름형태.test(n) && !existsSync(join(자리, n))).flatMap((n) => {
    const 글 = 안전히읽기(둘곳(o), n, 파일상한);
    return 글 === null ? [] : [[n, 글] as const];
  }));
  // 못 쓰는 것을 빼면 그것을 쓰던 것도 못 쓰게 된다 — 더 안 빠질 때까지
  for (let 앞 = -1; 앞 !== 남은.size; ) {
    앞 = 남은.size;
    const 있는 = new Set([...남은.keys()].map((n) => join(자리, n)));
    for (const [n, 글] of 남은) if (!쓸수있나(글, 자리, 있는)) 남은.delete(n);
  }
  for (const [이름, 글] of 남은) {
    try {
      writeFileSync(join(자리, 이름), 글, { mode: 0o644, flag: 'wx' });
    } catch {
      continue; // 링크가 그 자리에 있다
    }
    if (자식 !== null) chownSync(join(자리, 이름), 자식.uid, 자식.gid);
    가져온.push(이름);
  }
  return 가져온;
}

/** 작성 에이전트가 자식을 띄우기 전에 부른다. 못 가져오면 null 이고 끝에 남기지도 않는다(트리에 없는 이름을 저장 자리에서 지우게 된다). 작성은 간다 */
/** 자식을 띄우기 전에 앞 작성의 도우미를 받는다(이어받은 폴더면 가져오지 않는다 · 가져오나 false).
 *  지킬은 받은 뒤에도 트리에 없는 저장본이다(쓰는 파일이 트리에 없어 못 가져옴 · 이어받은 폴더). 끝에 남길 때 지우지 않게 도우미남기기에 넘긴다 */
export function 도우미잇기(번호: number, o: 도우미자리, 자식: { uid: number; gid: number } | null, 가져오나: boolean): { 가져온: string[]; 지킬: Set<string> } | null {
  try {
    const 가져온 = 가져오나 ? 도우미가져오기(o, 자식) : [];
    if (가져온.length > 0) console.error(`[작성] ${String(번호)}번 — 앞 작성이 만든 도우미를 가져왔다 — ${가져온.join(' · ')}`);
    const 트리 = 트리도우미(o);
    const 지킬 = new Set(폴더인가(둘곳(o)) ? readdirSync(둘곳(o)).filter((n) => 이름형태.test(n) && (트리 === null || !existsSync(join(트리, n)))) : []);
    return { 가져온, 지킬 };
  } catch (e) {
    console.error(`[작성] ${String(번호)}번 — 앞 작성의 도우미를 못 가져왔다(작성은 간다): ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}

/** 끝낼 때(중지 포함) 자식을 거둔 뒤 트리의 도우미를 남긴다. finally 에서 부르므로 던지지 않는다 */
export function 도우미넘기기(o: 도우미자리, 비밀: readonly string[], 지킬?: Set<string>): void {
  try {
    const 들 = 도우미남기기(o, 비밀, 지킬);
    if (들.length > 0) console.error(`[작성] 다음 작성에 도우미 ${String(들.length)}건을 남긴다`);
  } catch (e) {
    console.error(`[작성] 도우미를 다음 작성에 못 남겼다: ${e instanceof Error ? e.message : String(e)}`);
  }
}
