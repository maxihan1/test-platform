// 가드의 금지 명령 판정. 이 검사는 **양방향**이다 —
// 막아야 할 것을 막는가, 그리고 막지 말아야 할 것을 통과시키는가.
// 안전 장치를 느슨하게 만드는 변경이라 한쪽만 보면 위험하다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fanoutVerdict, isBanned, scanVerdict, 막기코드, 막기폴더 } from './guard.mjs';

test('진짜 위험한 명령을 막는다', () => {
  for (const cmd of [
    'git branch -D feature',
    'git push --force origin main',
    'git push -f origin main',
    'npm run migrate:down',
    'rm -rf /etc',
    'rm -rf /Users',
    'rm -rf /Users/maxi.moff',
    'rm -rf /Users/maxi.moff/',
    'cd /repo && git branch -D old-branch',
  ]) {
    assert.ok(isBanned(cmd), `막았어야 한다: ${cmd}`);
  }
});

test('조회 명령은 통과시킨다 (2026-09-18 오탐)', () => {
  // grep 패턴 속 문자열이 실행 명령으로 오인됐다
  for (const cmd of [
    'grep -n "branch -D" .claude/scripts/guard.mjs',
    "grep -rn 'push --force' docs/",
    'echo "git branch -D 는 금지다"',
    'cat CLAUDE.md | grep "branch -D"',
    'git branch -a',
    'git branch -d merged-branch',
    'git push origin --delete old-remote',
    'git log --oneline',
    // 2026-10-09 오탐 — 맥의 임시 폴더는 /Users 아래에 있다
    'rm -rf /Users/maxi.moff/.claude/jobs/9b90ddef/tmp/x',
  ]) {
    assert.ok(!isBanned(cmd), `통과했어야 한다: ${cmd}`);
  }
});

test('따옴표를 제거해도 실행 구간은 여전히 잡는다', () => {
  // 따옴표 제거가 과해서 진짜 명령까지 놓치면 안 된다
  assert.ok(isBanned('git branch -D "my branch"'), '따옴표 인자가 붙은 강제 삭제를 놓쳤다');
  assert.ok(isBanned("git push --force 'origin' main"), '따옴표 인자가 붙은 강제 push 를 놓쳤다');
});

test('세미콜론·파이프로 이어 붙여도 잡는다', () => {
  assert.ok(isBanned('echo hi; git branch -D foo'), '뒤 구간의 강제 삭제를 놓쳤다');
  assert.ok(isBanned('ls && git push --force'), '&& 뒤의 강제 push 를 놓쳤다');
});

test('무늬로 프로세스를 찾아 끄는 명령은 자기 셸까지 끈다 — 막는다 (2026-09-30 · 2026-10-01 두 번)', () => {
  // 명령 줄에 그 무늬가 들어 있어 도구 셸이 자기 자신을 찾아 끈다. 결과도 정리도 없이 셸이 죽는다
  for (const cmd of [
    'pkill -f "tsx apps/admin/src/app.ts"',
    'pkill -9 -f app.ts',
    'for p in $(pgrep -f "tsx apps/admin/src/app.ts"); do kill $p; done',
    'kill $(pgrep -f app.ts)',
    'kill -9 $(pgrep -af vite)',
    'pkill -fx app.ts',
    'pkill --full app.ts',
    'kill `pgrep -f app.ts`',
    'pgrep -f app.ts | xargs kill',
    'pgrep -af vite | xargs -r kill -9',
  ]) {
    assert.equal(isBanned(cmd), '무늬로 프로세스 끄기', `막았어야 한다: ${cmd}`);
  }
  for (const cmd of [
    'pgrep -af "apps/admin/src/app.ts"',
    'pgrep -af app.ts | head -3',
    'kill 12345',
    'pkill node',
    'grep -n "pkill -f" docs/SETUP.md',
    'ps aux | grep app.ts',
  ]) {
    assert.ok(!isBanned(cmd), `통과했어야 한다: ${cmd}`);
  }
});

