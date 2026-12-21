// 폰 돌려 보기의 프로시저 부분 검사 — 케이스 판정 첨부 읽기 · 케이스마다 비교 · 끊긴 프로시저 · 폰실행 출력과 끝 검사 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기 — 프로시저 통째로 1번」)
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 구간, 선언, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 값꼬리, 값꼬리떼기 } from './authoring-fail-step.js';
import { 끊긴프로시저들, 못읽음장면말, 케이스판읽기, 프로시저판정 } from './authoring-proc-run.js';
import { 폰끝검사, 폰실행 } from './authoring-run3-game.js';

const 첨부 = (판정: object) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(판정)).toString('base64') });

/** 폰 · 계정 자리가 든 기록 이름으로 판 하나 */
const 판 = (폰: string, 시작: number, 케이스들: 돌린판['케이스들']): 돌린판 => ({
  기록: `gate3-app-${시작}~${폰}~1.json`, 시작, 느림: false, 끝: false, 상태들: [케이스들?.every((k) => k.상태 === '초록') ? 'expected' : 'unexpected'], 시간들: [1000], 오류: null, ...(케이스들 && { 케이스들 }),
});

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

describe('케이스판읽기 — kit 이 남긴 판정 첨부', () => {
  it('통과 · 보류는 초록(보류는 표시를 단다), BLOCKED 는 막힘(막은 케이스), 나머지는 빨강이고 오류 글이 없으면 틀린 확인 문장을 쓴다. 같은 케이스는 뒤 것이다 · 케이스 시각이 있으면 구간을 싣는다', () => {
    expect(
      케이스판읽기([
        {
          attachments: [
            첨부({ tcId: 'A', status: 'FAIL', steps: [] }),
            첨부({ tcId: 'A', status: 'FAIL', steps: [{ assertions: [{ statement: '맞다', status: 'PASS' }, { statement: '사진은 4장까지다', status: 'FAIL' }] }] }),
            첨부({ tcId: 'B', status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 'A' }),
            첨부({ tcId: 'C', status: 'NA', error: { message: '보류 — 쿠폰 코드를 모른다' } }),
            첨부({ tcId: 'D', status: 'NA', error: { message: 'Test timeout of 300000ms exceeded.\n자세히' } }),
            첨부({ tcId: 'E', status: 'PASS', startedAt: '2026-12-01T09:00:00.000Z', finishedAt: '2026-12-01T09:00:05.000Z' }),
            { name: 'screenshot', body: 'eA==' },
          ],
        },
      ]),
    ).toEqual([
      { tcId: 'A', 상태: '빨강', 오류: '검증 실패: 사진은 4장까지다', 재료: { 확인: { statement: '사진은 4장까지다', status: 'FAIL' } } },
      { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null },
      { tcId: 'C', 상태: '초록', 오류: null, 보류: true },
      { tcId: 'D', 상태: '빨강', 오류: 'Test timeout of 300000ms exceeded.', 확인전깨짐: true, 재료: {} },
      { tcId: 'E', 상태: '초록', 오류: null, 구간: [Date.parse('2026-12-01T09:00:00.000Z'), Date.parse('2026-12-01T09:00:05.000Z')] },
    ]);
  });

  it('확인 문장이 하나도 판정되기 전에 오류로 깨진 빨강만 확인전깨짐을 단다. 확인이 틀렸거나 확인 하나를 지난 뒤 깨진 것 · 값을 못 읽은 것은 안 단다', () => {
    const 판들 = 케이스판읽기([
      {
        attachments: [
          첨부({ tcId: 'P', status: 'FAIL', error: { message: 'Error: 심긴 오브젝트가 없다' }, steps: [{ assertions: [] }, { assertions: [{ statement: '참고', status: 'NA' }] }] }),
          첨부({ tcId: 'Q', status: 'FAIL', error: { message: 'Error: 창이 안 열렸다' }, steps: [{ assertions: [{ statement: '버튼이 보인다', status: 'PASS' }] }] }),
          첨부({ tcId: 'R', status: 'FAIL', steps: [{ assertions: [{ statement: '체력이 줄었다', status: 'FAIL' }] }] }),
          첨부({ tcId: 'V', status: 'FAIL', error: { message: '\u001b[31m검증 실패: 맞다\u001b[39m' }, steps: [] }),
          첨부({ tcId: 'U', status: 'NA', error: { message: 'UNREAD' }, steps: [{ assertions: [{ statement: '잔액이 보인다', status: 'NA' }] }] }),
        ],
      },
    ]);
    expect(판들?.filter((p) => p.확인전깨짐).map((p) => p.tcId)).toEqual(['P']);
  });

  it('값을 못 읽어 NA · UNREAD 로 끝난 케이스는 Fail 과 같이 빨강이고 오류 글에 문장과 이유가 실린다', () => {
    expect(
      케이스판읽기([
        {
          attachments: [
            첨부({ tcId: 'U', status: 'NA', error: { message: 'UNREAD' }, steps: [{ assertions: [{ statement: '참고 문장', status: 'NA' }, { statement: '잔액이 보인다', status: 'NA', actual: '화면에서 값을 못 찾았다' }] }] }),
            첨부({ tcId: 'S', status: 'NA', error: { message: 'SKIPPED' } }),
          ],
        },
      ]),
    ).toEqual([
      { tcId: 'U', 상태: '빨강', 오류: '못 읽음: 잔액이 보인다 — 화면에서 값을 못 찾았다', 재료: {} },
      { tcId: 'S', 상태: '건너뜀', 오류: null },
    ]);
  });

  it('사라지는 문구 확인만 못 읽고 같은 케이스의 다른 확인 문장이 다 Pass 면 빨강으로 세지 않고 표시만 남긴다 (5-stable-app.md "기다림" 3)', () => {
    const 못읽음 = { statement: '"고정됨" 스낵바가 노출된다', status: 'NA', actual: '스낵바가 금방 사라져 못 읽었다' };
    const 판 = (확인들: object[]) => 케이스판읽기([{ attachments: [첨부({ tcId: 'V', status: 'NA', error: { message: 'UNREAD' }, steps: [{ assertions: 확인들 }] })] }])?.[0];
    expect(판([{ statement: '고정 글이 1건 늘어난다', status: 'PASS' }, 못읽음])).toEqual({ tcId: 'V', 상태: '초록', 오류: null, 사라진문구: '"고정됨" 스낵바가 노출된다' });
    // 서버 확인이 없거나 Fail 이면 · 못 읽은 문장이 사라지는 문구가 아니면 지금처럼 Fail 이다
    expect(판([못읽음])?.상태).toBe('빨강');
    expect(판([{ statement: '고정 글이 1건 늘어난다', status: 'FAIL' }, 못읽음])?.상태).toBe('빨강');
    expect(판([{ statement: '고정 글이 1건 늘어난다', status: 'PASS' }, { statement: '잔액이 보인다', status: 'NA' }])?.상태).toBe('빨강');
  });

  it('재시도가 있으면 마지막 회차 첨부만 읽는다 — 앞 회차 판정이 남지 않게', () => {
    expect(케이스판읽기([{ attachments: [첨부({ tcId: 'A', status: 'FAIL', steps: [] }), 첨부({ tcId: 'B', status: 'PASS' })] }, { attachments: [첨부({ tcId: 'A', status: 'PASS' })] }])).toEqual([
      { tcId: 'A', 상태: '초록', 오류: null },
    ]);
  });

  it('판정 첨부가 없으면(옛 형태 · kit 이 판정 전에 죽음) undefined', () => {
    expect(케이스판읽기([{ attachments: [] }])).toBeUndefined();
    expect(케이스판읽기(undefined)).toBeUndefined();
  });
});

