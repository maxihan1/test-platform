// 도우미 안 3번 Fail 에 한 번 더 실행하는 판단(오류 위치 · 집계 · 안내)을 확인한다
import { CASE_ATTACHMENT } from '@platform/kit/protocol';
import { describe, expect, it } from 'vitest';
import { 판들읽기 } from './authoring-gate3.js';
import { 다름정하는말, 도우미다시쓰기말, 도우미자리, 서버오류, 오류자리 } from './authoring-helper-rewrite.js';
import { type 빨강줄, 도우미다시쓸것들, 멈춘것들, 반복말 } from './authoring-proc-rerun.js';
import { 케이스판읽기 } from './authoring-proc-run.js';

const 도우미 = 'tests/brmo/helpers/shop.helper.ts';
const 줄 = (실행: number, 오류: string | null, 덧: Partial<빨강줄> = {}): 빨강줄 => ({ 파일: 'p.spec.ts', tcId: 'B', 수정: 1, 오류, 실행, ...덧 });
const 대상 = { 'p.spec.ts': 1 };
const 보류없음 = () => new Set<string>();

describe('도우미자리', () => {
  it('라이브러리를 뺀 첫 프레임이 케이스 폴더의 도우미일 때만 그 경로다', () => {
    const stack = (첫: string) => `Error: 상점 줄을 못 찾았다\n    at waitFor (/work/a/packages/kit/src/runtime/game.ts:133:11)\n    at Object.x (/work/a/node_modules/playwright/lib/x.js:10:3)\n    at buy (${첫}:12:5)\n    at /work/a/tests/brmo/x.spec.ts:30:7`;
    expect(도우미자리(stack(`/work/a/${도우미}`))).toBe(도우미);
    expect(도우미자리(stack('/work/a/tests/brmo/pages/shop.page.ts'))).toBeUndefined();
    expect(도우미자리('Error: x\n    at /work/a/tests/brmo/x.spec.ts:30:7')).toBeUndefined();
    expect(도우미자리(undefined)).toBeUndefined();
  });

  it('실행 기록에서 도우미 자리를 읽는다 — 프로시저는 케이스 판정 첨부, 웹 · API 는 Playwright 오류', () => {
    const stack = `Error: x\n    at buy (/work/a/${도우미}:12:5)`;
    const 첨부 = (r: object) => ({ name: CASE_ATTACHMENT, body: Buffer.from(JSON.stringify(r)).toString('base64') });
    const 케이스들 = 케이스판읽기([{ attachments: [첨부({ tcId: 'B', status: 'FAIL', error: { message: 'x', stack } }), 첨부({ tcId: 'C', status: 'PASS' })] }]);
    expect(케이스들?.map((k) => k.도우미)).toEqual([도우미, undefined]);
    const 글 = { stats: { startTime: '2026-12-13T00:00:00Z' }, suites: [{ file: 'w.spec.ts', specs: [{ tests: [{ projectName: 'pc', status: 'unexpected', results: [{ duration: 1, error: { message: 'x', stack } }] }] }] }] };
    expect(판들읽기([{ 이름: 'gate3-final-3.json', 글: JSON.stringify(글) }])?.판들.get('w.spec.ts\0pc')?.[0]?.도우미).toBe(도우미);
  });

  it('오류자리는 tests/ 안 첫 프레임의 파일 · 줄 · 함수 이름이다. 케이스 본문과 이름 없는 함수는 이름이 없고 tests/ 밖이면 없다', () => {
    const stack = (프레임: string) => `Error: x\n    at waitFor (/work/a/packages/kit/src/runtime/game.ts:133:11)\n    at ${프레임}\n    at /work/a/tests/brmo/x.spec.ts:30:7`;
    const 창 = 'tests/brmo/components/hud-window.component.ts';
    expect(오류자리(stack(`async HUD창.줄보이게 (/work/a/${창}:89:13)`))).toEqual({ 파일: 창, 줄: 89, 함수: 'HUD창.줄보이게' });
    expect(오류자리(stack(`Object.buy (/work/a/${도우미}:12:5)`))).toEqual({ 파일: 도우미, 줄: 12, 함수: 'buy' });
    expect(오류자리(stack(`/work/a/${창}:40:9`))).toEqual({ 파일: 창, 줄: 40 });
    expect(오류자리('Error: x\n    at test.step (/work/a/tests/brmo/x.spec.ts:30:7)')).toEqual({ 파일: 'tests/brmo/x.spec.ts', 줄: 30 });
    expect(오류자리(stack('run (/work/a/scripts/x.ts:1:1)'))).toBeUndefined();
  });

  it('서버 고장으로 보이는 오류는 도우미를 빼도 같아 가른다', () => {
    expect(서버오류('로그인 실패: status 502')).toBe(true);
    expect(서버오류('connect ECONNREFUSED 10.0.0.1:443')).toBe(true);
    expect(서버오류('구매 실패: 응답 502')).toBe(true);
    expect(서버오류('서버가 500 으로 답했다 (요청 101)')).toBe(true);
    expect(서버오류('상점 줄 5번째를 못 찾았다')).toBe(false);
  });
});

