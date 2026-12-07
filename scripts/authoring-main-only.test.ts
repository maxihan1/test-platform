// main 을 적용하기만 한 merge 커밋([Update branch]) 인정. 원격까지 둔 임시 git 저장소로 덮어쓰기 검사를 실제로 돌려 본다 (작성-케이스.md "main 을 먼저 적용")
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 덮어쓸수없는까닭 } from './authoring-chain.js';

// GIT_* 를 전부 뺀다 — pre-push 훅 안에서는 git 이 GIT_DIR 을 넣어 두어 이 저장소에 커밋한다 (HOOKS.md)
const 깨끗한환경 = Object.fromEntries(Object.entries(process.env).filter(([키]) => !키.startsWith('GIT_')));
const 자리들: string[] = [];

afterEach(() => {
  for (const 자리 of 자리들.splice(0)) rmSync(자리, { recursive: true, force: true });
});

/** `작업폴더식` 이면 authoring-copy 의 사본처럼 .git 을 트리 밖에 두고 GIT_DIR · GIT_WORK_TREE 를 환경으로 준다 */
function 판(작업폴더식 = false) {
  const 뿌리 = mkdtempSync(join(tmpdir(), 'main-only-test-'));
  자리들.push(뿌리);
  const 원격 = join(뿌리, 'origin.git');
  const 트리 = join(뿌리, 'work');
  const 깃폴더 = join(뿌리, 'work.git');
  let 환경: Record<string, string | undefined> = 깨끗한환경;
  const 친다 = (명령: string, 인자: string[], cwd = 트리) => {
    const r = spawnSync(명령, ['-c', 'user.name=검사', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...인자], {
      cwd,
      encoding: 'utf8',
      env: 환경,
    });
    return { ok: r.status === 0, 낸것: r.stdout, 까닭: r.stderr };
  };
  const 깃 = (인자: string[]) => 친다('git', 인자);
  친다('git', ['init', '-q', '--bare', '-b', 'main', 원격], 뿌리);
  친다('git', ['clone', '-q', 원격, 트리], 뿌리);
  if (작업폴더식) {
    renameSync(join(트리, '.git'), 깃폴더);
    환경 = { ...깨끗한환경, GIT_DIR: 깃폴더, GIT_WORK_TREE: 트리 };
  }
  const 커밋 = (파일: string, 글: string, 제목: string) => {
    writeFileSync(join(트리, 파일), 글);
    깃(['add', '-A']);
    깃(['commit', '-q', '-m', 제목]);
    return 깃(['rev-parse', 'HEAD']).낸것.trim();
  };
  커밋('README.md', '바탕\n', '바탕');
  깃(['push', '-q', 'origin', 'HEAD:refs/heads/main']);
  깃(['checkout', '-q', '-b', 'author-5']);
  커밋('PAY-002.spec.ts', '케이스\n', '[WS-작성] PAY 작성 요청 5번 케이스');
  깃(['checkout', '-q', 'main']);
  const mainSha = 커밋('main.txt', 'main 의 검사 수정\n', 'main');
  깃(['push', '-q', 'origin', 'main']);
  깃(['checkout', '-q', 'author-5']);
  /** GitHub [Update branch] 처럼 main 을 author-5 에 merge 하고 올린다 */
  const 갱신 = (손대기?: () => void) => {
    깃(['merge', '-q', '--no-ff', '--no-commit', mainSha]);
    손대기?.();
    깃(['add', '-A']);
    깃(['commit', '-q', '-m', "Merge branch 'main' into author-5"]);
  };
  const 올리기 = () => 깃(['push', '-q', '--force', 'origin', 'HEAD:refs/heads/author-5']);
  return { 트리, 깃폴더, 친다: (명령: string, 인자: string[]) => 친다(명령, 인자), 깃, 커밋, 갱신, 올리기, mainSha };
}

