import { describe, expect, it } from 'vitest';

import { 단계판만들기, 단계화면찾기, 모니터진척인가, 이어받음찾기 } from './authoringSteps.js';

const 분 = 60;

describe('세부 단계 화면 이름', () => {
  it('표에 있는 표지는 화면 이름 · 설명 · 지금 하는 일로 옮긴다', () => {
    expect(단계화면찾기('요구별 케이스 목록 쓰기', 'ko')).toEqual({
      이름: '케이스 목록 작성',
      설명: '요구사항마다 작성할 케이스를 정합니다',
      지금: '요구사항마다 작성할 케이스를 정하는 중입니다',
    });
    expect(단계화면찾기('(첫 표지 전)', 'ko').이름).toBe('준비');
  });

  it('표에 없는 이름은 그대로 두고 설명이 없다', () => {
    expect(단계화면찾기('새로 생긴 단계', 'ko')).toEqual({ 이름: '새로 생긴 단계', 설명: null, 지금: '새로 생긴 단계 단계를 진행하는 중입니다' });
  });

  it('보조 AI 인원은 이름 뒤에 달린다', () => {
    const 화면 = 단계화면찾기('보조 AI 에게 나눠 맡기기 — 3명', 'ko');
    expect(화면.이름).toBe('보조 AI 분담 작성 (3명)');
    expect(화면.설명).toBe('보조 AI 가 케이스를 나눠 작성합니다');
    expect(단계화면찾기('화면 살펴보기 나눠 맡기기 — 2명', 'ko').이름).toBe('화면 분담 탐색 (2명)');
  });

  it('디바이스 실행 확인은 실패한 수가 있으면 숫자를 넣는다', () => {
    expect(단계화면찾기('폰에서 돌려 보기', 'ko', 11).지금).toBe('디바이스에서 케이스를 실행하고, 실패한 11건을 수정하는 중입니다');
    expect(단계화면찾기('폰에서 돌려 보기', 'ko', 0).지금).toBe('디바이스에서 케이스를 실행하고, Fail 케이스를 수정하는 중입니다');
  });
});

describe('남은 단계 · N / M 단계', () => {
  const 디바이스앞 = [
    { name: '게임 배우기', sec: 12 * 분 },
    { name: '자료 읽기', sec: 2 * 분 },
    { name: '창 훑기', sec: 7 * 분 },
    { name: '탐색 플레이', sec: 10 * 분 },
    { name: '요구별 케이스 목록 쓰기', sec: 16 * 분 },
    { name: '빠진 요구 미리 검사', sec: 12 },
    { name: '케이스 쓰기', sec: 8 * 분 },
    { name: '빠른 검사', sec: 4 * 분 },
  ];

  it('디바이스 작성이 돌려 보기에 있으면 그 뒤 단계가 남은 것이다', () => {
    const 판 = 단계판만들기([...디바이스앞, { name: '폰에서 돌려 보기', sec: 26 * 분 }]);
    expect(판?.남은).toEqual(['케이스 리뷰', '일부러 고장 내 보기', '케이스 목록에 결과 채우기', '결과 요약']);
    expect(판?.끝낸).toHaveLength(8);
    expect(판?.지금.name).toBe('폰에서 돌려 보기');
    expect(판?.차례).toBe(9);
    expect(판?.전체).toBe(13);
  });

  it('웹 · API 는 마지막 전체 돌려 보기가 순서에 든다', () => {
    const 판 = 단계판만들기([{ name: '자료 읽기', sec: 60 }, { name: '요구별 케이스 목록 쓰기', sec: 60 }, { name: '케이스 쓰기', sec: 60 }]);
    expect(판?.남은).toEqual(['빠른 검사', '케이스 리뷰', '일부러 고장 내 보기', '마지막 전체 돌려 보기', '케이스 목록에 결과 채우기', '결과 요약']);
    expect(판?.차례).toBe(3);
    expect(판?.전체).toBe(9);
  });

  it('지금 단계가 순서표에 없으면(배우기 · 탐색) 순서표 전부가 남은 것이다', () => {
    const 판 = 단계판만들기([{ name: '게임 배우기', sec: 30 }]);
    expect(판?.남은).toHaveLength(9);
    expect(판?.남은[0]).toBe('요구별 케이스 목록 쓰기');
    expect(판?.남은.at(-1)).toBe('결과 요약');
    expect(판?.전체).toBe(10);
  });

  it('같은 이름이 되풀이되면 다 보이고 이미 지난 이름은 남은 것에 다시 안 넣는다', () => {
    const 판 = 단계판만들기([...디바이스앞, { name: '폰에서 돌려 보기', sec: 600 }, { name: '케이스 리뷰', sec: 300 }, { name: '폰에서 돌려 보기', sec: 120 }]);
    expect(판?.끝낸.map((s) => s.name).filter((n) => n === '폰에서 돌려 보기')).toHaveLength(1);
    expect(판?.남은).toEqual(['일부러 고장 내 보기', '케이스 목록에 결과 채우기', '결과 요약']);
    expect(판?.차례).toBe(11);
    expect(판?.전체).toBe(14);
  });

  it('단계가 하나도 없으면 판이 없다', () => {
    expect(단계판만들기([])).toBeNull();
  });
});

describe('세션 이어받음 안내', () => {
  const steps = [
    { name: '케이스 쓰기', sec: 59 * 분 },
    { name: '폰에서 돌려 보기', sec: 26 * 분 },
  ];

  it('지금 단계가 앞 세션에서 시작했으면 몇 초 실행했는지 알려 준다', () => {
    expect(이어받음찾기(steps, [84 * 분, 28 * 분])).toEqual({ 시작세션: 1, 초: 25 * 분, 지금세션: 2 });
  });

  it('지금 세션 안에서 시작한 단계거나 세션이 하나면 안내가 없다', () => {
    expect(이어받음찾기(steps, [50 * 분, 62 * 분])).toBeNull();
    expect(이어받음찾기(steps, [85 * 분])).toBeNull();
  });
});

describe('새 칸이 왔는가', () => {
  it('새 칸이 하나라도 있어야 모니터링 영역을 쓴다', () => {
    expect(모니터진척인가(null)).toBe(false);
    expect(모니터진척인가({ childRunning: true, elapsedSec: 1, limitSec: 2, caseFiles: 0, tokens: 0 })).toBe(false);
    expect(모니터진척인가({ childRunning: true, elapsedSec: 1, limitSec: 2, caseFiles: 0, tokens: 0, contextPct: 0 })).toBe(true);
  });
});
