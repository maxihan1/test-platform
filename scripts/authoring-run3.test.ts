// 돌려 보기 명령 검사 — 무엇을 몇 번 돌릴지 · 차례 나누기 · 경로 · 기록 번호 · Fail 요약 (작성 §3.6 「돌려 보기 명령」)
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { 돌린판 } from './authoring-gate3.js';
import { 기본회차, 다음번호, 돌릴기기, 부름기록이름, 먼저한번차례, 빨강줄들, 실행, 줄열쇠, 차례나누기, 케이스경로, 할일고르기, 회수, 회차어림 } from './authoring-run3.js';
import { 파일상태보기 } from './authoring-gate3.js';

const 먼저한번 = (판들: 돌린판[] | undefined, 수정시각: number) => 파일상태보기(판들, 수정시각).먼저한번;

const 수정 = 1_000;
const 판 = (덧: Partial<돌린판> = {}): 돌린판 => ({
  기록: 'gate3-part-shop-1.json',
  시작: 2_000,
  느림: true,
  끝: false,
  상태들: ['expected', 'expected', 'expected'],
  시간들: [],
  오류: null,
  ...덧,
});
const 한기기 = (표: Record<string, 돌린판[]>) => (파일: string) => 표[파일];

describe('할일고르기 — 보조 AI 는 한 판 (2026-10-26 PRD-F15-01)', () => {
  it('고친 뒤 응답 늦추기로 돌린 기록이 없으면 고른다 — 빨강이어도 한 번 돌았으면 끝 · 이어받은 옛 3번 기록도 돈 것으로 친다', () => {
    const 표 = 한기기({
      A: [판({ 상태들: ['expected'] })],
      B: [판({ 상태들: ['unexpected'] })],
      C: [판({ 시작: 500 })],
      D: [판({ 느림: false })],
      F: [판()],
    });
    expect(할일고르기({ A: 수정, B: 수정, C: 수정, D: 수정, E: 수정, F: 수정 }, 표, '보조')).toEqual(['C', 'D', 'E']);
  });
});