describe('값꼬리 — 확인 문장 Fail 줄에 기대 · 화면 두 값', () => {
  it('글은 따옴표로 싣고, 참 · 거짓 · 숫자 · null 은 그대로 싣는다', () => {
    expect(값꼬리({ expected: '저장됨', actual: '저장 실패' })).toBe(' (기대 "저장됨" · 화면 "저장 실패")');
    expect(값꼬리({ expected: true, actual: false })).toBe(' (기대 true · 화면 false)');
    expect(값꼬리({ expected: 3, actual: null })).toBe(' (기대 3 · 화면 null)');
    expect(값꼬리({ expected: '안내' })).toBe(' (기대 "안내" · 화면 undefined)');
  });

  it('긴 글은 처음 다른 자리 앞 20자부터 80자만 싣고 잘린 쪽에 … 을 단다. 줄바꿈은 빈칸 하나다', () => {
    const 앞 = '가'.repeat(100);
    expect(값꼬리({ expected: `${앞}나${'다'.repeat(100)}`, actual: `${앞}라\n마` })).toBe(` (기대 "…${'가'.repeat(20)}나${'다'.repeat(59)}…" · 화면 "…${'가'.repeat(20)}라 마")`);
  });

  it('두 값을 떼면 같은 문장끼리 같다', () => {
    expect(값꼬리떼기(`검증 실패: 값이 맞다${값꼬리({ expected: 1, actual: 2 })}`)).toBe('검증 실패: 값이 맞다');
    expect(값꼬리떼기(null)).toBeNull();
  });
});

