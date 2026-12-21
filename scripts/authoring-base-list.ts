// 돌려 보기 · 빠른 검사 명령이 이번 작성이 바꾼 파일을 고른다 — 자식은 사본의 bare git 을 못 읽어 에이전트가 둔 기준 tests 목록과 비교한다 (SPEC 도메인/작성 §3.6 「돌려 보기 명령」)
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';

import { 기준글이름 } from './authoring-base-text.js';
import { 친다 } from './authoring-io.js';
import { 새로쓰기, 안전히읽기 } from './authoring-screens-keep-io.js';
import { 바뀐파일들 } from './authoring-status.js';

/** 에이전트가 자료 폴더에 두는 기준 목록 — `git ls-tree -r -z <기준> -- tests` 가 낸 글 그대로 */
export const 기준목록이름 = 'tests-base.z';

/**
 * 기준 목록에서 tests/<폴더>/ 의 .ts 글을 모은다. 작성 트리에는 .git 이 없고 자식은 bare git 을 못 읽어
 * 빠른 검사가 기준 글(키 목록 막음 · 옛 문구 빼기)을 직접 못 읽는다. 그래서 에이전트가 자식을 띄우기 전에 읽어 둔다.
 * `git cat-file --batch` 한 번으로 읽는다. 파일마다 git 을 띄우면 500개에 27초가 걸렸다
 */
export function 기준글묶기(목록글: string, 폴더: string, 배치: (입력: string) => { ok: boolean; 낸것: string; 까닭: string }): Record<string, string> | { 까닭: string } {
  const 항목들 = 목록글.split('\0').flatMap((항목) => {
    const 탭 = 항목.indexOf('\t');
    const 경로 = 항목.slice(탭 + 1);
    const [, 종류, sha] = 항목.slice(0, 탭).split(' ');
    return 탭 >= 0 && 종류 === 'blob' && sha !== undefined && 경로.startsWith(`tests/${폴더}/`) && 경로.endsWith('.ts') ? [{ 경로, sha }] : [];
  });
  if (항목들.length === 0) return {};
  const r = 배치(항목들.map((x) => x.sha).join('\n') + '\n');
  if (!r.ok) return { 까닭: `기준 글을 못 읽었다: ${r.까닭}` };
  // 크기는 바이트라 바이트로 자른다. utf8 이 아닌 글은 글자가 바뀌어 다음 머리가 어긋나므로 그때 못 읽은 것으로 본다
  const 몸 = Buffer.from(r.낸것, 'utf8');
  const 글들: Record<string, string> = {};
  let 자리 = 0;
  for (const { 경로, sha } of 항목들) {
    const 줄끝 = 몸.indexOf(0x0a, 자리);
    const [머리sha, 종류, 크기] = 몸.subarray(자리, 줄끝).toString('utf8').split(' ');
    if (줄끝 < 0 || 머리sha !== sha || 종류 !== 'blob') return { 까닭: `기준 글 ${경로}을 못 읽었다` };
    const 끝 = 줄끝 + 1 + Number(크기);
    글들[경로] = 몸.subarray(줄끝 + 1, 끝).toString('utf8');
    자리 = 끝 + 1;
  }
  return 글들;
}

/** git 의 blob 지문 — 고쳤다 되돌린 파일은 `git diff` 처럼 안 바뀐 것으로 본다 */
const 지문 = (몸: Buffer) => createHash('sha1').update(`blob ${몸.length}\0`).update(몸).digest('hex');

/** 받은 파일의 기준 줄을 남겨 두는 자료 폴더 파일. [이어서 작성]은 가져오지 않아 첫 실행이 남긴 줄을 다시 더한다 */
export const 받은기준이름 = 'tests-base-carried.z';

/**
 * 에이전트가 앞 작성에서 가져온 파일(저장소 기준 경로)을 기준 목록에 더한다. 수정하지 않은 채면 이번 작성이 쓴 파일로 세지 않는다.
 * 도우미 가이드 · 목록 검사가 남의 도우미를 이번에 쓴 것으로 막지 않고, 먼저 실행할 파일도 고르지 않게 한다 (작성-운영.md "도우미는 어느 작성이든 앞 작성 것을 받는다")
 * 경로들이 null 이면(이어받은 폴더라 가져오지 않았다) 첫 실행이 자료 폴더에 남긴 줄, 곧 받을 때 글의 지문을 더한다. 그 사이 기준에 들어온 경로는 기준 것을 쓴다.
 * 그 줄을 자료 폴더에 못 남기면 null
 */
export function 기준에더하기(목록글: string, 트리: string, 자료: string, 경로들: readonly string[] | null): string | null {
  const 받은 = 경로들 === null ? (안전히읽기(자료, 받은기준이름, 1_000_000) ?? '') : 경로들.map((길) => `100644 blob ${지문(readFileSync(join(트리, 길)))}\t${길}\0`).join('');
  if (경로들 !== null) {
    try {
      새로쓰기(join(자료, 받은기준이름), 받은);
    } catch {
      return null;
    }
  }
  const 있는 = new Set(목록글.split('\0').map((항목) => 항목.slice(항목.indexOf('\t') + 1)));
  return 목록글 + 받은.split('\0').filter((항목) => 항목.includes('\t') && !있는.has(항목.slice(항목.indexOf('\t') + 1))).map((항목) => `${항목}\0`).join('');
}

