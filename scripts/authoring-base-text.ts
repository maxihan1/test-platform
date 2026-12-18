// 에이전트가 자료 폴더에 둔 기준 글(작성 시작 때의 tests 글)을 읽는다. 빠른 검사와 디바이스 실행의 표본이 같이 쓴다
// 다른 모듈을 가져다 쓰지 않는다. 디바이스 실행 코드가 불러도 순환 import 가 새로 생기지 않게 authoring-check-quality 에서 옮겼다

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** 에이전트가 기준 목록 옆에 두는 기준 글. 케이스 폴더 .ts 파일의 경로 → 기준 SHA 의 글(JSON) */
export const 기준글이름 = 'tests-base-text.json';

/**
 * 기준 글을 에이전트가 기준 목록 옆에 둔 기준 글 파일에서 읽는다. 목록에 없는 파일은 새 파일이라 뺀다.
 * 작성 트리에는 .git 이 없어 git 으로는 못 읽는다(authoring-base-list.ts 기준글묶기). 하나라도 못 읽으면 이유를 돌려주고 부르는 쪽이 경고 머리에 싣는다
 */
export function 기준글읽기(기준목록: string | undefined, 경로들: readonly string[]): Map<string, string> | { 까닭: string } {
  if (기준목록 === undefined || 기준목록 === '') return { 까닭: '기준 목록 파일이 없다' };
  let 목록글: string;
  try {
    목록글 = readFileSync(기준목록, 'utf8');
  } catch (e) {
    return { 까닭: `기준 목록을 못 읽었다: ${e instanceof Error ? e.message : String(e)}` };
  }
  const 목록경로 = new Set(목록글.split('\0').map((항목) => 항목.slice(항목.indexOf('\t') + 1)));
  const 볼 = 경로들.filter((p) => 목록경로.has(p));
  if (볼.length === 0) return new Map();
  let 묶음: Record<string, string | undefined>;
  try {
    묶음 = JSON.parse(readFileSync(join(dirname(기준목록), 기준글이름), 'utf8')) as Record<string, string | undefined>;
  } catch (e) {
    return { 까닭: `기준 글 파일을 못 읽었다: ${e instanceof Error ? e.message : String(e)}` };
  }
  const 글들 = new Map<string, string>();
  for (const 경로 of 볼) {
    const 글 = 묶음[경로];
    if (typeof 글 !== 'string') return { 까닭: `기준 글 파일에 ${경로}이 없다` };
    글들.set(경로, 글);
  }
  return 글들;
}