describe('케이스판읽기 — 확인 문장 Fail 의 두 값', () => {
  it('첫 Fail 확인의 기대 · 화면 값을 오류 줄에 붙인다. 두 값을 안 남긴 확인 · 다른 오류는 그대로다', () => {
    expect(
      케이스판읽기([
        {
          attachments: [
            첨부({ tcId: 'A', status: 'FAIL', steps: [{ assertions: [{ statement: '"게시됨" 문구가 노출된다', status: 'FAIL', actual: '게시 실패', expected: '게시됨' }] }] }),
            첨부({ tcId: 'B', status: 'FAIL', error: { message: 'Error: 검증 실패: 버튼이 꺼진다' }, steps: [{ assertions: [{ statement: '버튼이 꺼진다', status: 'FAIL', actual: true, expected: false }] }] }),
            첨부({ tcId: 'C', status: 'FAIL', error: { message: 'Error: 창이 안 열렸다' }, steps: [{ assertions: [{ statement: '창이 열린다', status: 'FAIL', actual: false, expected: true }] }] }),
          ],
        },
      ])?.map((p) => p.오류),
    ).toEqual(['검증 실패: "게시됨" 문구가 노출된다 (기대 "게시됨" · 화면 "게시 실패")', 'Error: 검증 실패: 버튼이 꺼진다 (기대 false · 화면 true)', 'Error: 창이 안 열렸다']);
  });

  it('Fail 케이스에 첫 Fail 확인 · 그 단계 사진 · 오류가 난 함수를 남긴다. Pass 케이스에는 없다', () => {
    const 확인 = { statement: '골드가 100 이다', status: 'FAIL', actual: '90', expected: '100' };
    const 단계들 = [{ status: 'PASS', screenshotPath: '/a/1.png', assertions: [{ statement: '창이 열린다', status: 'PASS' }] }, { status: 'FAIL', screenshotPath: '/a/2.png', assertions: [확인, { ...확인, statement: '둘째 Fail' }] }];
    const stack = 'Error: 검증 실패\n    at async 상점창.골드 (/w/a/tests/g/shop.ts:12:3)';
    expect(
      케이스판읽기([{ attachments: [첨부({ tcId: 'A', status: 'FAIL', error: { message: 'Error: 검증 실패: 골드가 100 이다', stack }, steps: 단계들 }), 첨부({ tcId: 'B', status: 'PASS', steps: 단계들 })] }])?.map((p) => p.재료),
    ).toEqual([{ 확인, 사진: '/a/2.png', 자리: { 파일: 'tests/g/shop.ts', 줄: 12, 함수: '상점창.골드' } }, undefined]);
  });

  it('게임 미션이 예외로 끊긴 뒤 끝에 남은 "확인 못 함" Fail 은 싣지 않고, 검증 실패면 싣는다', () => {
    const 못함 = { statement: '확인 못 함 — 처치 줄이 3줄이다', status: 'FAIL', actual: { 줄수: 0, 벗어난값: [] }, expected: { 값: 1, 최소줄수: 3 } };
    const 단계들 = [{ status: 'FAIL', screenshotPath: '/a/3.png', assertions: [못함] }];
    expect(
      케이스판읽기([{ attachments: [첨부({ tcId: 'A', status: 'FAIL', error: { message: 'Error: 게임 포트 13000 에 붙지 못했습니다' }, steps: 단계들 }), 첨부({ tcId: 'B', status: 'FAIL', error: { message: 'Error: 검증 실패: 확인 못 함 — 처치 줄이 3줄이다' }, steps: 단계들 })] }])?.map((p) => p.재료),
    ).toEqual([{ 사진: '/a/3.png' }, { 확인: 못함, 사진: '/a/3.png' }]);
  });
});

