// 탐색 이슈 본문의 상한 · 코드 블록 · 빈 필드 (도메인/탐색적테스트 §3.18 "판정과 이슈 등록"). 전문은 verdict-db.test.ts 가 본다

import { describe, expect, it } from 'vitest';

import { 본문상한 } from '../bts/failBody.js';
import { 탐색이슈본문, 탐색이슈제목, type 이슈재료 } from './issueBody.js';

const 재료: 이슈재료 = {
  requestId: 17021, title: '고기가 줄지 않는다', steps: ['맵에 들어간다', '던진다'], expected: '하나 준다', actual: '줄지 않는다', basis: 'ERROR', basisText: '진행이 막혔다',
  tries: 3, hits: 2, buildNo: null, device: null, errors: null, seen: [], link: 'https://qa.test/#/explore/runs/17021?service=CGP&finding=5',
};

describe('탐색 이슈 본문', () => {
  it('빌드 · 디바이스 · 재현 확인 · 링크가 없으면 그 자리만 빠진다', () => {
    expect(탐색이슈본문({ ...재료, link: null })).toBe(
      [
        'Test Commander 탐색적 테스트 #17021 에서 찾은 결함입니다', '**재현 횟수**: 탐색 중 3회 중 2회', '', '### 재현 절차', '1. 맵에 들어간다', '2. 던진다', '',
        '### 기대 결과', '하나 준다', '', '### 실제 결과', '줄지 않는다', '', '### 근거', '게임 오류나 진행 막힘: 진행이 막혔다', '', '### 게임 오류', '없음',
      ].join('\n'),
    );
  });

  it('절차 한 줄에 줄바꿈이 있어도 번호가 이어지고, 오류 글의 ``` 가 코드 블록을 닫지 않는다', () => {
    const 글 = 탐색이슈본문({ ...재료, steps: ['가\n\n1. 나', '다'], errors: 'a\n```\nb ```` c' });
    expect(글).toContain('1. 가 1. 나\n2. 다\n');
    expect(글).toContain('`````\na\n```\nb ```` c\n`````\n');
  });

  it('상한을 넘으면 게임 오류부터 줄이고 절차를 뒤에서 뺀다. 링크는 남는다', () => {
    const 긴 = '가'.repeat(500);
    const 오류만 = 탐색이슈본문({ ...재료, steps: Array.from({ length: 15 }, () => 긴), errors: '나'.repeat(4000) });
    expect(오류만).toContain(`${'나'.repeat(500)}…`);
    expect(오류만).toContain('\n15. ');
    expect(오류만).not.toContain('이하 ');

    const 꽉 = 탐색이슈본문({ ...재료, steps: Array.from({ length: 30 }, () => '😀'.repeat(500)), expected: 긴, actual: 긴, basisText: 긴, errors: '😀'.repeat(4000) });
    expect(Buffer.byteLength(꽉, 'utf8')).toBeLessThanOrEqual(본문상한);
    const 남은 = (꽉.match(/^\d+\. /gm) ?? []).length;
    expect(남은).toBeGreaterThan(5);
    expect(꽉).toContain(`이하 ${String(30 - 남은)}단계는 Test Commander 결과 화면에서 확인하세요`);
    expect(꽉.endsWith('&finding=5')).toBe(true);
  });

  it('제목은 한 줄이고 255자까지다', () => {
    expect(탐색이슈제목('Cats Go!', '고기가\n줄지 않는다')).toBe('[Cats Go!] 고기가 줄지 않는다');
    expect(탐색이슈제목('Cats Go!', '😀'.repeat(200))).toHaveLength(255);
  });
});
