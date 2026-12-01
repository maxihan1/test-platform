// pre-push 훅의 부하 대응 계약. 흔들린 Fail 다시 실행 · 한 번에 하나만 실행하는 잠금 · 통째로 실행하지 않는 테스트 선택 규칙 (2026-12-01 사용자)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lstatSync, rmSync, symlinkSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { HOOK, ZERO, 깨끗한환경, 임시저장소, 저장소에서돌린다, 불린것 } from './hook-fixture.mjs';

// vitest json 보고서 자리(--outputFile.json=…)에 apps/x.test.ts 가 Fail 이라고 적고 Fail 로 끝나는 가짜 npm
const 보고서에Fail = `for a in "$@"; do case "$a" in --outputFile.json=*) printf '{"testResults":[{"name":"%s/apps/x.test.ts","status":"failed"},{"name":"%s/apps/y.test.ts","status":"passed"}]}' "$(pwd -P)" "$(pwd -P)" > "\${a#--outputFile.json=}" ;; esac; done; exit 1`;

const 있다 = (경로) => {
  try {
    lstatSync(경로);
    return true;
  } catch {
    return false;
  }
};

// 맥 부하로 흔들린 Fail 로 3주에 123번 막혔다. Fail 파일이 매번 달랐다
test('테스트가 Fail 나면 Fail 난 파일만 worker 하나로 다시 실행하고, Pass 면 통과시키며 이름과 누적 횟수를 남긴다', () => {
  const 저장소 = 임시저장소(['apps/x.ts']);
  try {
    const r = 저장소에서돌린다(저장소, { NPM_ON: '--reporter=json', NPM_SH: 보고서에Fail });
    assert.equal(r.code, 0, `다시 실행해서 Pass 인데 막았다: ${r.out}`);
    assert.match(불린것(저장소.기록), /^test --silent -- --maxWorkers=1 apps\/x\.test\.ts$/m, 'Fail 난 파일만 worker 하나로 다시 실행하지 않았다');
    assert.match(r.out, /부하로 흔들린 Fail\): apps\/x\.test\.ts\(누적 1번\)/, `다시 실행해서 넘어간 파일 이름과 누적 횟수를 안 남겼다: ${r.out}`);
  } finally {
    rmSync(저장소.뿌리, { recursive: true, force: true });
  }
});

// Unhandled Errors 는 json 보고서에 안 실리고 어느 파일 것인지도 모른다. 같이 Fail 난 파일만 다시 실행해 Pass 면 가려진다 (코드 리뷰)
test('다시 실행해도 Fail 이거나, 어느 파일인지 못 읽거나, Unhandled Errors 가 있으면 막는다', () => {
  for (const 환경 of [
    { NPM_ON: '--reporter=json', NPM_SH: 보고서에Fail, NPM_FAIL: '--maxWorkers=1' },
    { NPM_FAIL: 'test:related' },
    { NPM_ON: '--reporter=json', NPM_SH: `echo "Vitest caught 1 unhandled error during the test run."; ${보고서에Fail}` },
  ]) {
    const 저장소 = 임시저장소(['apps/x.ts']);
    try {
      const r = 저장소에서돌린다(저장소, 환경);
      assert.equal(r.code, 1, `${JSON.stringify(환경)} 인데 통과했다: ${r.out}`);
      if (!환경.NPM_FAIL) assert.doesNotMatch(불린것(저장소.기록), /--maxWorkers=1/, 'Unhandled Errors 가 있는데 다시 실행했다');
    } finally {
      rmSync(저장소.뿌리, { recursive: true, force: true });
    }
  }
});

// 세션 여럿이 동시에 push 하면 CPU 를 나눠 써 흔들렸다
test('다른 pre-push 가 잠금을 쥐고 있으면 대기했다가 풀리면 검사하고, 끝나면 잠금을 푼다', async () => {
  const 저장소 = 임시저장소(['apps/x.ts']);
  const 잠금 = join(저장소.뿌리, '.git', 'pre-push.lock');
  // 훅은 잠금 주인의 명령 줄에 pre-push 가 있어야 살아 있는 검사로 본다
  const 주인 = spawn('bash', ['-c', 'sleep 60; true', 'pre-push-holder']);
  symlinkSync(String(주인.pid), 잠금);
  const 자식 = spawn(HOOK, ['origin', 'https://example.com/r.git'], { cwd: 저장소.뿌리, env: { ...깨끗한환경, PATH: `${저장소.가짜}:${process.env.PATH}` } });
  try {
    let out = '';
    자식.stdout.on('data', (d) => (out += d));
    자식.stderr.on('data', (d) => (out += d));
    const 끝 = new Promise((ok) => 자식.on('close', ok));
    자식.stdin.end(`refs/heads/b ${저장소.sha} refs/heads/b ${ZERO}\n`);
    for (let i = 0; i < 100 && !/대기해요/.test(out); i++) await new Promise((ok) => setTimeout(ok, 200));
    assert.match(out, /대기해요/, `잠금이 있는데 대기하지 않았다: ${out}`);
    assert.equal(불린것(저장소.기록), '', '잠금이 풀리기 전에 검사를 시작했다');
    rmSync(잠금, { force: true });
    assert.equal(await 끝, 0, `잠금이 풀린 뒤 통과하지 못했다: ${out}`);
    assert.ok(!있다(잠금), '검사가 끝났는데 잠금이 남았다');
  } finally {
    자식.kill();
    주인.kill();
    rmSync(저장소.뿌리, { recursive: true, force: true });
  }
});