describe('프로시저판정 — 통째로 돈 판을 케이스마다 비교한다', () => {
  const 빨강A = 판('P1', 100, [{ tcId: 'A', 상태: '빨강', 오류: '검증 실패: 사진' }, { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null }]);

  it('다른 폰이 있으면 빨간 케이스 때문에 프로시저를 그 폰에서 다시 돌린다 — 막힌 케이스는 막힘으로 남는다', () => {
    expect(프로시저판정(['A', 'B'], [빨강A], 0, ['P1', 'P2'], [1])).toEqual({
      파일: { 상태: '다시', 계정: 1, 뺄폰: 'P1' },
      케이스: [['A', { 상태: '다시', 계정: 1, 뺄폰: 'P1' }], ['B', { 상태: '막힘', 막은: 'A' }]],
    });
  });

  it('다른 폰에서 다 초록이면 빨갛던 케이스만 폰 차이이고 막혔던 케이스는 초록이다', () => {
    const 초록 = 판('P2', 200, [{ tcId: 'A', 상태: '초록', 오류: null }, { tcId: 'B', 상태: '초록', 오류: null }]);
    expect(프로시저판정(['A', 'B'], [빨강A, 초록], 0, [], [1])).toEqual({
      파일: { 상태: '폰차이', 빨간폰들: ['P1'], 오류: 'A: 검증 실패: 사진' },
      케이스: [['A', { 상태: '폰차이', 빨간폰들: ['P1'], 오류: '검증 실패: 사진' }], ['B', { 상태: '초록' }]],
    });
  });

  it('다시 볼 폰이 없으면 빨강 · 막힘으로 끝나고, 고친 뒤 판이 없으면 케이스마다 안돎이다', () => {
    expect(프로시저판정(['A', 'B'], [빨강A], 0, [], [1]).파일).toEqual({ 상태: '빨강', 오류: 'A: 검증 실패: 사진' });
    expect(프로시저판정(['A', 'B'], [빨강A], 500, [], [1])).toEqual({ 파일: { 상태: '안돎' }, 케이스: [['A', { 상태: '안돎' }], ['B', { 상태: '안돎' }]] });
  });

  it('held 가 달린 케이스는 앞 기록이 빨강이어도 초록이고, 그 케이스에 막혔던 케이스가 있으면 파일을 다시 실행한다', () => {
    expect(프로시저판정(['A', 'B'], [빨강A], 0, [], [1], new Set(['A']))).toEqual({
      파일: { 상태: '안돎' },
      케이스: [['A', { 상태: '초록' }], ['B', { 상태: '막힘', 막은: 'A' }]],
    });
    const 뒤빨강 = 판('P1', 100, [{ tcId: 'A', 상태: '초록', 오류: null }, { tcId: 'B', 상태: '빨강', 오류: '검증 실패: 값' }]);
    expect(프로시저판정(['A', 'B'], [뒤빨강], 0, [], [1], new Set(['B'])).파일).toEqual({ 상태: '초록' });
    const held뒤막힘 = 판('P1', 200, [{ tcId: 'A', 상태: '초록', 오류: null, 보류: true }, { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null }]);
    expect(프로시저판정(['A', 'B'], [held뒤막힘], 0, [], [1], new Set(['A'])).파일).toEqual({ 상태: '빨강', 오류: 'B 가 앞 케이스에 막혔다' });
  });

  it('다시 볼 이유가 아닌 Fail 만 남은 케이스는 다른 디바이스가 있어도 프로시저를 다시 실행하지 않는다. 이유는 케이스 판정의 재료로 정하고, 첨부가 없으면 그 실행 기록의 재료로 정한다', () => {
    const 값다름 = 판('P1', 100, [{ tcId: 'A', 상태: '빨강', 오류: '검증 실패: 사진', 재료: { 확인: { statement: '사진', status: 'FAIL', expected: '1', actual: '2' } } }, { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null }]);
    const 다시볼 = (f: Pick<돌린판, '오류' | '재료'>) => f.재료?.확인 === undefined;
    expect(프로시저판정(['A', 'B'], [값다름], 0, ['P1', 'P2'], [1], new Set(), 다시볼).파일).toEqual({ 상태: '빨강', 오류: 'A: 검증 실패: 사진' });
    expect(프로시저판정(['A', 'B'], [빨강A], 0, ['P1', 'P2'], [1], new Set(), 다시볼).파일).toEqual({ 상태: '다시', 계정: 1, 뺄폰: 'P1' });
    const 죽음 = { ...판('P1', 100, undefined), 상태들: ['unexpected'], 오류: '앱이 꺼졌다', 재료: { 확인: { statement: '사진', status: 'FAIL', expected: '1', actual: '2' } } };
    expect(프로시저판정(['A'], [죽음], 0, ['P1', 'P2'], [1], new Set(), 다시볼).파일).toEqual({ 상태: '빨강', 오류: 'A: 앱이 꺼졌다' });
  });

  it('판정 첨부가 없는 판(폰 연결에서 죽음)은 모든 케이스에 그 판의 상태를 쓴다', () => {
    const 죽음 = { ...판('P1', 100, undefined), 상태들: ['unexpected'], 오류: '세션을 못 열었다' };
    expect(프로시저판정(['A', 'B'], [죽음], 0, [], [1]).케이스).toEqual([['A', { 상태: '빨강', 오류: '세션을 못 열었다' }], ['B', { 상태: '빨강', 오류: '세션을 못 열었다' }]]);
  });

  it('보류 케이스 첨부만 남기고 죽었으면 첨부가 빠진 케이스는 그 판의 상태다 — 안 돈 케이스가 초록으로 끝나지 않는다', () => {
    const 반쯤 = { ...판('P1', 100, [{ tcId: 'H', 상태: '초록', 오류: null }]), 상태들: ['unexpected'], 오류: '앱이 꺼졌다' };
    expect(프로시저판정(['H', 'A'], [반쯤], 0, [], [1])).toEqual({
      파일: { 상태: '빨강', 오류: 'A: 앱이 꺼졌다' },
      케이스: [['H', { 상태: '초록' }], ['A', { 상태: '빨강', 오류: '앱이 꺼졌다' }]],
    });
  });
});

