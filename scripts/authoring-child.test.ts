// 자식 집 만들기 검사 — 자식 home 의 Claude 설정 파일 내용 (도메인/작성 §3.6)
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { 사본 } from './authoring-copy.js';
import { 새집 } from './authoring-child.js';

let 자리 = '';
afterEach(() => rmSync(자리, { recursive: true, force: true }));

describe('자식 집', () => {
  it('설정 파일에 셸 허용과 자동 압축 기준 1M 을 같이 적는다 — 매 실행 새로 쓰니 서버에서 손으로 넣은 값은 남지 않는다', () => {
    자리 = mkdtempSync(join(tmpdir(), 'child-home-'));
    const 집 = join(자리, 'home');
    새집({ 집, 임시: join(자리, 'tmp') } as 사본);
    expect(JSON.parse(readFileSync(join(집, '.claude', 'settings.json'), 'utf8'))).toEqual({ permissions: { allow: ['Bash(*)'] }, autoCompactWindow: 1_000_000 });
  });
});