describe('할일고르기 — 마지막 전체 돌려 보기는 늘 3번 (2026-10-26 PRD-F15-01)', () => {
  it('보조 기록은 3번 다 초록이어도 안 센다 — 마지막 3번 기록이 없으면 고른다', () => {
    const 표 = 한기기({ A: [판()], B: [판({ 상태들: ['expected'] })] });
    expect(할일고르기({ A: 수정, B: 수정, C: 수정 }, 표, '마지막')).toEqual(['A', 'B', 'C']);
  });

  it('마지막 3번 기록이 이미 있으면 빨강이어도 다시 고르지 않는다 — 늘 빨간 케이스를 끝없이 돌리지 않게', () => {
    const 끝3 = 판({ 끝: true, 시작: 3_000, 상태들: ['unexpected', 'unexpected', 'unexpected'] });
    expect(할일고르기({ A: 수정 }, 한기기({ A: [끝3] }), '마지막')).toEqual([]);
  });

  it('마지막 기록이 1번뿐이면(바꾸기 전 실행을 이어받았다) 3번으로 다시 고르고, 마지막으로 돌린 뒤 고쳤어도 다시 고른다', () => {
    const 끝1 = 판({ 끝: true, 시작: 3_000, 상태들: ['expected'] });
    expect(할일고르기({ A: 수정 }, 한기기({ A: [판(), 끝1] }), '마지막')).toEqual(['A']);
    expect(할일고르기({ A: 수정 }, 한기기({ A: [판({ 끝: true, 시작: 500 })] }), '마지막')).toEqual(['A']);
  });

  it('기기마다 따로 고른다 — PC 는 마지막 3번을 돌았고 휴대폰은 아직이면 휴대폰만', () => {
    expect(할일고르기({ A: 수정 }, 한기기({ A: [판({ 끝: true })] }), '마지막')).toEqual([]);
    expect(할일고르기({ A: 수정 }, 한기기({ A: [판()] }), '마지막')).toEqual(['A']);
  });

  it('보조 한 판과 마지막 1번이 같은 확인 문장으로 빨가면 끝이다 — 기획서와 화면이 달라 늘 빨간 케이스를 2번 더 돌리지 않는다', () => {
    const 값다름 = 'Error: 검증 실패: 금액이 49,999원이다';
    const 보조빨강 = 판({ 상태들: ['unexpected'], 오류: 값다름 });
    const 끝한번 = (덧: Partial<돌린판> = {}) => 판({ 끝: true, 느림: false, 시작: 3_000, 상태들: ['unexpected'], 오류: 값다름, ...덧 });
    expect(할일고르기({ A: 수정 }, 한기기({ A: [보조빨강, 끝한번()] }), '마지막')).toEqual([]);
    // 문장이 다르거나 · 시간 초과로 Fail 하거나 · 앞 기록 없이 1번만 Fail 하면 3번을 돌아야 한다
    expect(할일고르기({ A: 수정 }, 한기기({ A: [보조빨강, 끝한번({ 오류: 'Error: 검증 실패: 안내가 보인다' })] }), '마지막')).toEqual(['A']);
    const 시간초과 = 'Test timeout of 30000ms exceeded.';
    expect(할일고르기({ A: 수정 }, 한기기({ A: [판({ 상태들: ['unexpected'], 오류: 시간초과 }), 끝한번({ 오류: 시간초과 })] }), '마지막')).toEqual(['A']);
    expect(할일고르기({ A: 수정 }, 한기기({ A: [끝한번()] }), '마지막')).toEqual(['A']);
    // 마지막 1번을 응답을 늦춰 돌렸으면 타이밍 탓일 수 있다 — 안 늦춘 1번만 끝으로 본다
    expect(할일고르기({ A: 수정 }, 한기기({ A: [보조빨강, 끝한번({ 느림: true })] }), '마지막')).toEqual(['A']);
    // 두 Fail 사이에 Pass 가 끼었으면 가끔만 Fail 하는 것이다 — 시간 상한에 잘려 1번만 남은 3번 기록이 Fail 해도 끝이 아니다
    const 사이초록 = [보조빨강, 끝한번({ 시작: 3_000, 상태들: ['expected'], 오류: null }), 끝한번({ 시작: 4_000 })];
    expect(할일고르기({ A: 수정 }, 한기기({ A: 사이초록 }), '마지막')).toEqual(['A']);
    // 마지막 1번이 Pass 면(여럿이 같이 돌아 Fail 했다) 3번으로 다시 고른다
    expect(할일고르기({ A: 수정 }, 한기기({ A: [보조빨강, 끝한번({ 상태들: ['expected'], 오류: null })] }), '마지막')).toEqual(['A']);
  });

  it('먼저한번 — 고친 뒤 가장 늦은 응답 늦추기 기록이 보조 것이고 확인 문장으로 빨갈 때만이다', () => {
    const 값다름 = 'Error: 검증 실패: 금액이 49,999원이다';
    expect(먼저한번([판({ 상태들: ['unexpected'], 오류: 값다름 })], 수정)).toBe(true);
    expect(먼저한번([판({ 상태들: ['unexpected'], 오류: '검증 실패: 안내가 보인다' })], 수정)).toBe(true);
    expect(먼저한번([판({ 상태들: ['expected'] })], 수정)).toBe(false);
    expect(먼저한번([판({ 상태들: ['unexpected'], 오류: 'locator.click: Timeout 10000ms exceeded.' })], 수정)).toBe(false);
    expect(먼저한번([판({ 상태들: ['unexpected'], 오류: 값다름, 시작: 500 })], 수정)).toBe(false);
    expect(먼저한번([판({ 상태들: ['unexpected'], 오류: 값다름, 느림: false })], 수정)).toBe(false);
    // 마지막 1번이 Pass 로 돌았으면 다음은 3번이다
    expect(먼저한번([판({ 상태들: ['unexpected'], 오류: 값다름 }), 판({ 끝: true, 느림: false, 시작: 3_000, 상태들: ['expected'] })], 수정)).toBe(false);
    expect(먼저한번(undefined, 수정)).toBe(false);
    // 이어받은 옛 보조 3번 기록에 Pass 가 섞였으면 가끔만 Fail 하는 것이다 — 3번을 돌아야 가른다
    expect(먼저한번([판({ 상태들: ['unexpected', 'expected', 'expected'], 오류: 값다름 })], 수정)).toBe(false);
  });

  it('먼저한번차례 — 앞서 빨갰던 파일이 남아 있으면 그것들만 1번, 없으면 나머지를 3번', () => {
    const 값다름 = 'Error: 검증 실패: 금액이 49,999원이다';
    const 표 = 한기기({ A: [판({ 상태들: ['unexpected'], 오류: 값다름 })], B: [판({ 상태들: ['expected'] })] });
    const 대상 = { A: 수정, B: 수정, C: 수정 };
    expect(먼저한번차례(['A', 'B', 'C'], 대상, 표)).toEqual({ 파일들: ['A'], 번: 1, 느림: false });
    expect(먼저한번차례(['B', 'C'], 대상, 표)).toEqual({ 파일들: ['B', 'C'], 번: 3, 느림: true });
    expect(먼저한번차례([], 대상, 표)).toEqual({ 파일들: [], 번: 3, 느림: true });
  });

  it('보조는 1번 · 마지막은 3번 돈다', () => {
    expect(회수('보조')).toBe(1);
    expect(회수('마지막')).toBe(3);
  });
});

