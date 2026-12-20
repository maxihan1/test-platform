// Issue Bunker 이슈 본문 끝의 닫기 안내 (도메인/BTS "본문 끝의 닫기 안내" · 결정 34)

import { describe, expect, it } from 'vitest';

import { 닫기안내 } from './closeGuide.js';

describe('닫기 안내', () => {
  it('화면이 맞음 · 테스트 문제를 둘 다 짝지었으면 두 이름을 이어 댓글을 읽는 줄을 단다', () => {
    expect(닫기안내({ SCREEN_RIGHT: '화면이 맞음', TEST_PROBLEM: '테스트 문제' }, {})).toEqual([
      '',
      '### 닫을 때',
      '- 화면이 맞음: 기획서와 테스트를 지금 화면에 맞춰 수정합니다. 대기열에 넣고 정각에 묶어 작성합니다',
      '- 테스트 문제: 기획서는 그대로 두고 테스트만 수정합니다. 대기열에 넣고 정각에 묶어 작성합니다',
      '- 화면이 맞음 · 테스트 문제는 닫기 전에 남긴 댓글을 수정 방향으로 읽습니다',
    ]);
  });

  it('짝지은 해결 상태도 개발 요청 단계도 없으면 절이 없다', () => {
    expect(닫기안내({}, {})).toEqual([]);
    expect(닫기안내({ SCREEN_RIGHT: ' ', ENV: '' }, { QA_REVIEW: 'qa_review', DEV_REQUEST: '' })).toEqual([]);
  });
});
