// authoring-words.ts — 작성 AI 가 쓴 글의 단어 검사와 결과 요약 다시 받기
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { 걸린말, 요약단어되받기, 작성글검사 } from './authoring-words.js';

describe('걸린말', () => {
  it('§1 은 플랫폼 말을, §3 은 앱 동작 문장의 말을 짚는다 — 인용 · 코드 · 경로 안은 넘긴다', () => {
    expect(걸린말('케이스를 다시 돌려 봤다', '화면')).toEqual(['"돌려" → 실행']);
    expect(걸린말('"돌려 보기" 버튼 · `돌려` · [돌려] 탭', '화면')).toEqual([]);
    expect(걸린말('적 머리 위에 숫자가 뜬다', '케이스')).toEqual([]);
    expect(걸린말('두 값을 견줬다', '케이스')).toEqual(['"견줬" → 비교']);
  });
});

describe('작성글검사', () => {
  it('기획서 결과 파일 · 차이 목록 · 보류 사유를 본다 — 자료 폴더는 기준 목록 파일이 있는 곳이다', () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'authoring-words-'));
    try {
      mkdirSync(join(자료, 'out'));
      writeFileSync(join(자료, 'out', 'prd.json'), JSON.stringify({
        items: [
          { reqId: 'X-REQ-001', text: '아이템을 고르면 적 머리 위에 숫자가 뜬다', status: 'CONFIRMED' },
          { reqId: 'X-REQ-002', text: '레벨 1 과 레벨 2 를 견준다', status: 'NEEDS_CHECK', observed: { text: '피해 6', proposal: '피해는 6 이다' } },
        ],
        notRequirements: [{ ref: 'SCR-001', reason: '화면 ID 라서 지웠다' }],
      }));
      writeFileSync(join(자료, 'out', 'diffs.json'), JSON.stringify([{ no: 'D1', doc: '저장', screen: '두 값을 견준다' }]));
      const 줄 = 작성글검사(join(자료, 'tests-base.z'), [{ tcId: 'X-FN-001', held: '보류 — 결제 대기 주문을 고를 수 없다' }, { tcId: 'X-FN-002' }]);
      expect(줄).toEqual([
        'prd.json X-REQ-002 text "레벨 1 과 레벨 2 를 견준다" — "견준" → 비교',
        'prd.json notRequirements SCR-001 "화면 ID 라서 지웠다" — "지웠" → 삭제',
        'diffs.json D1 screen "두 값을 견준다" — "견준" → 비교',
        'X-FN-001 held "보류 — 결제 대기 주문을 고를 수 없다" — "고를" → 선택',
        'prd.json 을 수정했으면 `npm run prd:ledger -- <자료 폴더>` 로 요구 목록 사본을 다시 만든다',
      ]);
    } finally {
      rmSync(자료, { recursive: true, force: true });
    }
  });

  it('기준 목록이 없으면 파일 쪽은 건너뛰고 보류 사유만 본다', () => {
    expect(작성글검사(undefined, [{ tcId: 'X-FN-001', held: '보류 — 결제 대기 주문 없음' }])).toEqual([]);
  });
});

describe('요약단어되받기', () => {
  const 흐름 = (글: string) => [JSON.stringify({ type: 'system', subtype: 'init', session_id: 's-1' }), JSON.stringify({ type: 'result', result: 글, session_id: 's-1' })].join('\n');

  it('결과 요약이 걸리면 같은 세션에 걸린 말을 짚어 다시 받고, 안 걸리면 부르지 않는다', async () => {
    const 받은: string[] = [];
    const 부르기 = async (고치기: (인자: readonly string[]) => string[], 글: string) => {
      받은.push(글, 고치기(['--disallowedTools', 'X']).join(' '));
      return 흐름('결과 요약: 케이스 3건을 실행했다');
    };
    expect(await 요약단어되받기('결과 요약: 케이스 3건을 돌려 봤다', 's-1', 부르기)).toBe('결과 요약: 케이스 3건을 실행했다');
    expect(받은[0]).toContain('"돌려" → 실행');
    expect(받은[1]).toContain('--resume s-1');
    expect(await 요약단어되받기('결과 요약: 케이스 3건을 실행했다', 's-1', 부르기)).toBe('');
    expect(await 요약단어되받기('케이스를 돌려 봤다', undefined, 부르기)).toBe('');
    expect(받은).toHaveLength(2);
  });

  it('정해진 줄 이름("3번 돌려 보기:" 등)은 단어 검사 밖이고, 다시 받은 요약이 줄 이름 · 기계줄을 바꾸면 버린다', async () => {
    const 받은: string[] = [];
    const 부르기 = (답: string) => async (_고치기: (인자: readonly string[]) => string[], 글: string) => {
      받은.push(글);
      return 흐름(답);
    };
    const 요약 = '원장: 12건\n3번 돌려 보기: 12건 · EXIT=0\n테스트 고침 끝: X-FN-001 FIXED';
    expect(await 요약단어되받기(요약, 's-1', 부르기('x'))).toBe('');
    expect(받은).toHaveLength(0);
    const 걸린요약 = `${요약}\n남은 일: 실패 2건을 다시 돌려 봐야 한다`;
    expect(await 요약단어되받기(걸린요약, 's-1', 부르기('원장: 12건\n3번 실행: 12건 · EXIT=0\n테스트 고침 끝: X-FN-001 FIXED\n남은 일: 실패 2건을 다시 실행해야 한다'))).toBe('');
    const 맞는답 = `${요약}\n남은 일: 실패 2건을 다시 실행해야 한다`;
    expect(await 요약단어되받기(걸린요약, 's-1', 부르기(맞는답))).toBe(맞는답);
  });
});