describe('끊긴프로시저들 — 한 번 부름의 끝에 끊긴 프로시저', () => {
  it('끊긴 뒤 끝까지 돈 판이 없으면 다음에 먼저, 맨 먼저 다시 돈 판(_먼저)도 끊겼으면 못끝냄, 그 뒤 돈 판이 있거나 옛 형태면 빼고, 고치기 전 끊김은 안 본다', () => {
    const 끊김 = new Map([
      ['p/A.spec.ts', [{ 기록: 'gate3-app-3~A1~1.json', 시작: 100 }]],
      ['p/B.spec.ts', [{ 기록: 'gate3-app-3.1~A1~1.json', 시작: 100 }, { 기록: 'gate3-app-4_먼저~A1~1.json', 시작: 200 }]],
      ['p/C.spec.ts', [{ 기록: 'gate3-app-3.2~A1~1.json', 시작: 100 }]],
      ['p/D.spec.ts', [{ 기록: 'gate3-app-3.3~A1~1.json', 시작: 100 }]],
      ['p/E.spec.ts', [{ 기록: 'gate3-app-3.4~A1~1.json', 시작: 100 }]],
    ]);
    const 판들 = new Map([['p/C.spec.ts', [판('P1', 150, undefined)]]]);
    const 대상 = { 'p/A.spec.ts': 0, 'p/B.spec.ts': 0, 'p/C.spec.ts': 0, 'p/D.spec.ts': 0, 'p/E.spec.ts': 300 };
    expect(끊긴프로시저들(대상, 판들, 끊김, (f) => f !== 'p/D.spec.ts')).toEqual({ 먼저: new Set(['p/A.spec.ts']), 못끝냄: new Set(['p/B.spec.ts']) });
  });

  it('파일 하나만 띄운 보통 판 · 가운데부터 판 · 순서 확인 판은 끊겨도 맨 먼저 다시 돌 기회가 있다. 맨 먼저 판(_먼저)은 다시 띄운 차례(.1) 꼬리가 붙어도 못끝냄이다', () => {
    const 끊김 = new Map([
      ['p/A.spec.ts', [{ 기록: 'gate3-app-3.1_1_순서~A1~1.json', 시작: 100 }]],
      ['p/B.spec.ts', [{ 기록: 'gate3-app-3.1_순서~A1~1.json', 시작: 100 }]],
      ['p/C.spec.ts', [{ 기록: 'gate3-app-3~A1~1.json', 시작: 100 }]],
      ['p/D.spec.ts', [{ 기록: 'gate3-app-4.1_먼저~A1~1.json', 시작: 100 }]],
    ]);
    const 대상 = { 'p/A.spec.ts': 0, 'p/B.spec.ts': 0, 'p/C.spec.ts': 0, 'p/D.spec.ts': 0 };
    expect(끊긴프로시저들(대상, new Map(), 끊김, () => true)).toEqual({ 먼저: new Set(['p/A.spec.ts', 'p/B.spec.ts', 'p/C.spec.ts']), 못끝냄: new Set(['p/D.spec.ts']) });
  });
});