describe('차례나누기 · 회차어림 · 다음번호 · 케이스경로', () => {
  it('앞에서부터 예산 안에 드는 만큼 — 하나도 안 들면 첫 파일 하나', () => {
    const 어림 = () => 1_000;
    expect(차례나누기(['A', 'B', 'C', 'D'], 3, 어림, 7_000)).toEqual(['A', 'B']);
    expect(차례나누기(['A', 'B'], 3, () => 10_000, 7_000)).toEqual(['A']);
    expect(차례나누기([], 1, 어림, 7_000)).toEqual([]);
  });

  it('그 파일 기록의 회차 평균 → 없으면 모든 기록 평균 → 그것도 없으면 기본값', () => {
    const 전체 = [판({ 시간들: [10_000] })];
    expect(회차어림([판({ 시간들: [2_000, 4_000] }), 판({ 시간들: [6_000] })], 전체)).toBe(4_000);
    expect(회차어림(undefined, 전체)).toBe(10_000);
    expect(회차어림(undefined, [])).toBe(기본회차);
  });

  it('같은 머리 기록의 다음 번호 — 휴대폰 기록도 같은 번호를 쓴다', () => {
    expect(다음번호(['gate3-final-1.json', 'gate3-final-2-mobile.json', 'gate3-part-shop-7.json', 'x.log'], 'gate3-final')).toBe(3);
    expect(다음번호([], 'gate3-part-shop')).toBe(1);
  });

  it('부름 하나는 기록 번호 하나 — 브라우저 자리가 하나라 PC 기록이 먼저 생긴 뒤 휴대폰이 이름을 받아도 같은 번호다 (작성 §3.6 "부름 하나는 기록 번호 하나다")', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'run3-번호-'));
    writeFileSync(join(폴더, 'gate3-final-1.json'), '{}');
    const 이름 = 부름기록이름(폴더, 'gate3-final');
    expect(이름('desktop')).toBe('gate3-final-2');
    writeFileSync(join(폴더, 'gate3-final-2.json'), '{}');
    expect(이름('mobile')).toBe('gate3-final-2-mobile');
    expect(부름기록이름(폴더, 'gate3-final')('mobile')).toBe('gate3-final-3-mobile');
    const 다른 = 부름기록이름(폴더, 'gate3-final');
    expect(다른('desktop')).toBe('gate3-final-3');
    writeFileSync(join(폴더, 'gate3-final-3-mobile.log'), '');
    expect(다른('mobile')).toBe('gate3-final-4-mobile');
  });

  it('두 번째 브라우저 기록은 같은 번호에 ~계정N 을 붙이고, 다음 번호도 그 기록을 센다 (작성-에이전트.md "웹 마지막 실행은 일반 회원 계정이 둘이면")', () => {
    expect(다음번호(['gate3-final-1.json', 'gate3-final-2~계정2.json'], 'gate3-final')).toBe(3);
    const 폴더 = mkdtempSync(join(tmpdir(), 'run3-번호-'));
    const 이름 = 부름기록이름(폴더, 'gate3-final');
    expect(이름('desktop')).toBe('gate3-final-1');
    writeFileSync(join(폴더, 'gate3-final-1.log'), '');
    expect(이름('desktop', 2)).toBe('gate3-final-1~계정2');
    writeFileSync(join(폴더, 'gate3-final-1~계정2.json'), '{}');
    expect(부름기록이름(폴더, 'gate3-final')('desktop', 2)).toBe('gate3-final-2~계정2');
  });

  it('맡은 파일은 tests/ · ./tests/ · 절대 경로를 다 받고 tests 밖이면 null', () => {
    expect(케이스경로('/트리', 'tests/mkt/A.spec.ts')).toBe('mkt/A.spec.ts');
    expect(케이스경로('/트리', './tests/mkt/A.spec.ts')).toBe('mkt/A.spec.ts');
    expect(케이스경로('/트리', '/트리/tests/mkt/A.spec.ts')).toBe('mkt/A.spec.ts');
    expect(케이스경로('/트리', 'mkt/A.spec.ts')).toBeNull();
    expect(케이스경로('/트리', '../밖/tests/A.spec.ts')).toBeNull();
  });
});

