import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';

// tests/** 는 Playwright 전용이라 Vitest가 집어가면 안 된다 (SPEC §9.1)
// `*.test.ts` 는 `.test.tsx` 를 안 문다. 확장자를 한 무늬에 담아 뿌리마다 빠지는 쪽이 없게 한다
const 검사자리 = ['apps/**/*.test.ts?(x)', 'packages/**/*.test.ts?(x)', 'scripts/**/*.test.ts?(x)'];

// 설정을 저장소 루트 밖에서 불러도 같은 목록이 나오게 이 파일 자리를 기준으로 읽는다(코드 검토 PR #186)
const 루트 = import.meta.dirname;

function 검사파일들(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules' || e.name === 'dist') return [];
    const p = join(dir, e.name);
    if (e.isDirectory()) return 검사파일들(p);
    return /\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}

// DB 검사 파일은 같은 DB 하나를 쓴다. 병렬로 돌리면 접두사를 갈라 놔도 안 막히는 간섭이 남는다 —
// recoverRunning() 처럼 표 전체를 범위로 잡는 제품 코드는 남의 fixture 까지 닫는다 (spec-review G4).
// 그래서 DATABASE_URL 을 읽는 파일만 한 프로세스에서 차례로 돌리고 나머지는 동시에 돈다 (2026-10-09 — 전부 차례로 돌 때 본문 55초 · 전체 4~5분).
// 목록을 손으로 적지 않는다 — 새 DB 검사가 생기면 저절로 이쪽으로 온다
const DB파일 = ['apps', 'packages', 'scripts']
  .flatMap((d) => 검사파일들(join(루트, d)))
  .filter((f) => readFileSync(f, 'utf8').includes('DATABASE_URL'))
  .map((f) => relative(루트, f));

// 혼자 14~72초씩 걸려 전체 5분 46초 중 4분 가까이를 먹던 검사(2026-11-19 실측). 시나리오 실행 · 작성 에이전트 git 흐름을 실제처럼 돌린다.
// pre-push 가 전체를 다시 실행할 때(package-lock.json 변경)도 이 묶음은 --changed 로 변경된 코드와 이어진 것만 실행한다(.claude/hooks/pre-push).
// DB 검사는 이 묶음에 안 든다(아래 걸러 냄) — DB 묶음에 남아야 한 프로세스에서 차례로 돈다
const 무거운검사목록 = [
  'apps/runner/scenario/e2e.test.ts',
  'apps/runner/scenario/real-phone.test.ts',
  'apps/runner/scenario/push-e2e.test.ts',
  'scripts/authoring-main-merge.test.ts',
  'scripts/authoring-draft-login.test.ts',
  'scripts/authoring-conflicts-io.test.ts',
  'scripts/authoring-typecheck.test.ts',
];
const 무거운검사 = 무거운검사목록.filter((f) => !DB파일.includes(f));

export default defineConfig({
  test: {
    // `vitest --changed` · `related` 는 변경된 것과 이어진 검사만 실행한다. migration · lockfile · tsconfig 는 어떤 코드도 import 하지 않아
    // 변경해도 검사가 선택되지 않는다. 이것들이 변경되면 전체를 실행한다.
    // 패턴은 절대 경로에 대므로 `**/` 로 시작해야 걸린다. 경로에 점 폴더(.claude/worktrees)가 끼면 그래도 안 걸린다.
    // 그래서 pre-push 는 이것에 기대지 않고 파일 이름을 직접 본다(2026-09-25 실측). migration 이면 DB 묶음만 전부 실행하고
    // related 에는 코드 파일만 넘긴다(.claude/hooks/pre-push · 2026-12-01)
    forceRerunTriggers: [
      ...configDefaults.forceRerunTriggers,
      '**/db/migrations/**',
      '**/db/init/**',
      '**/package-lock.json',
      '**/tsconfig.json',
    ],
    projects: [
      // 파일이 끝날 때 그 파일의 연결 풀을 닫는다 — 안 닫으면 연결이 쌓여 DB 상한을 넘는다 (setup 파일 머리 주석)
      {
        extends: true,
        test: { name: 'db', include: DB파일, setupFiles: ['apps/admin/src/db/test-setup.ts'], poolOptions: { forks: { singleFork: true } } },
      },
      // 동시에 돌면 CPU 를 나눠 써 무거운 검사가 기본 5초를 넘긴다. 멈춤을 잡는 데는 30초로 충분하다
      { extends: true, test: { name: 'unit', include: 검사자리, exclude: [...configDefaults.exclude, ...DB파일, ...무거운검사], testTimeout: 30_000 } },
      // 준비(beforeAll)도 무겁다 — DB 검사와 같이 도는 push 에서 real-phone 의 준비가 기본 10초를 넘겨 떨어졌다(2026-11-19, 혼자는 통과)
      { extends: true, test: { name: 'slow', include: 무거운검사, testTimeout: 30_000, hookTimeout: 30_000 } },
    ],
  },
});