describe('폰실행 · 폰끝검사 — 프로시저는 통째로 돌고 케이스로 센다', () => {
  it('빨간 케이스는 케이스 번호와 오류를, 막힌 케이스는 막은 케이스를 찍고, 끊긴 프로시저는 다음 부름에 혼자 돌아 또 끊기면 「한 번에 못 끝낸」으로 찍는다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'proc-run-'));
    자리들.push(트리);
    mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
    const 본문 = 절차('글쓰기 화면을 연다') + 구간('본문없음', '본문을 비운다') + 구간('글자수초과', '본문에 501자를 넣는다') + 구간('게시확인', '게시를 누른다');
    writeFileSync(join(트리, 'tests', 'g', 'XQ-TP-001.spec.ts'), 프로시저글(본문));
    const 선언들 = 선언('본문없음', 'XQ-FN-201') + 선언('글자수초과', 'XQ-FN-202') + 선언('게시확인', 'XQ-FN-203');
    writeFileSync(join(트리, 'tests', 'g', 'XQ-TP-002.spec.ts'), 프로시저글(본문, { 선언들, procId: 'XQ-TP-002' }));
    const 결과폴더 = join(트리, 'gate3');
    mkdirSync(결과폴더);
    const 기준목록 = join(트리, 'base.z');
    writeFileSync(기준목록, '');
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    // 가짜 Playwright — 001 은 늘 시간 상한에 끊기고, 002 는 202 가 틀려 203 이 막힌다. 받은 파일을 runs.txt 에 남긴다
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, writeFileSync } from 'node:fs';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 파일들.join(',') + '\\n');
const 첨부 = (r) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(r)).toString('base64') });
const 시험 = (file) => file.endsWith('001.spec.ts')
  ? { projectName: 'android', status: 'skipped', results: [{ duration: 1000, status: 'interrupted' }] }
  : { projectName: 'android', status: 'unexpected', results: [{ duration: 1000, error: { message: '검증 실패: 글자 수 초과 안내가 보인다' }, attachments: [
      첨부({ tcId: 'XQ-FN-201', status: 'PASS', steps: [] }),
      첨부({ tcId: 'XQ-FN-202', status: 'FAIL', steps: [{ assertions: [{ statement: '글자 수 초과 안내가 보인다', status: 'FAIL' }] }] }),
      첨부({ tcId: 'XQ-FN-203', status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 'XQ-FN-202', steps: [] }),
    ] }] };
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [시험(file)] }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 팜 = vi.fn(async (주소: string) => new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }] } }), { status: 200 }));
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록,
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test',
    };
    const 찍힌 = () => 말.mock.calls.map((c) => String(c[0])).join('\n');

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    expect(찍힌()).toMatch(/앱 파일 2개\(프로시저 2개 · 케이스 6건\) 가운데 이번 2개/);
    expect(찍힌()).toMatch(/Fail 1건\n- g\/XQ-TP-002\.spec\.ts XQ-FN-202: 검증 실패: 글자 수 초과 안내가 보인다/);
    expect(찍힌()).toContain('Fail 기록 1곳. 수정하기 전에 먼저 본다.');
    expect(찍힌()).toMatch(new RegExp(`^- ${join(트리, 'artifacts', 'playwright', 'gate3-app-')}[^ \\n]+$`, 'm'));
    expect(찍힌()).toMatch(/막힘 1건 — 앞 케이스에 막혀 못 돌았다[^\n]*\n- g\/XQ-TP-002\.spec\.ts XQ-FN-203 \(XQ-FN-202 에 막힘\)/);
    expect(찍힌()).toMatch(/남은 것 1개 파일/);

    말.mockClear();
    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual(['g/XQ-TP-001.spec.ts', 'g/XQ-TP-002.spec.ts', 'g/XQ-TP-001.spec.ts']);
    expect(readdirSync(결과폴더).filter((n) => n.startsWith('gate3-app-') && n.endsWith('.json')).sort()).toEqual(['gate3-app-1.1~R3CR10TCVCD~1.json', 'gate3-app-1~R3CR10TCVCD~1.json', 'gate3-app-2_먼저~R3CR10TCVCD~1.json']);
    expect(찍힌()).toMatch(/끊긴 프로시저 1개를 파일마다 혼자 돌린다/);
    expect(찍힌()).toMatch(/한 번에 못 끝낸 프로시저 1개 — [^\n]*: g\/XQ-TP-001\.spec\.ts/);
    expect(찍힌()).toMatch(/최종 확인이 남은 프로시저 1개 — Fail 한 것을 고쳤거나 Fail 인 채 두기로 했으면 같은 명령을 한 번 더 부른다/);

    // 세 번째 부름은 최종 확인 — 못 끝낸 프로시저는 빼고, Fail 인 채 둔 프로시저도 처음부터 다시 돈다
    말.mockClear();
    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').at(-1)).toBe('g/XQ-TP-002.spec.ts');
    expect(찍힌()).toMatch(/최종 확인 — 도중에 다시 돌 것이 없어 정식 실행처럼 닿은 프로시저 1개를 처음부터 돈다/);

    // 네 번째 부름은 돌 것이 없다
    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toHaveLength(4);

    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/XQ-TP-001.spec.ts', 'tests/g/XQ-TP-002.spec.ts'], '앱')).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 앱 케이스 4개 / 이번에 닿은 6개(프로시저 2개)** — 정식 실행에서 처음 돈다 · g/XQ-TP-001.spec.ts XQ-FN-101 · g/XQ-TP-001.spec.ts XQ-FN-102 · g/XQ-TP-001.spec.ts XQ-FN-103 · g/XQ-TP-002.spec.ts XQ-FN-203(XQ-FN-202 에 막힘)',
      '⚠️ 앞 케이스에 막혀 폰에서 못 돌려 본 앱 케이스 1개 — g/XQ-TP-002.spec.ts XQ-FN-203(XQ-FN-202 에 막힘)',
      '⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/XQ-TP-002.spec.ts XQ-FN-202',
      // 최종 확인은 1번이라 거기서 난 Fail 은 더 수정하지 않는다 (2026-12-09 사용자 E1)
      '⚠️ 최종 확인 Fail 로 제외해 더 수정하지 않은 앱 케이스 1개 — g/XQ-TP-002.spec.ts XQ-FN-202',
      '⚠️ 디바이스 한 대로만 실행한 부름이 있다 · 실행할 파일이 모두 한 묶음',
    ]);
  });
});

