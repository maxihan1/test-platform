// 테스트 수정 묶음의 보통 실행이 케이스를 실행하기 직전에 사본을 남기고, 고장 내 보기가 끝날 때와 작성이 완료될 때 그 사본으로 복원한다 (도메인/BTS §3.12 "테스트 수정 묶음" 고장 낸 파일은 실행 명령이 복원한다)
import { randomUUID } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { 안전한바이트 } from './authoring-gate3.js';

/** 기록 폴더(`AUTHORING_GATE3_DIR`) 안 사본 자리. 파일은 tests 기준 경로로 둔다 */
const 사본폴더 = 'fix-snapshot';
const 사본상한 = 1024 * 1024;
const 사본길 = (기록폴더: string, 파일: string) => join(기록폴더, 사본폴더, 파일);

/** 같은 폴더의 짐작 못 할 이름에 `wx` 로 쓰고 이름을 바꾼다. 그 자리에 자식이 둔 링크가 있어도 따라가지 않고 링크를 바꿔 놓는다 */
function 바꿔쓰기(길: string, 내용: Buffer): void {
  mkdirSync(dirname(길), { recursive: true });
  const 임시 = `${길}.${randomUUID()}`;
  writeFileSync(임시, 내용, { flag: 'wx' });
  renameSync(임시, 길);
}

/** 보통 실행이 케이스를 실행하기 직전에 그 파일 내용을 남긴다. 같은 파일의 앞 사본은 덮는다(마지막 보통 실행 때 내용이 기준이다). 준비 실패 · 디바이스 없음처럼 실행하지 못한 부름은 부르지 않는다 */
export function 사본남기기(기록폴더: string, 트리: string, 파일들: readonly string[]): void {
  for (const f of 파일들) 바꿔쓰기(사본길(기록폴더, f), readFileSync(join(트리, 'tests', f)));
}

const 남긴파일들 = (기록폴더: string): string[] => {
  const 뿌리 = join(기록폴더, 사본폴더);
  return existsSync(뿌리) ? readdirSync(뿌리, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.spec.ts')).map((f) => f.split(sep).join('/')) : [];
};

/**
 * 남긴 내용과 다른 파일을 바이트 그대로 복원하고 복원한 파일을 돌려준다. 파일을 주지 않으면 남긴 파일 전부를 본다(작성 완료 때).
 * 수정 시각은 사본을 남긴 때로 맞춘다. 그 뒤 실행이 복원한 내용을 본 것이라 "고친 뒤 안 돈 파일"로 보이지 않는다(authoring-test-fix 고친뒤안돌았나)
 */
export function 사본으로복원(기록폴더: string, 트리: string, 파일들: readonly string[] = 남긴파일들(기록폴더)): string[] {
  return 파일들.filter((f) => {
    const 사본 = 사본길(기록폴더, f);
    const 남긴 = 안전한바이트(사본, 기록폴더, 사본상한);
    if (남긴 === null) return false;
    const 길 = join(트리, 'tests', f);
    if (lstatSync(길, { throwIfNoEntry: false })?.isFile() === true && readFileSync(길).equals(남긴)) return false;
    바꿔쓰기(길, 남긴);
    const 때 = statSync(사본).mtime;
    utimesSync(길, 때, 때);
    return true;
  });
}

/** 묶음의 파일 지정 실행. 보통 실행은 그대로 실행한다(사본은 케이스를 실행하는 쪽이 실행 직전에 남긴다). 고장 내 보기는 사본이 없으면 거절하고, 끝나면 중단 · 오류여도 사본으로 복원한다 */
export async function 사본과실행(기록폴더: string, 트리: string, 파일들: readonly string[], 고장: boolean, 일: () => Promise<number>): Promise<number> {
  if (!고장) return 일();
  const 없음 = 파일들.filter((f) => 안전한바이트(사본길(기록폴더, f), 기록폴더, 사본상한) === null);
  if (없음.length > 0) {
    console.error(`수정 후 확인 실행(파일을 지정하고 --고장 없이)을 먼저 한다. 그 실행 때 내용이 없어 고장 낸 파일을 복원할 수 없다: ${없음.join(' · ')}`);
    return 2;
  }
  try {
    return await 일();
  } finally {
    const 복원 = 사본으로복원(기록폴더, 트리, 파일들);
    if (복원.length > 0) console.log(`[고장 내 보기] 고장 낸 파일 ${복원.length}건을 마지막 보통 실행 때 내용으로 복원했다. 손으로 복원하지 않는다: ${복원.join(' · ')}`);
  }
}
