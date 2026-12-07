// main 을 적용하기만 한 merge 커밋(GitHub [Update branch])을 알아본다. 에이전트 커밋처럼 덮어쓰고 이어서 작성 · 반영을 계속한다
// (SPEC 도메인/작성-케이스.md "main 을 먼저 적용" · ARL 계획 D11). authoring-chain 이 부른다. 순환 import 를 피하려고 따로 뗐다

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

type 치기 = (명령: string, 인자: string[]) => { ok: boolean; 낸것: string; 까닭?: string };

/** [Update branch] 를 거듭 눌러도 이보다 길 일은 없다 */
const 거슬러상한 = 20;

/** 부모가 정확히 둘인가. 아니면 main 을 받으러 가지 않는다 */
export function merge커밋인가(친다: 치기, 커밋: string): boolean {
  const r = 친다('git', ['rev-list', '--parents', '-n', '1', 커밋]);
  return r.ok && r.낸것.trim().split(' ').length === 3;
}

/** 부모가 정확히 둘이고 둘째가 main 에 들어 있으면 [첫째, 둘째]. 모양만 본다 */
function main쪽부모(친다: 치기, 커밋: string, mainSha: string): [string, string] | null {
  const r = 친다('git', ['rev-list', '--parents', '-n', '1', 커밋]);
  const [, 첫째, 둘째, ...더] = r.ok ? r.낸것.trim().split(' ') : [];
  if (첫째 === undefined || 둘째 === undefined || 더.length > 0) return null;
  return 친다('git', ['merge-base', '--is-ancestor', 둘째, mainSha]).ok ? [첫째, 둘째] : null;
}

/**
 * 자식이 완료한 커밋을 찾을 때 건너뛸 merge 커밋인가. 그렇다면 첫째 부모를 낸다. 트리는 안 본다.
 * 사람이 merge 하며 수정한 커밋이어도 여기서는 건너뛰고, 올리기 전 덮어쓰기 검사(`main만적용`)가 거절한다
 */
export function main쪽merge(친다: 치기, 커밋: string, mainSha: string): string | null {
  return main쪽부모(친다, 커밋, mainSha)?.[0] ?? null;
}

/**
 * main 을 적용하기만 한 merge 커밋이면 첫째 부모, 아니면 null. 트리가 두 부모를 자동으로 merge 한 결과와 같아야 한다.
 * 사람이 merge 하며 수정한 내용은 덮어쓰지 않는다. 확인 자체를 못 했으면(임시 폴더 · git 오류) 까닭을 낸다. 첫째 부모가 에이전트 커밋인지는 부르는 쪽이 본다
 */
export function main만적용(친다: 치기, 커밋: string, mainSha: string): string | null | { 까닭: string } {
  const 부모 = main쪽부모(친다, 커밋, mainSha);
  if (부모 === null) return null;
  const 못함 = (일: string, 까닭?: string) => ({ 까닭: `main 만 적용한 merge 커밋인지 확인하지 못했다(${일}): ${까닭 ?? ''}` });
  // ponytail: 작성 컨테이너의 git 은 2.34 라 merge-tree --write-tree(2.38) 가 없어 임시 작업 폴더에서 merge 해 본다. git 을 올리면 그것으로 바꾼다
  const 폴더 = mkdtempSync(join(tmpdir(), 'main-only-'));
  const 훅없이 = ['-c', 'core.hooksPath=/dev/null'];
  try {
    const 추가 = 친다('git', [...훅없이, 'worktree', 'add', '-q', '--detach', 폴더, 부모[0]]);
    if (!추가.ok) return 못함('임시 작업 폴더', 추가.까닭);
    // 작업 폴더 환경의 GIT_DIR · GIT_WORK_TREE 는 -C 보다 앞선다. 인자로 임시 작업 폴더를 가리켜야 실제 작업 폴더를 안 건드린다
    const 깃폴더 = /^gitdir: (.+)$/m.exec(readFileSync(join(폴더, '.git'), 'utf8'))?.[1]?.trim();
    if (깃폴더 === undefined) return 못함('임시 작업 폴더의 .git');
    const 임시 = ['-C', 폴더, '--git-dir', resolve(폴더, 깃폴더), '--work-tree', 폴더, ...훅없이];
    // 충돌이면 자동 merge 결과가 아니다
    if (!친다('git', [...임시, 'merge', '-q', '--no-ff', '--no-commit', 부모[1]]).ok) return null;
    const 합친 = 친다('git', [...임시, 'write-tree']);
    const 실제 = 친다('git', ['rev-parse', `${커밋}^{tree}`]);
    if (!합친.ok || !실제.ok) return 못함('트리 읽기', 합친.까닭 ?? 실제.까닭);
    return 합친.낸것.trim() === 실제.낸것.trim() ? 부모[0] : null;
  } finally {
    rmSync(폴더, { recursive: true, force: true });
    친다('git', ['worktree', 'prune']);
  }
}

/** 머리부터 main 을 적용하기만 한 merge 커밋을 첫째 부모로 거슬러 가다 `닿을곳` 을 만나면 true, 그 밖의 커밋을 만나면 false. 확인을 못 했으면 까닭 */
export function main만적용거슬러(
  친다: 치기,
  머리: string,
  mainSha: string,
  닿을곳: (커밋: string) => boolean,
): boolean | { 까닭: string } {
  let 지금 = 머리;
  for (let i = 0; i < 거슬러상한; i += 1) {
    const 첫째 = main만적용(친다, 지금, mainSha);
    if (첫째 === null || typeof 첫째 === 'object') return 첫째 ?? false;
    if (닿을곳(첫째)) return true;
    지금 = 첫째;
  }
  return false;
}