describe('못읽음장면말 — 못 읽은 값의 값 파일이 생긴 장면', () => {
  /** 자료 폴더 — game-props 에 가짜 값 파일을 놓는다 */
  function 값자료(파일들: { 종류: string; 장면: string | null; 만든길?: string[]; 꺼진채?: true }[]): string {
    const d = mkdtempSync(join(tmpdir(), 'unread-scene-'));
    자리들.push(d);
    mkdirSync(join(d, 'game-props'));
    파일들.forEach((f, i) => writeFileSync(join(d, 'game-props', `f${i}.json`), JSON.stringify({ ...f, 읽은때: 'x', 출처: '실행 중', 칸: { 'Walker.Level': 1 }, 목록칸: [] })));
    return d;
  }

  it('못 읽음 줄의 문장에 값 파일 종류 이름이 들었으면 그 장면과 그 장면 · 행동으로 만든 뒤 읽으라는 안내를 붙인다. 다른 빨강 · 이름 일부만 같은 종류는 안 붙인다', () => {
    const d = 값자료([{ 종류: 'Walker', 장면: 'Stage2' }, { 종류: 'Walker@Stage3', 장면: 'Stage3' }, { 종류: 'Walk', 장면: 'Menu' }]);
    const 말 = 못읽음장면말(
      [
        ['g/XQ-TP-025.spec.ts XQ-FN-025', '못 읽음: Walker 값 비교 — Walker 값 오브젝트를 못 찾았다'],
        ['g/XQ-TP-025.spec.ts XQ-FN-026', '검증 실패: Walker 레벨이 2 다'],
      ],
      d,
    );
    expect(말).toContain('- g/XQ-TP-025.spec.ts XQ-FN-025: Walker 값 파일은 장면 Stage2 · Stage3 에서 읽었다');
    expect(말).toContain('진행 메모');
    expect(말).toContain('행동');
    expect(말).not.toContain('XQ-FN-026');
    expect(말).not.toContain('Menu');
  });

  it('값 파일의 만든길을 장면마다 싣고, 풀에서 꺼진 채만 읽은 값은 못 만든 이유를 보라고 한다', () => {
    const d = 값자료([
      { 종류: 'Walker_L2', 장면: 'Stage2', 만든길: ['들어가기("Stage2") · game-play/1-들어가기.json', '심기({"x":1}) · game-play/2-심기.json', '먹이기(3)'] },
      { 종류: 'Walker_L3', 장면: 'Stage2', 만든길: ['정보모으기("stage:2")'], 꺼진채: true },
    ]);
    const 말 = 못읽음장면말([['g/a.spec.ts', '못 읽음: Walker_L2 · Walker_L3 값 비교'], ['g/b.spec.ts', '못 읽음: Walker_L2 값 비교']], d) ?? '';
    expect(말.split('Walker_L2 만든길').length).toBe(2);
    expect(말).toContain('  Walker_L2 만든길(Stage2): 들어가기("Stage2") → 심기({"x":1}) → 먹이기(3)');
    expect(말).toContain('  Walker_L3 는 풀에서 꺼진 채만 읽었다');
    expect(말).toContain('data.못만듦');
  });

  it('값 파일이 없거나 이름이 안 맞으면 붙이지 않는다', () => {
    expect(못읽음장면말([['g/a.spec.ts', '못 읽음: 식물 값 비교 — 못 찾았다']], 값자료([{ 종류: 'Walker', 장면: 'Stage2' }]))).toBeNull();
    expect(못읽음장면말([['g/a.spec.ts', '못 읽음: Walker 값 비교']], undefined)).toBeNull();
    expect(못읽음장면말([['g/a.spec.ts', '못 읽음: Walker 값 비교']], 값자료([{ 종류: '@Stage3', 장면: 'Stage3' }]))).toBeNull();
  });

  it('한글 종류도 앞 글자가 붙은 더 긴 이름 안에서는 안 맞고, 뒤에 붙은 조사는 맞는다', () => {
    const d = 값자료([{ 종류: '포탑', 장면: 'Menu' }, { 종류: '대포탑', 장면: 'Stage2' }]);
    const 말 = 못읽음장면말([['g/a.spec.ts', '못 읽음: 대포탑의 값 비교']], d);
    expect(말).toContain('대포탑 값 파일은 장면 Stage2');
    expect(말).not.toContain('Menu');
  });
});
