// 「테스트만 바뀌었나」 판정의 판별식. 참이면 훅과 CI 가 가벼운 길로 가므로 틀리면 코드가 검사 없이 들어간다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { 테스트만인가 } from './cases-only.mjs';


test('기존 폴더의 spec 과 docs/cases 의 md 뿐이면 참', () => {
  assert.equal(테스트만인가(['tests/demo/DEMO-012.spec.ts', 'docs/cases/DEMO.md']), true);
});

test('얼린 AI 설계(docs/cases/<접두사>.design.json)도 케이스와 같이 참', () => {
  assert.equal(테스트만인가(['tests/todo/TODO-001.spec.ts', 'docs/cases/TODO.md', 'docs/cases/TODO.design.json']), true);
  assert.equal(테스트만인가(['docs/cases/깊은/TODO.design.json']), false);
  assert.equal(테스트만인가(['docs/cases/TODO.design.json.bak']), false);
});

test('폴더 바로 아래 나누기 계획(device-plan.json)도 케이스와 같이 참', () => {
  assert.equal(테스트만인가(['tests/mta/MTA-TP-001.spec.ts', 'tests/mta/device-plan.json']), true);
  assert.equal(테스트만인가(['tests/mta/pages/device-plan.json']), false);
  assert.equal(테스트만인가(['tests/device-plan.json']), false);
  assert.equal(테스트만인가(['tests/mta/plan.json']), false);
});

test('코드가 하나라도 섞이면 거짓', () => {
  for (const 섞인것 of ['apps/admin/src/x.ts', 'scripts/a.ts', '.github/workflows/ci.yml', 'package.json']) {
    assert.equal(테스트만인가(['tests/todo/TODO-001.spec.ts', 섞인것]), false, 섞인것);
  }
});

test('tests/ 안이라도 spec 이 아닌 파일은 거짓 — 그걸 쓰는 다른 spec 이 안 돈다', () => {
  assert.equal(테스트만인가(['tests/todo/helpers.ts']), false);
  assert.equal(테스트만인가(['tests/todo/깊은/TODO-001.spec.ts']), false);
  assert.equal(테스트만인가(['docs/cases/깊은/TODO.md']), false);
  assert.equal(테스트만인가(['docs/cases/TODO.txt']), false);
});

test('빈 목록은 거짓 (보수적)', () => {
  assert.equal(테스트만인가([]), false);
});

test('.. 가 든 경로는 거짓', () => {
  assert.equal(테스트만인가(['tests/../apps/x.spec.ts']), false);
  assert.equal(테스트만인가(['tests/todo/../../apps/x.spec.ts']), false);
});

test('base 에 없던 새 서비스 폴더도 참 — 작성 에이전트가 새 서비스의 첫 케이스를 올릴 수 있어야 한다', () => {
  assert.equal(테스트만인가(['tests/새서비스/X-001.spec.ts']), true);
  assert.equal(테스트만인가(['tests/새서비스/X-001.spec.ts', 'docs/cases/새서비스.md']), true);
});

test('spec 이름은 케이스 번호 모양(<접두사>-NNN.spec.ts)만 참 — CI 면제 모양과 같아야 한다', () => {
  // 넓으면 cases 차선으로 들어온 폴더가 ci-covers-tests 면제에서 빠져 다음 full PR 이 남의 폴더 때문에 Fail 한다
  for (const 이름 of ['login', 'pay-001', 'PAY-01', 'PAY-0001', 'PAY_001', 'PAYMENTSERVICE1-001']) {
    assert.equal(테스트만인가([`tests/newsvc/${이름}.spec.ts`]), false, 이름);
  }
  assert.equal(테스트만인가(['tests/newsvc/PAY-001.spec.ts', 'tests/newsvc/PAY2-013.spec.ts']), true);
});

