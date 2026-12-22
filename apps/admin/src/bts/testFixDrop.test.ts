// 묶음 결과의 케이스마다 끝 — PR 에서 뺀 파일 케이스의 이유에 자식이 남긴 해 본 것을 붙인다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)

import { describe, expect, it } from 'vitest';

import { 케이스끝들 } from './testFixDrop.js';

describe('케이스끝들', () => {
  const 결과 = (cases: unknown[]) => ({
    testFix: { files: [{ path: 'tests/xqi/a.spec.ts', tcIds: ['XQI-1', 'XQI-2', 'XQI-3', 'XQI-4'], outcome: 'DROPPED', why: 'BUDGET' }], cases },
  });

  it('뺀 파일 케이스의 이유 뒤에 해 본 것을 붙인다. 해 본 것이 없거나 이유 글과 같으면 이유 글만 남기고, 300자에서 자른다', () => {
    const 끝 = 케이스끝들(
      결과([
        { tcId: 'XQI-1', outcome: 'NOT_FOUND', note: '확인 대기 시간을 10초로 늘려 봤어요' },
        { tcId: 'XQI-2', outcome: 'NOT_FOUND', note: '시간 안에 수정하지 못했어요' },
        { tcId: 'XQI-3', outcome: 'NOT_FOUND', note: '가'.repeat(300) },
      ]),
    );
    expect(끝?.get('XQI-1')).toEqual({ 끝: 'FAILED', 이유: '시간 안에 수정하지 못했어요 — 확인 대기 시간을 10초로 늘려 봤어요' });
    expect(끝?.get('XQI-2')).toEqual({ 끝: 'FAILED', 이유: '시간 안에 수정하지 못했어요' });
    expect(끝?.get('XQI-3')).toMatchObject({ 끝: 'FAILED', 이유: expect.stringMatching(/^시간 안에 수정하지 못했어요 — 가+$/) });
    expect((끝?.get('XQI-3') as { 이유: string }).이유).toHaveLength(300);
    expect(끝?.get('XQI-4')).toEqual({ 끝: 'FAILED', 이유: '시간 안에 수정하지 못했어요' });
  });
});