describe('도우미 안 3번 Fail', () => {
  it('3번째 Fail 이 도우미 안이면 다시 쓰라고 알리고, 파일을 수정하면 한 번 더 실행하고 그 한 번도 Fail 이면 제외한다 (2026-12-13 사용자)', () => {
    const 셋 = [줄(1, 'a', { 도우미 }), 줄(2, 'b'), 줄(3, 'c', { 도우미 })];
    expect(도우미다시쓸것들(셋, 대상, 보류없음)).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'c', 도우미 }]);
    expect(멈춘것들(셋, 대상, 보류없음)).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'c' }]);
    expect(반복말(셋, new Set(), 3)).toBe('3회차 실행 완료 · Pass 0 · Fail 1 · 도우미 없이 다시 쓰기 1건');
    const 고친뒤 = { 'p.spec.ts': 2 };
    expect(멈춘것들(셋, 고친뒤, 보류없음)).toEqual([]);
    expect(도우미다시쓸것들(셋, 고친뒤, 보류없음)).toEqual([]);
    const 넷 = [...셋, 줄(4, 'd', { 수정: 2 })];
    expect(멈춘것들(넷, 고친뒤, 보류없음)).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'd' }]);
  });

  it('3번째 Fail 이 도우미 밖 · 전제 확인 Fail · 서버 오류 · 기획서와 다름이면 지금처럼 3번에 제외한다', () => {
    const 셋째 = (덧: Partial<빨강줄>, 오류 = 'c') => [줄(1, 'a', { 도우미 }), 줄(2, 'b', { 도우미 }), 줄(3, 오류, 덧)];
    for (const 줄들 of [셋째({}), 셋째({ 도우미, 준비: '상점이 열려 있다' }), 셋째({ 도우미 }, '구매 실패: status 500')]) {
      expect(멈춘것들(줄들, 대상, 보류없음)).toHaveLength(1);
      expect(도우미다시쓸것들(줄들, 대상, 보류없음)).toEqual([]);
    }
    const 다름 = [줄(1, 'a'), 줄(2, 'b'), 줄(3, '검증 실패: 가격', { 도우미 })];
    expect(도우미다시쓸것들(다름, 대상, 보류없음, new Set(['B']))).toEqual([]);
  });

  it('안내는 케이스와 도우미 경로를 한 줄씩 싣는다', () => {
    expect(도우미다시쓰기말([], '/r/spec-differs.txt')).toBeNull();
    const 말 = 도우미다시쓰기말([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'c', 도우미 }, { 파일: 'w.spec.ts', tcId: null, 오류: 'd', 도우미: 'tests/mdw/helpers/login.helper.ts' }], '/r/spec-differs.txt');
    expect(말).toContain('도우미 안에서 3번 Fail 2건');
    expect(말).toContain(`- p.spec.ts B (${도우미}): c`);
    expect(말).toContain('- w.spec.ts (tests/mdw/helpers/login.helper.ts): d');
    expect(말).toContain(`${다름정하는말} /r/spec-differs.txt 에 적고 Fail 인 채`);
  });

  it('기획서와 다름으로 정하는 기준은 세 경우다. 웹 · API 도 앱 · 게임처럼 표시 파일에 적으라고 한다', () => {
    expect(다름정하는말).toBe('네 가지 확인에서 기획서와 다름으로 정하면(넷 다 맞음 · 아님 없이 모르겠음 · 근거 둘을 못 댐)');
    const 것들 = [{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'c', 도우미 }];
    expect(도우미다시쓰기말(것들, '/r/spec-differs.txt')).toContain(`${다름정하는말} /r/spec-differs.txt 에 적고 Fail 인 채`);
  });
});