test('같은 뜻의 다른 형태도 막는다 — 덮어쓰기 깃발 · 묶은 깃발 · + 참조 · 홈 폴더 · dbmate · 셸로 감싼 명령 (리뷰 L2)', () => {
  for (const [cmd, 이유] of [
    ['git push --force-with-lease origin x', '강제 push'],
    ['git push --force-if-includes origin x', '강제 push'],
    ['git push -fu origin x', '강제 push'],
    ['git push -uf origin x', '강제 push'],
    ['git push origin +main', '강제 push'],
    ['git push origin +HEAD:main', '강제 push'],
    ['git branch --delete --force old', '브랜치 강제 삭제'],
    ['git branch -d -f old', '브랜치 강제 삭제'],
    ['git branch -df old', '브랜치 강제 삭제'],
    ['git branch -fd old', '브랜치 강제 삭제'],
    ['git branch --force -d old', '브랜치 강제 삭제'],
    ['rm -rf ~', '루트 경로 삭제'],
    ['rm -rf ~/', '루트 경로 삭제'],
    ['rm -rf $HOME', '루트 경로 삭제'],
    ['rm -rf ${HOME}/', '루트 경로 삭제'],
    ['rm -fr /etc', '루트 경로 삭제'],
    ['rm -r -f /etc', '루트 경로 삭제'],
    ['rm -Rf /', '루트 경로 삭제'],
    ['rm --recursive --force /Users', '루트 경로 삭제'],
    ['rm -rf ~/*', '루트 경로 삭제'],
    ['rm -rf $HOME/*', '루트 경로 삭제'],
    ['rm -rf /Users/maxi.moff/*', '루트 경로 삭제'],
    ['rm -rf build /', '루트 경로 삭제'],
    ['bash --norc -c "rm -rf /etc"', '루트 경로 삭제'],
    ["bash -c -- 'git push -f'", '강제 push'],
    ["/bin/bash -c 'git push -f'", '강제 push'],
    ["cd x && sh -c 'git branch -D old'", '브랜치 강제 삭제'],
    ['dbmate rollback', '마이그레이션 되돌리기'],
    ['dbmate --url "$DATABASE_URL" down', '마이그레이션 되돌리기'],
    ['docker run --rm ghcr.io/amacneil/dbmate:2 --url x rollback', '마이그레이션 되돌리기'],
    ['bash -c "git push --force origin main"', '강제 push'],
    ["sh -c 'git branch -D old'", '브랜치 강제 삭제'],
    ['zsh -lc "rm -rf ~"', '루트 경로 삭제'],
    ["eval 'git push -f'", '강제 push'],
  ]) {
    assert.equal(isBanned(cmd), 이유, `막았어야 한다: ${cmd}`);
  }
  for (const cmd of [
    'git push -u origin x',
    'git push --follow-tags origin x',
    'git push origin --delete old',
    'git push -d origin old',
    'git branch -d old',
    'git branch --delete old',
    'git branch -f old HEAD~1',
    'gh pr merge 441 --merge --delete-branch --match-head-commit abc',
    'rm -rf ./build',
    'rm -rf node_modules/@platform',
    'rm -rf ~/Projects/x/build',
    'rm -f /tmp/x',
    'rm -rf /Users/maxi.moff/.claude/jobs/9b90ddef/tmp/x',
    'rm -rf /Users/maxi.moff/.claude/jobs/9b90ddef/tmp/*',
    'rm -rf ./x > /dev/null',
    "echo sh -c 'rm -rf /etc'",
    'dbmate up',
    'dbmate --url x --migrations-dir /db/migrations --no-dump-schema up',
    'bash -c "git push origin main"',
    'grep -n "bash -c \'git push -f\'" docs/HOOKS.md',
    'echo "eval \'git branch -D x\'"',
  ]) {
    assert.equal(isBanned(cmd), null, `통과했어야 한다: ${cmd}`);
  }
});