describe('덮어쓰기 검사: main 을 적용하기만 한 merge 커밋 (ARL D11)', () => {
  it('[Update branch] 가 만든 merge 커밋은 에이전트 커밋으로 보고 덮어쓴다 · 두 번 눌러도 같다', () => {
    const g = 판();
    g.갱신();
    expect(g.올리기().ok).toBe(true);
    expect(덮어쓸수없는까닭(g.친다, 5)).toBeNull();
    g.깃(['checkout', '-q', 'main']);
    g.커밋('main2.txt', '또\n', 'main 둘째');
    g.깃(['push', '-q', 'origin', 'main']);
    g.깃(['checkout', '-q', 'author-5']);
    g.깃(['merge', '-q', '--no-ff', '-m', "Merge branch 'main' into author-5", 'main']);
    expect(g.올리기().ok).toBe(true);
    expect(덮어쓸수없는까닭(g.친다, 5)).toBeNull();
  });

  it('작업 폴더처럼 GIT_DIR · GIT_WORK_TREE 가 환경에 있어도 임시 작업 폴더에서 merge 하고 작업 폴더는 건드리지 않는다', () => {
    const g = 판(true);
    g.갱신();
    expect(g.올리기().ok).toBe(true);
    const 머리전 = g.깃(['rev-parse', 'HEAD']).낸것;
    g.깃(['checkout', '-q', '--detach', 'HEAD~1']);
    expect(덮어쓸수없는까닭(g.친다, 5)).toBeNull();
    expect(existsSync(join(g.깃폴더, 'MERGE_HEAD'))).toBe(false);
    expect(g.깃(['status', '--porcelain']).낸것).toBe('');
    expect(g.깃(['rev-parse', 'HEAD']).낸것).not.toBe(머리전);
  });

  it('임시 작업 폴더를 못 만들면 사람 커밋이라 하지 않고 다시 해 볼 실패로 낸다', () => {
    const g = 판();
    g.갱신();
    g.올리기();
    const 막힘 = (명령: string, 인자: string[]) => (인자.includes('worktree') && 인자.includes('add') ? { ok: false, 낸것: '', 까닭: '디스크가 찼다' } : g.친다(명령, 인자));
    expect(덮어쓸수없는까닭(막힘, 5)).toMatchObject({ 그만: false, 까닭: expect.stringContaining('디스크가 찼다') });
  });

  it('merge 하면서 사람이 내용을 수정했으면 덮어쓰지 않는다', () => {
    const g = 판();
    g.갱신(() => writeFileSync(join(g.트리, 'PAY-002.spec.ts'), '사람이 수정한 케이스\n'));
    g.올리기();
    expect(덮어쓸수없는까닭(g.친다, 5)).toMatchObject({ 그만: true, 까닭: expect.stringContaining('사람이 푸시한') });
  });

  it('둘째 부모가 main 에 없는 merge 커밋은 덮어쓰지 않는다', () => {
    const g = 판();
    g.깃(['checkout', '-q', '-b', 'other', 'main~1']);
    const 남의것 = g.커밋('other.txt', '남의 브랜치\n', '남의 커밋');
    g.깃(['checkout', '-q', 'author-5']);
    g.깃(['merge', '-q', '--no-ff', '-m', 'merge other', 남의것]);
    g.올리기();
    expect(덮어쓸수없는까닭(g.친다, 5)).toMatchObject({ 그만: true });
  });

  it('첫째 부모가 사람 커밋이면 main 만 적용했어도 덮어쓰지 않는다', () => {
    const g = 판();
    g.커밋('PAY-002.spec.ts', '사람 커밋\n', '리뷰 반영');
    g.갱신();
    g.올리기();
    expect(덮어쓸수없는까닭(g.친다, 5)).toMatchObject({ 그만: true });
  });

  it('검사가 만든 임시 작업 폴더는 남기지 않는다', () => {
    const g = 판();
    g.갱신();
    g.올리기();
    덮어쓸수없는까닭(g.친다, 5);
    expect(g.깃(['worktree', 'list', '--porcelain']).낸것.match(/^worktree /gm)).toHaveLength(1);
  });
});