test('주인이 pre-push 가 아닌 잠금(강제 종료로 남은 것 · pid 재사용)은 대기 없이 가져간다', () => {
  for (const 주인pid of ['99999999', String(process.pid)]) {
    const 저장소 = 임시저장소(['apps/x.ts']);
    try {
      const 잠금 = join(저장소.뿌리, '.git', 'pre-push.lock');
      symlinkSync(주인pid, 잠금);
      const r = 저장소에서돌린다(저장소);
      assert.equal(r.code, 0, `막혔다: ${r.out}`);
      assert.doesNotMatch(r.out, /대기해요/, `주인이 pre-push 가 아닌 잠금(${주인pid})인데 대기했다`);
      assert.ok(!있다(잠금), '검사가 끝났는데 잠금이 남았다');
    } finally {
      rmSync(저장소.뿌리, { recursive: true, force: true });
    }
  }
});


// migration 은 어떤 코드도 import 하지 않아 related 가 못 고른다. 표를 읽는 DB 묶음만 전부 돈다.
// 단위 테스트까지 전부 돌던 때는 마이그레이션 PR 마다 800건이 더 돌았다 (2026-12-01 실측)
test('migration 이 바뀐 커밋은 DB 묶음만 전부 돌고 단위 테스트는 바뀐 코드와 이어진 것만 돈다', () => {
  const 저장소 = 임시저장소(['db/migrations/20990101000000_x.sql', 'apps/admin/src/execution/x.ts']);
  try {
    const r = 저장소에서돌린다(저장소);
    assert.equal(r.code, 0, `막혔다: ${r.out}`);
    const 호출 = 불린것(저장소.기록);
    assert.match(호출, /^test --silent -- --project db --reporter/m, `migration 을 바꿨는데 DB 묶음을 전부 안 돌렸다: ${호출}`);
    assert.doesNotMatch(호출, /--project unit --project db/, `migration 때문에 단위 테스트를 전부 돌렸다: ${호출}`);
    assert.match(호출, /^run test:related .*--project unit --project slow apps\/admin\/src\/execution\/x\.ts/m, `바뀐 코드와 이어진 테스트를 안 골랐다: ${호출}`);
    assert.match(호출, /^run test:always\b/m, 'migration 파일을 읽는 검사(test:always)를 안 돌렸다');
  } finally {
    rmSync(저장소.뿌리, { recursive: true, force: true });
  }
});

// test:always 목록이 package.json 에 있어 목록만 고친 PR 이 전부 돌았다(2주에 7번 · 2026-12-01 실측). 의존성이 바뀌면 lockfile 이 같이 바뀐다
test('package.json 만 바뀐 커밋은 전체를 안 돌고, package.json 을 related 에 넘기지 않는다', () => {
  for (const 파일들 of [['package.json'], ['package.json', 'apps/runner/src/x.ts']]) {
    const 저장소 = 임시저장소(파일들);
    try {
      const r = 저장소에서돌린다(저장소);
      assert.equal(r.code, 0, `막혔다: ${r.out}`);
      const 호출 = 불린것(저장소.기록);
      assert.doesNotMatch(호출, /^test\b/m, `${파일들} 을 바꿨는데 전체 단위 테스트를 돌렸다: ${호출}`);
      // 넘기면 vitest 의 forceRerunTriggers 에 걸려 전부 돈다
      assert.doesNotMatch(호출, /^run test:related .*package\.json/m, `package.json 을 related 에 넘겼다: ${호출}`);
      assert.match(호출, /^run test:always\b/m, `늘 도는 검사를 안 돌렸다: ${호출}`);
    } finally {
      rmSync(저장소.뿌리, { recursive: true, force: true });
    }
  }
});

// 표 29건을 messages.ts 가 모으고 거의 모든 화면이 그 파일을 써서 표 하나만 고쳐도 576건이 따라왔다 (2026-12-01 실측).
// 한국어 화면은 표를 거치지 않고, 표와 화면 문구 대조는 messages.test.ts(test:always)가 매번 본다
test('화면 문구 표(messages)는 바뀐 것과 이어진 테스트를 고를 때 뺀다', () => {
  for (const [파일들, 화면] of [
    [['apps/admin/src/web/messages/cases.ts', 'apps/admin/src/web/messages.ts', 'apps/admin/src/web/Cases.tsx'], true],
    [['apps/admin/src/web/messages/cases.ts'], false],
  ]) {
    const 저장소 = 임시저장소(파일들);
    try {
      const r = 저장소에서돌린다(저장소);
      assert.equal(r.code, 0, `막혔다: ${r.out}`);
      const 호출 = 불린것(저장소.기록);
      assert.doesNotMatch(호출, /^run test:related .*messages/m, `문구 표를 related 에 넘겼다: ${호출}`);
      assert.equal(/^run test:related .*apps\/admin\/src\/web\/Cases\.tsx/m.test(호출), 화면, `같이 바꾼 화면의 테스트 고르기가 틀렸다: ${호출}`);
      assert.match(호출, /^run test:always\b/m, `표 대조 검사(test:always)를 안 돌렸다: ${호출}`);
    } finally {
      rmSync(저장소.뿌리, { recursive: true, force: true });
    }
  }
});