/**
 * 받은 파일(`기준에더하기` 가 더한 줄)의 기준 글. 기준 SHA 에 없는 글이라 `기준글묶기` 가 못 읽는다.
 * 지금 트리 파일의 지문이 그 줄과 같으면 그 글이고, 다르면([이어서 작성] 전에 이미 수정한 파일) 앞 실행이 자료 폴더에 남긴 기준 글에서 가져온다.
 * 빠지면 받은 도우미를 수정했을 때 빠른 검사와 디바이스 실행 표본이 기준 글을 통째로 못 읽는다
 */
export function 받은기준글(목록글: string, 원목록글: string, 트리: string, 폴더: string, 자료: string): Record<string, string> {
  const 원 = new Set(원목록글.split('\0').map((항목) => 항목.slice(항목.indexOf('\t') + 1)));
  let 앞글: Record<string, unknown> = {};
  try {
    앞글 = JSON.parse(안전히읽기(자료, 기준글이름, 200_000_000) ?? '{}') as Record<string, unknown>;
  } catch {
    // 앞 실행이 남긴 글을 못 읽으면 이미 수정한 받은 파일만 기준 글 없이 간다(읽는 쪽이 이유를 찍는다)
  }
  const 글들: Record<string, string> = {};
  for (const 항목 of 목록글.split('\0')) {
    const 탭 = 항목.indexOf('\t');
    const 경로 = 항목.slice(탭 + 1);
    if (탭 < 0 || 원.has(경로) || !경로.startsWith(`tests/${폴더}/`) || !경로.endsWith('.ts')) continue;
    const 몸 = existsSync(join(트리, 경로)) ? readFileSync(join(트리, 경로)) : null;
    const 앞 = 앞글[경로];
    if (몸 !== null && 지문(몸) === 항목.slice(0, 탭).split(' ')[2]) 글들[경로] = 몸.toString('utf8');
    else if (typeof 앞 === 'string') 글들[경로] = 앞;
  }
  return 글들;
}

/**
 * 기준 목록과 지금 트리의 tests 를 비교해 고친 · 지운 · 새 파일(저장소 기준 경로). 모드도 비교한다 — `git diff` 는 실행 권한만 바꾼 파일도 낸다.
 * 링크는 따라가지 않고 링크 글을 비교한다 — git 이 그렇게 담는다. 무시 목록(.DS_Store 같은)은 안 거른다 — 케이스가 가져오지 않아 고르는 데 안 걸린다
 */
// 뿌리 — 훑을 폴더. 테스트 수정 묶음은 packages/kit 도 비교한다(authoring-check-test-fix)
export function 기준과다른것(트리: string, 목록글: string, 뿌리 = 'tests'): string[] {
  const 기준 = new Map<string, string>();
  for (const 항목 of 목록글.split('\0')) {
    const 탭 = 항목.indexOf('\t');
    if (탭 < 0) continue;
    const [모드, 종류, sha] = 항목.slice(0, 탭).split(' ');
    if (종류 === 'blob' && sha !== undefined) 기준.set(항목.slice(탭 + 1), `${모드} ${sha}`);
  }
  const 지금 = new Map<string, string>();
  const 훑기 = (상대: string): void => {
    for (const d of readdirSync(join(트리, 상대), { withFileTypes: true })) {
      const 길 = `${상대}/${d.name}`;
      const 자리 = join(트리, 길);
      if (d.isDirectory()) 훑기(길);
      // 파이프 같은 것은 읽으면 멈추고 git 도 안 담는다. 실행 권한은 git 처럼 주인 비트만 본다
      else if (d.isSymbolicLink()) 지금.set(길, `120000 ${지문(Buffer.from(readlinkSync(자리)))}`);
      else if (d.isFile()) 지금.set(길, `${lstatSync(자리).mode & 0o100 ? '100755' : '100644'} ${지문(readFileSync(자리))}`);
    }
  };
  if (existsSync(join(트리, 뿌리))) 훑기(뿌리);
  return [...new Set([...기준.keys(), ...지금.keys()])].filter((f) => 기준.get(f) !== 지금.get(f)).sort();
}

/**
 * 바뀐 파일(저장소 기준 경로) — 에이전트가 기준 목록(`AUTHORING_BASE_LIST`)을 주면 그것과 비교한 tests 안의 차이, 없으면 작업 트리 상태.
 * 사본 트리에는 `.git` 이 없고 서버에서는 자식이 bare git 을 못 읽어 git 으로는 기준과의 차이를 못 센다(리뷰 M19)
 */
export function 바뀐것(트리: string, 기준목록: string | undefined): string[] | { 까닭: string } {
  if (기준목록 === undefined || 기준목록 === '') {
    const 상태 = 친다('git', ['-c', 'core.quotePath=false', 'status', '--porcelain', '-uall'], 트리);
    return 상태.ok ? 바뀐파일들(상태.낸것) : { 까닭: 상태.까닭 };
  }
  try {
    return 기준과다른것(트리, readFileSync(기준목록, 'utf8'));
  } catch (e) {
    return { 까닭: e instanceof Error ? e.message : String(e) };
  }
}

/** 기준 목록에 든 경로(저장소 기준) — 목록이 없거나 못 읽으면 null. 절 검사가 "기준에 옛 형태로 있던 케이스"를 가른다 */
export function 기준경로들(기준목록: string | undefined): Set<string> | null {
  if (기준목록 === undefined || 기준목록 === '') return null;
  try {
    return new Set(readFileSync(기준목록, 'utf8').split('\0').flatMap((항목) => (항목.includes('\t') ? [항목.slice(항목.indexOf('\t') + 1)] : [])));
  } catch {
    return null;
  }
}