describe('빨강줄들', () => {
  it('고친 뒤 가장 늦은 기록에서 빨간 회차 수와 첫 오류 줄 — 초록이거나 고치기 전 기록뿐이면 안 적는다', () => {
    const 표: Record<string, 돌린판[]> = {
      'A|desktop': [판({ 상태들: ['expected', 'unexpected', 'expected'], 오류: '기대: 15,000원' })],
      'A|mobile': [판()],
      'B|desktop': [판({ 상태들: ['unexpected'], 시작: 500 })],
      'C|desktop': [판({ 상태들: ['unexpected'], 오류: '앞 실패' }), 판({ 시작: 3_000 })],
    };
    expect(빨강줄들({ A: 수정, B: 수정, C: 수정 }, (f, 기기) => 표[`${f}|${기기}`], ['desktop', 'mobile'], '/트리')).toEqual(['- A (PC 1/3): 기대: 15,000원']);
  });

  it('웹은 Fail 줄 밑에 사진과 화면 글(요청을 보낸 단계면 요청 줄을 앞에), API 는 그 단계의 요청과 응답 한 줄을 들여 붙인다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'red-lines-'));
    const 사진 = join(트리, 'artifacts', '2.png');
    mkdirSync(join(트리, 'artifacts'));
    writeFileSync(join(트리, 'artifacts', 'web-screen.txt'), '- heading "프로필 설정" [level=1]\n- alert: 저장했습니다');
    const 확인 = { statement: '"저장했습니다" 알림이 보인다', status: 'FAIL', expected: true, actual: false };
    const 표: Record<string, 돌린판[]> = {
      W: [판({ 상태들: ['unexpected'], 오류: '검증 실패: "저장했습니다" 알림이 보인다', 재료: { 확인, 사진 } })],
      P: [판({ 상태들: ['unexpected'], 오류: '검증 실패: 응답 코드가 200 이다', 재료: { 요청: 'POST /api/v1/b · 인증 없음 → 403 {"error":"forbidden"}' } })],
      R: [판({ 상태들: ['unexpected'], 오류: '검증 실패: "저장했습니다" 알림이 보인다', 재료: { 확인, 사진, 요청: 'PATCH /api/v1/c · 인증 있음 → 500' } })],
    };
    expect(빨강줄들({ W: 수정, P: 수정, R: 수정 }, (f) => 표[f], ['desktop'], 트리)).toEqual([
      '- W (PC 1/1): 검증 실패: "저장했습니다" 알림이 보인다\n  사진 artifacts/2.png · 화면 글 2건에 "저장했습니다" 있음',
      '- P (PC 1/1): 검증 실패: 응답 코드가 200 이다\n  POST /api/v1/b · 인증 없음 → 403 {"error":"forbidden"}',
      '- R (PC 1/1): 검증 실패: "저장했습니다" 알림이 보인다\n  PATCH /api/v1/c · 인증 있음 → 500 · 사진 artifacts/2.png · 화면 글 2건에 "저장했습니다" 있음',
    ]);
  });
});