test('번호 네 형태(-NNN · -UI-NNN · -FN-NNN · -GS-NNN) · 프로시저 파일(-TP-NNN)과 pages/components/helpers 의 파일은 참', () => {
  for (const f of [
    'tests/mkt/MKT-UI-001.spec.ts',
    'tests/mkt/MKT-FN-049.spec.ts',
    'tests/mkt/MKT-GS-003.spec.ts',
    'tests/mkt/MKT-FN-PLANT-012.spec.ts',
    'tests/mta/MTA-TP-012.spec.ts',
    'tests/mkt/pages/login.page.ts',
    'tests/mkt/components/site-header.component.ts',
    'tests/mkt/helpers/login.helper.ts',
  ]) {
    assert.equal(테스트만인가([f]), true, f);
  }
});

test('Page Object 자리라도 형태가 다르면 거짓 — 이름을 넓게 받으면 기획서에 숨긴 지시로 아무 파일이나 심는다', () => {
  for (const f of [
    'tests/mkt/pages/x.spec.ts',
    'tests/mkt/pages/a/b.page.ts',
    'tests/mkt/helper.ts',
    'tests/mkt/pages/login.ts',
    'tests/mkt/pages/Login Page.page.ts',
    'tests/mkt/pages/.page.ts',
    'tests/mkt/components/x.page.ts',
    'tests/mkt/helpers/Login.helper.ts',
    'tests/mkt/helpers/a/b.helper.ts',
    'tests/mkt/helpers/x.page.ts',
    'tests/mkt/helpers/x.component.ts',
    'tests/mkt/helpers/x.ts',
    'tests/mkt/MKT-XX-001.spec.ts',
    'tests/mkt/MKT-FN-UI-001.spec.ts',
    'tests/mkt/MKT-UI-FN-001.spec.ts',
    'tests/mkt/MKT-GS-GS-001.spec.ts',
    'tests/mkt/MKT-FN-TP-001.spec.ts',
  ]) {
    assert.equal(테스트만인가([f]), false, f);
  }
});

test('명령줄 — 표준입력 목록과 base 로 판정해 종료 코드를 낸다', () => {
  const 스크립트 = fileURLToPath(new URL('./cases-only.mjs', import.meta.url));
  const 돌린다 = (입력, base) => {
    try {
      execFileSync('node', [스크립트, base], { input: 입력, stdio: ['pipe', 'pipe', 'pipe'] });
      return 0;
    } catch (e) {
      return e.status;
    }
  };
  assert.equal(돌린다('tests/todo/TODO-001.spec.ts\ndocs/cases/TODO.md\n', 'origin/main'), 0);
  assert.equal(돌린다('tests/todo/TODO-001.spec.ts\napps/x.ts\n', 'origin/main'), 1);
  assert.equal(돌린다('tests/todo/TODO-001.spec.ts\n', '없는-ref-xyz'), 1, 'base 를 못 읽으면 무거운 길이어야 한다');
});

test('명령줄 — 심링크·대소문자만 다른 경로로 불려도 판정한다 (본체를 건너뛰고 0 을 내면 코드가 검사 없이 들어간다)', () => {
  const 스크립트 = fileURLToPath(new URL('./cases-only.mjs', import.meta.url));
  const 자리 = mkdtempSync(join(tmpdir(), 'cases-only-link-'));
  try {
    const 링크 = join(자리, 'scripts');
    symlinkSync(dirname(스크립트), 링크);
    const 돌린다 = (경로) => {
      try {
        execFileSync('node', [경로, 'origin/main'], { input: 'apps/x.ts\n', stdio: ['pipe', 'pipe', 'pipe'] });
        return 0;
      } catch (e) {
        return e.status;
      }
    };
    assert.equal(돌린다(join(링크, 'cases-only.mjs')), 1, '심링크 경로');
    assert.equal(돌린다(join(dirname(스크립트), 'CASES-ONLY.mjs')), 1, '대소문자만 다른 경로');
  } finally {
    rmSync(자리, { recursive: true, force: true });
  }
});
