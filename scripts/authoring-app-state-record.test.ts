// 앱 준비 도우미 불러 보기의 기록 손 — 반환값은 형태만 남기고 링크 자료 폴더에는 안 남긴다
import { mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { 값모양, 앱기록남기기 } from './authoring-app-state.js';

describe('값모양', () => {
  it('글은 길이만 남겨 토큰이 파일에 안 남고, 숫자 · 참거짓 · 구조는 남긴다', () => {
    expect(값모양({ accessToken: 'eyJhbGciOi', id: 7, ok: true, items: [1, 2, 3, 4, 5] })).toEqual({ accessToken: '<글 10자>', id: 7, ok: true, items: [1, 2, 3, '<외 2개>'] });
    expect(JSON.stringify(값모양({ id: 10n }))).toBe('{"id":"<bigint>"}');
  });
});

describe('앱기록남기기', () => {
  it('자료 폴더가 없거나 링크면 남기지 않는다', () => {
    const 밖 = mkdtempSync(join(tmpdir(), 'app-state-out-'));
    const 자리 = mkdtempSync(join(tmpdir(), 'app-state-link-'));
    try {
      const 링크 = join(자리, '자료');
      symlinkSync(밖, 링크);
      expect(앱기록남기기(undefined, { 함수: 'f', 인자: [], 걸린ms: 1 }, [])).toBeNull();
      expect(앱기록남기기(링크, { 함수: 'f', 인자: [], 걸린ms: 1 }, [])).toBeNull();
      expect(readdirSync(밖)).toEqual([]);
    } finally {
      rmSync(밖, { recursive: true, force: true });
      rmSync(자리, { recursive: true, force: true });
    }
  });
});