test('막는 이유를 함께 돌려준다', () => {
  assert.equal(isBanned('git branch -D x'), '브랜치 강제 삭제');
  assert.equal(isBanned('git branch -d x'), null);
});

const 작성프롬프트 = (묶음) => `MKT 서비스의 테스트케이스 가운데 「${묶음}」 묶음을 만든다.\n\n**맡은 줄** …`;

test('케이스 작성 보조는 묶음 넷까지 — 다섯 번째 새 묶음은 거절한다 (2026-10-04 · MKT 11211 은 세 차례를 돌았다)', () => {
  const 기록 = ['장바구니', '주문', '게시판', '회원'];
  assert.ok(fanoutVerdict(기록, 작성프롬프트('관리자')).거절);
  assert.deepEqual(fanoutVerdict(기록.slice(0, 3), 작성프롬프트('회원')), { 셈: '회원' });
});

test('같은 묶음을 다시 띄우는 것은 한 번까지 — 물러서기도 그 한 번을 쓴다', () => {
  assert.deepEqual(fanoutVerdict(['주문'], 작성프롬프트('주문')), { 셈: '주문' });
  assert.ok(fanoutVerdict(['주문', '주문'], 작성프롬프트('주문')).거절);
});

test('케이스 작성 뼈대가 아닌 보조(화면 훑기 등)는 세지 않는다', () => {
  const 훑기 = 'MKT 서비스의 화면을 훑어 기록한다. 케이스는 만들지 않는다.';
  assert.deepEqual(fanoutVerdict(['a', 'b', 'c', 'd'], 훑기), { 셈: null });
});

test('fanout 모드 — 작성 자식이 아니면 세지 않고, 기록을 못 쓰면 막지 않고 지나간다', async () => {
  const { execFileSync } = await import('node:child_process');
  const 가드 = new URL('./guard.mjs', import.meta.url).pathname;
  const 입력 = JSON.stringify({ tool_input: { prompt: 작성프롬프트('주문') } });
  const 돌린다 = (env) => execFileSync('node', [가드, 'fanout'], { input: 입력, env: { PATH: process.env.PATH, ...env }, stdio: 'pipe' });
  assert.doesNotThrow(() => 돌린다({}));
  assert.doesNotThrow(() => 돌린다({ AUTHORING_GATE3_DIR: '/없는/자리' }));
});