describe('돌릴기기 — 쓰는 중 1번은 기기 하나 (PRD-F14-09)', () => {
  it('보조 한 판 · 마지막은 --mobile 이면 휴대폰도 나란히, 1번은 --mobile 이어도 PC 하나 · --mobile-only 면 휴대폰 하나', () => {
    expect(돌릴기기('보조', true)).toEqual(['desktop', 'mobile']);
    expect(돌릴기기('마지막', true)).toEqual(['desktop', 'mobile']);
    expect(돌릴기기('한번', true)).toEqual(['desktop']);
    expect(돌릴기기('한번', false, true)).toEqual(['mobile']);
    expect(돌릴기기('보조', false)).toEqual(['desktop']);
  });
});

describe('줄열쇠 — 「남은 것」 뒤 다시 부르면 앞 차례를 잇는 열쇠 (PRD-F14-08)', () => {
  it('같은 작업 트리 · 묶음 · 기기면 같고, 트리나 기기가 다르면 다르다', () => {
    expect(줄열쇠('/work/a/tree', 'shop', 'desktop')).toBe(줄열쇠('/work/a/tree/', 'shop', 'desktop'));
    expect(줄열쇠('/work/a/tree', 'shop', 'desktop')).not.toBe(줄열쇠('/work/b/tree', 'shop', 'desktop'));
    expect(줄열쇠('/work/a/tree', 'shop', 'desktop')).not.toBe(줄열쇠('/work/a/tree', 'shop', 'mobile'));
    expect(줄열쇠('/work/a/tree', 'shop', 'desktop')).toMatch(/^[0-9a-f]{8}-shop-desktop$/);
  });
});

describe('실행 — 잘못 부르면 돌리지 않는다', () => {
  it('모드 · 묶음 이름이 틀리거나 맡은 파일이 없거나 기록 자리가 없으면 2', async () => {
    expect(await 실행(['보조', 'Shop Order', 'tests/mkt/A.spec.ts'], '/없는곳', { AUTHORING_GATE3_DIR: '/tmp' })).toBe(2);
    expect(await 실행(['보조', 'shop'], '/없는곳', { AUTHORING_GATE3_DIR: '/tmp' })).toBe(2);
    expect(await 실행(['다시', 'mkt'], '/없는곳', { AUTHORING_GATE3_DIR: '/tmp' })).toBe(2);
    expect(await 실행(['마지막', 'mkt'], '/없는곳', {})).toBe(2);
    expect(await 실행(['한번', 'shop'], '/없는곳', { AUTHORING_GATE3_DIR: '/tmp' })).toBe(2);
    expect(await 실행(['보조', 'shop', 'tests/mkt/A.spec.ts', '--trace'], '/없는곳', { AUTHORING_GATE3_DIR: '/tmp' })).toBe(2);
    expect(await 실행(['보조', 'shop', 'tests/mkt/A.spec.ts', '--mobile-only'], '/없는곳', { AUTHORING_GATE3_DIR: '/tmp' })).toBe(2);
  });

  it('대상 서버 주소(PLATFORM_BASE_URL)가 없으면 브라우저를 띄우기 전에 2 — 회차마다 Invalid URL 로 Fail 하지 않게', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    for (const 모드 of ['보조', '한번']) expect(await 실행([모드, 'shop', 'tests/mkt/A.spec.ts'], 트리, { AUTHORING_GATE3_DIR: 기록 })).toBe(2);
  });

  it('tests 밖이거나 없는 케이스 파일을 주면 아무것도 안 돌리고 2 — 「돌릴 것 없음」 성공으로 넘어가지 않게', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    expect(await 실행(['보조', 'shop', 'mkt/A.spec.ts'], 트리, { AUTHORING_GATE3_DIR: 기록 })).toBe(2);
    expect(await 실행(['보조', 'shop', 'tests/mkt/없음.spec.ts'], 트리, { AUTHORING_GATE3_DIR: 기록 })).toBe(2);
  });

  it('마지막은 에이전트가 넘긴 기준 목록(AUTHORING_BASE_LIST)으로 바뀐 파일을 센다 — .git 없는 사본 트리에서 늘 2 가 되지 않게 (리뷰 M19)', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    const 목록 = join(기록, 'tests-base.z');
    writeFileSync(목록, '');
    expect(await 실행(['마지막', 'mkt'], 트리, { AUTHORING_GATE3_DIR: 기록 })).toBe(2);
    expect(await 실행(['마지막', 'mkt'], 트리, { AUTHORING_GATE3_DIR: 기록, AUTHORING_BASE_LIST: 목록 })).toBe(0);
  });
});
