// 테스트 수정 바퀴가 같이 쓰는 글을 검사한다. 작성이 PR 없이 종료된 줄의 이유 글 (도메인/BTS "자동 수정 표시")

import { describe, expect, it } from 'vitest';

import { 작성끝글 } from './gameFixShared.js';

describe('작성끝글', () => {
  it('업로드 거절은 중단과 나눠 적는다 (2026-12-19 AHI-F2-08)', () => {
    expect(작성끝글('FAILED', null)).toBe('테스트 수정 작성이 실패했어요');
    expect(작성끝글('STOPPED', 'REJECTED')).toBe('테스트 수정 작성의 업로드가 거절됐어요');
    expect(작성끝글('STOPPED', 'USER')).toBe('테스트 수정 작성이 중단됐어요');
    expect(작성끝글('STOPPED', null)).toBe('테스트 수정 작성이 중단됐어요');
  });
});