test('fanout 모드 — 기록에 한 줄씩 덧붙이고, 다섯 번째 묶음은 exit 2 로 막는다', async () => {
  const { spawnSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync, readFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const 가드 = new URL('./guard.mjs', import.meta.url).pathname;
  const 자리 = mkdtempSync(`${tmpdir()}/fanout-`);
  writeFileSync(`${자리}/fanout.log`, 'a\nb\nc\n');
  const 띄운다 = (묶음) => spawnSync('node', [가드, 'fanout'], {
    input: JSON.stringify({ tool_input: { prompt: 작성프롬프트(묶음) } }),
    env: { PATH: process.env.PATH, AUTHORING_GATE3_DIR: 자리 },
  });
  assert.equal(띄운다('d').status, 0);
  assert.equal(readFileSync(`${자리}/fanout.log`, 'utf8'), 'a\nb\nc\nd\n');
  assert.equal(띄운다('e').status, 2);
  assert.equal(readFileSync(`${자리}/fanout.log`, 'utf8'), 'a\nb\nc\nd\n');
});

test('훅이 세는 문구가 fanout.md §4 뼈대 첫 줄과 맞는다 — 뼈대가 바뀌면 훅이 말없이 0 을 센다', async () => {
  const { readFileSync } = await import('node:fs');
  const 뼈대 = readFileSync(new URL('../skills/tpx-author/references/fanout.md', import.meta.url), 'utf8')
    .split('\n').find((줄) => 줄.includes('묶음을 만든다') && 줄.startsWith('>'));
  assert.ok(뼈대, 'fanout.md §4 뼈대 첫 줄을 못 찾았다');
  assert.deepEqual(fanoutVerdict([], 뼈대.replace('<묶음 이름>', '장바구니')), { 셈: '장바구니' });
  assert.deepEqual(fanoutVerdict([], '"결제" 묶음을 만든다'), { 셈: '결제' });
});

test('프로시저 팬아웃은 단계마다 따로 센다 — 화면 단계 넷을 띄운 뒤에도 프로시저 단계 넷을 띄운다 (2026-11-25 TP-F5-31)', () => {
  const 화면 = ['가방', '상점', '강화', '우편'].map((n) => `화면 단계 — ${n}`);
  const 프로시저 = ['가', '나', '다', '라'].map((n) => `프로시저 단계 — ${n}`);
  assert.deepEqual(fanoutVerdict(화면, 작성프롬프트('프로시저 단계 — 가')), { 셈: '프로시저 단계 — 가' });
  assert.ok(fanoutVerdict(화면, 작성프롬프트('화면 단계 — 길드')).거절);
  assert.ok(fanoutVerdict([...화면, ...프로시저], 작성프롬프트('프로시저 단계 — 마')).거절);
  assert.deepEqual(fanoutVerdict([...화면, ...프로시저], 작성프롬프트('프로시저 단계 — 라')), { 셈: '프로시저 단계 — 라' });
  assert.ok(fanoutVerdict([...화면, '화면 단계 — 우편'], 작성프롬프트('화면 단계 — 우편')).거절);
});

test('훅이 세는 단계 머리가 fanout-procedure.md 두 뼈대 첫 줄과 맞는다', async () => {
  const { readFileSync } = await import('node:fs');
  const 줄들 = readFileSync(new URL('../skills/tpx-author/references/fanout-procedure.md', import.meta.url), 'utf8').split('\n');
  for (const [단계, 다른] of [['화면 단계', '프로시저 단계'], ['프로시저 단계', '화면 단계']]) {
    const 뼈대 = 줄들.find((줄) => 줄.trim().startsWith('>') && 줄.includes(`「${단계} — <묶음 이름>」 묶음을 만든다`));
    assert.ok(뼈대, `fanout-procedure.md 에 「${단계} — 」 뼈대 첫 줄이 없다`);
    assert.deepEqual(fanoutVerdict([1, 2, 3, 4].map((n) => `${다른} — ${n}`), 뼈대.replace('<묶음 이름>', '가방')), { 셈: `${단계} — 가방` });
  }
});

test('거절 글은 남은 묶음을 자식이 직접 쓰라고 알린다', () => {
  assert.match(fanoutVerdict(['a', 'b', 'c', 'd'], 작성프롬프트('e')).거절, /직접 쓴다/);
});

const 걸세션 = (cmd) => scanVerdict(cmd).세션들;

test('훑기 보조 — 브라우저를 움직이는 명령은 그 세션에 저장 막기를 건다 · 보기만 하는 명령은 안 건다 (PRD-F9-27)', () => {
  assert.deepEqual(걸세션('npx playwright cli -s=rev-1-0 click e15'), ['rev-1-0']);
  assert.deepEqual(걸세션('npx playwright cli -s rev-1-0 fill e3 10'), ['rev-1-0']);
  assert.deepEqual(걸세션('npx playwright cli -s="rev-1-0" click e15'), ['rev-1-0']);
  assert.deepEqual(걸세션('playwright-cli goto https://x.test/cart'), ['']);
  assert.deepEqual(걸세션('npx playwright cli -s=a eval "() => [...document.links].map(a => a.href) || []"'), ['a']);
  for (const cmd of [
    'npx playwright cli -s=a snapshot',
    'npx playwright cli -s=a open && npx playwright cli -s=a state-load /tmp/rev-state.json',
    'npx playwright cli --config cfg.json -s=a snapshot',
    'npx playwright cli -s=a close',
    'date +%H:%M',
  ]) {
    assert.deepEqual(걸세션(cmd), [], `걸 일이 없다: ${cmd}`);
  }
});

test('훑기 보조 — 셸로 감싸거나 이름을 바꿔 불러도 알아본다 · 못 알아보면 막기 없이 움직인다', () => {
  for (const cmd of [
    'bash -c "npx playwright cli -s=a click e1"',
    "sh -c 'npx playwright cli -s=a click e1'",
    'echo $(npx playwright cli -s=a click e1)',
    '(npx playwright cli -s=a click e1)',
    'npx playwright cli -s=b snapshot & npx playwright cli -s=a click e1',
    'npx playwright@1.56.0 cli -s=a click e1',
    'npx -p playwright playwright cli -s=a click e1',
    './node_modules/.bin/playwright cli -s=a click e1',
  ]) {
    assert.deepEqual(걸세션(cmd), ['a'], `알아봤어야 한다: ${cmd}`);
  }
});

test('훑기 보조 — 막기를 풀 수 있는 명령 · 주소를 단 open · 같은 명령에서 연 세션 움직이기 · 세션 둘은 거절한다', () => {
  for (const cmd of [
    'npx playwright cli -s=a run-code "async page => page.unrouteAll()"',
    'npx playwright cli --config c.json -s=a run-code "async page => 1"',
    'npx playwright cli -s=a unroute',
    'npx playwright cli -s=a route "**/*" --status=200',
    'npx playwright cli -s=a network-state-set online',
  ]) {
    assert.match(scanVerdict(cmd).거절 ?? '', /못 쓴다/, `거절했어야 한다: ${cmd}`);
  }
  assert.match(scanVerdict('npx playwright cli -s=a open https://x.test/cart').거절 ?? '', /주소 없이/);
  assert.match(scanVerdict('npx playwright cli -s=a open && npx playwright cli -s=a goto https://x.test/cart').거절 ?? '', /다음 명령/);
  assert.match(scanVerdict('npx playwright cli -s=a goto /x && npx playwright cli -s=b click e1').거절 ?? '', /세션 하나/);
  assert.deepEqual(scanVerdict('npx playwright cli -s=a open && npx playwright cli -s=b click e1'), { 세션들: ['b'], 지울: ['a'] });
  assert.deepEqual(scanVerdict('npx playwright cli kill-all'), { 세션들: [], 지울: ['*'] });
});

test('훑기 보조 — open 뒤 출력 돌리기는 주소가 아니다 · 돌리기와 섞인 주소는 그대로 거절한다 (PRD-F14-01)', () => {
  for (const cmd of [
    'npx playwright cli -s=a open 2>&1 | tail -3',
    'npx playwright cli -s=a open --browser=chromium >/dev/null',
    'npx playwright cli -s=a open --browser=chromium > /dev/null 2>&1',
    'npx playwright cli -s=a open 2>/dev/null && npx playwright cli -s=a state-load /tmp/rev-state.json',
    'npx playwright cli -s=a open --browser chromium &>/dev/null',
  ]) {
    assert.deepEqual(scanVerdict(cmd), { 세션들: [], 지울: ['a'] }, `막지 말아야 한다: ${cmd}`);
  }
  for (const cmd of [
    'npx playwright cli -s=a open https://x.test/cart 2>&1',
    'npx playwright cli -s=a open 2>/dev/null https://x.test/cart',
    'npx playwright cli -s=a open >/dev/null https://x.test/cart',
    'npx playwright cli -s=a open 2>&1 https://x.test/cart',
    'npx playwright cli -s=a open >&2 https://x.test/cart',
    "npx playwright cli -s=a open '>' https://x.test/cart",
  ]) {
    assert.match(scanVerdict(cmd).거절 ?? '', /주소 없이/, `거절했어야 한다: ${cmd}`);
  }
});

test('막기 코드 — GET 만 지나가고 저장 · 변경 요청과 로그아웃 · 탈퇴 주소는 끊는다 · 가로채기가 걸린 뒤에만 표시를 단다 · run-code 처럼 URL 전역이 없는 vm 에서 돈다', async () => {
  assert.equal(vm.runInNewContext('typeof URL'), 'undefined');
  const 막기 = vm.runInNewContext(`(${막기코드})`);
  let 손 = null;
  const 맥락 = { route: async (_무늬, h) => { 손 = h; } };
  await 막기({ context: () => 맥락 });
  assert.equal(맥락.__scanReadOnly, true);
  const 보냄 = (method, url) => {
    let 결과 = null;
    손({ request: () => ({ method: () => method, url: () => url }), fallback: () => { 결과 = '통과'; }, abort: () => { 결과 = '끊음'; } });
    return 결과;
  };
  assert.equal(보냄('GET', 'https://x.test/cart'), '통과');
  assert.equal(보냄('OPTIONS', 'https://x.test/api/cart'), '통과');
  assert.equal(보냄('POST', 'https://x.test/api/cart'), '끊음');
  assert.equal(보냄('PATCH', 'https://x.test/api/cart/3'), '끊음');
  assert.equal(보냄('DELETE', 'https://x.test/api/posts/1'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/bbs/logout.php'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/member/out.php'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/my/withdraw'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/cart/add?id=3'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/bbs/delete.php?wr_id=1'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/bbs/board.php?bo_table=free&w=d&wr_id=1'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/index.php?act=procMemberLogout'), '끊음');
  assert.equal(보냄('GET', 'https://x.test/address'), '통과');
  assert.equal(보냄('GET', 'https://x.test/index.php?act=dispMemberLoginForm'), '통과');
  assert.equal(보냄('GET', 'https://x.test/bbs/board.php?bo_table=free&wr_id=1'), '통과');
  assert.equal(보냄('GET', 'https://x.test/api/likes'), '통과');
  assert.equal(보냄('GET', 'http://localhost:3002'), '통과');
  assert.equal(보냄('GET', 'http://localhost:3002/shop'), '통과');
  assert.equal(보냄('GET', 'http://u:p@x.test:8080/logout'), '끊음');
  assert.equal(보냄('GET', 'blob:http://x.test/6f1c'), '통과');
  assert.equal(보냄('GET', 'ftp://x.test/logout'), '끊음');

  const 실패맥락 = { route: async () => { throw new Error('이동 중'); } };
  await assert.rejects(막기({ context: () => 실패맥락 }));
  assert.equal(실패맥락.__scanReadOnly, undefined, '못 걸었으면 표시가 없어 다음 명령이 다시 건다');
});

test('bash 모드 — 훑기 보조만 막기를 걸고, 못 걸면 exit 2 로 멈추고, 건 세션은 다시 묻지 않다가 open 이 표시를 지운다', async () => {
  const { spawnSync } = await import('node:child_process');
  const { mkdtempSync, writeFileSync, existsSync, chmodSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const 가드 = new URL('./guard.mjs', import.meta.url).pathname;
  const 자리 = mkdtempSync(`${tmpdir()}/scan-guard-`);
  writeFileSync(`${자리}/npx`, '#!/bin/sh\necho "$@" >> "$NPX_LOG"\nexit "$NPX_CODE"\n');
  chmodSync(`${자리}/npx`, 0o755);
  const 기록 = `${자리}/npx.log`;
  const 부른다 = (agent_type, 코드, command = 'npx playwright cli -s=rev-1-0 click e15') => spawnSync('node', [가드, 'bash'], {
    input: JSON.stringify({ cwd: 자리, ...(agent_type ? { agent_type } : {}), tool_input: { command } }),
    env: { PATH: `${자리}:${process.env.PATH}`, TMPDIR: 자리, NPX_LOG: 기록, NPX_CODE: String(코드) },
  });
  const 물은수 = () => (existsSync(기록) ? readFileSync(기록, 'utf8').split('\n').filter(Boolean).length : 0);
  assert.equal(부른다(undefined, 0).status, 0);
  assert.equal(부른다('author-write', 0).status, 0);
  assert.equal(물은수(), 0, '훑기 보조가 아니면 브라우저를 건드리지 않는다');

  const 못걸음 = 부른다('author-scan', 1);
  assert.equal(못걸음.status, 2);
  assert.match(String(못걸음.stderr), /막기를 못 걸어/);

  assert.equal(부른다('author-scan', 0).status, 0);
  assert.match(readFileSync(기록, 'utf8').split('\n')[1] ?? '', /^playwright cli -s=rev-1-0 run-code async page => .*blockedbyclient/);
  assert.equal(부른다('author-scan', 1).status, 0, '이미 건 세션은 다시 묻지 않는다');
  assert.equal(물은수(), 2);

  assert.equal(부른다('author-scan', 0, 'npx playwright cli -s=rev-1-0 open').status, 0);
  assert.equal(부른다('author-scan', 1).status, 2, '새로 연 세션은 다시 건다');
  rmSync(자리, { recursive: true, force: true });
});

test('막기 표시는 playwright 세션 공간 단위다 — 같은 설치(또는 .playwright 윗폴더)를 쓰는 다른 폴더가 같은 세션을 다시 열면 앞 폴더도 다시 건다 (리뷰 L3)', async () => {
  const { spawnSync } = await import('node:child_process');
  const { mkdtempSync, mkdirSync, writeFileSync, existsSync, chmodSync, rmSync, symlinkSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const 가드 = new URL('./guard.mjs', import.meta.url).pathname;
  for (const 형태 of ['설치 연결', '.playwright']) {
    const 자리 = mkdtempSync(`${tmpdir()}/scan-guard-`);
    writeFileSync(`${자리}/npx`, '#!/bin/sh\necho "$@" >> "$NPX_LOG"\nexit "$NPX_CODE"\n');
    chmodSync(`${자리}/npx`, 0o755);
    for (const 폴더 of ['a', 'b']) mkdirSync(`${자리}/${폴더}`);
    if (형태 === '.playwright') mkdirSync(`${자리}/.playwright`);
    else {
      for (const 이름 of ['playwright', 'playwright-core']) {
        mkdirSync(`${자리}/install/node_modules/${이름}`, { recursive: true });
        writeFileSync(`${자리}/install/node_modules/${이름}/package.json`, JSON.stringify({ name: 이름 }));
      }
      for (const 폴더 of ['a', 'b']) symlinkSync(`${자리}/install/node_modules`, `${자리}/${폴더}/node_modules`);
    }
    const 기록 = `${자리}/npx.log`;
    const 부른다 = (폴더, 코드, command = 'npx playwright cli -s=rev-1-0 click e15') => spawnSync('node', [가드, 'bash'], {
      input: JSON.stringify({ cwd: `${자리}/${폴더}`, agent_type: 'author-scan', tool_input: { command } }),
      env: { PATH: `${자리}:${process.env.PATH}`, TMPDIR: 자리, NPX_LOG: 기록, NPX_CODE: String(코드) },
    });
    assert.equal(부른다('a', 0).status, 0);
    assert.equal(부른다('b', 1).status, 0, `${형태} — 같은 공간의 같은 세션은 이미 걸려 있다`);
    assert.equal(부른다('b', 0, 'npx playwright cli -s=rev-1-0 open').status, 0);
    assert.equal(부른다('a', 1).status, 2, `${형태} — b 가 새로 연 브라우저를 a 가 막기 없이 움직였다`);
    assert.ok(existsSync(기록));
    rmSync(자리, { recursive: true, force: true });
  }
});

test('훑기 보조 저장 막기는 작업 트리에서 playwright 를 부른다 — 세션이 cd 한 자료 폴더에서 부르면 다른 판을 받아 와 열린 세션을 못 찾는다 (PRD-F14-11)', () => {
  assert.equal(막기폴더({ CLAUDE_PROJECT_DIR: '/work/author-1/tree' }, '/work/author-1/assets'), '/work/author-1/tree');
  assert.equal(막기폴더({}, '/work/author-1/tree'), '/work/author-1/tree');
});
