// 앱 테스트 수정 묶음에서 수정 전에 실행해 볼 케이스를 정식 실행 Fail 자료로 정하는 함수 검사

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { type 정식실행Fail, 고장생략문장, 글지문, 먼저실행이유, 먼저실행할케이스, 수정전정하기, 정식실행Fail읽기 } from './authoring-fix-first.js';
import { type 테스트고침요청, 실패자료자리, 실패trace자리 } from './authoring-test-fix-request.js';

const 기준 = "test('MDA-1', () => {});\n";
const 자료 = (더: Partial<정식실행Fail> = {}): 정식실행Fail => ({ file: 'mda/MDA-1.spec.ts', caseSha256: 글지문(기준), step: '본다', error: 'Error: 검증 실패: 이름', assertion: { statement: '이름', expected: 'a', actual: 'b' }, ...더 });

const 폴더들: string[] = [];
const 새폴더 = (): string => {
  const 폴더 = mkdtempSync(join(tmpdir(), 'fix-first-'));
  폴더들.push(폴더);
  return 폴더;
};
afterAll(() => {
  for (const 폴더 of 폴더들) rmSync(폴더, { recursive: true, force: true });
});

function 자료쓰기(폴더: string, runId: number, tcId: string, 글: string): void {
  const 자리 = 실패자료자리(실패trace자리(폴더, runId, tcId));
  mkdirSync(dirname(자리), { recursive: true });
  writeFileSync(자리, 글);
}

describe('정식실행Fail읽기', () => {
  it('파일이 없으면 없음, 형태가 틀리면 못 읽음, 맞으면 자료다', () => {
    const 폴더 = 새폴더();
    expect(정식실행Fail읽기(폴더, 7, 'MDA-1')).toEqual({ 없음: '정식 실행 Fail 자료가 없음' });
    자료쓰기(폴더, 7, 'MDA-1', '{');
    expect(정식실행Fail읽기(폴더, 7, 'MDA-1')).toEqual({ 없음: '정식 실행 Fail 자료를 못 읽음' });
    자료쓰기(폴더, 7, 'MDA-1', JSON.stringify({ file: 'mda/MDA-1.spec.ts' }));
    expect(정식실행Fail읽기(폴더, 7, 'MDA-1')).toEqual({ 없음: '정식 실행 Fail 자료를 못 읽음' });
    자료쓰기(폴더, 7, 'MDA-1', JSON.stringify(자료()));
    expect(정식실행Fail읽기(폴더, 7, 'MDA-1')).toEqual({ 자료: 자료() });
  });
});

describe('먼저실행이유', () => {
  const 지문 = 글지문(기준);

  it('값이 다름 · 시작 상태가 다름은 실행하지 않고 바로 수정한다. 정식 실행은 확인 문장만 Fail 하면 오류가 없다', () => {
    expect(먼저실행이유({ 자료: 자료() }, 지문)).toBeNull();
    expect(먼저실행이유({ 자료: 자료({ error: null }) }, 지문)).toBeNull();
    expect(먼저실행이유({ 자료: 자료({ error: 'Error: 검증 실패: 로그인 상태', assertion: { statement: '로그인 상태', expected: true, actual: false, blocker: true } }) }, 지문)).toBeNull();
  });

  it('요소를 못 찾음 · 제한 시간 초과 · 연결이 끊김은 먼저 실행한다', () => {
    expect(먼저실행이유({ 자료: 자료({ error: 'TimeoutError: locator.click: Timeout 30000ms exceeded.', assertion: null }) }, 지문)).toBe('정식 실행 Fail 이유가 요소를 못 찾음');
    expect(먼저실행이유({ 자료: 자료({ error: 'Test timeout of 300000ms exceeded.', assertion: null }) }, 지문)).toBe('정식 실행 Fail 이유가 제한 시간 초과');
    expect(먼저실행이유({ 자료: 자료({ error: 'WebDriverError: socket hang up', assertion: null }) }, 지문)).toBe('정식 실행 Fail 이유가 연결이 끊김');
  });

  it('Fail 한 확인 문장이 있어도 다른 오류로 끝났으면 그 오류로 정한다', () => {
    expect(먼저실행이유({ 자료: 자료({ error: 'TimeoutError: locator.click: Timeout 30000ms exceeded.' }) }, 지문)).toBe('정식 실행 Fail 이유가 요소를 못 찾음');
  });

  it('자료가 없거나 지문을 비교할 수 없거나 파일이 변경됐으면 먼저 실행한다', () => {
    expect(먼저실행이유({ 없음: '정식 실행 Fail 자료가 없음' }, 지문)).toBe('정식 실행 Fail 자료가 없음');
    expect(먼저실행이유({ 자료: 자료({ caseSha256: null }) }, 지문)).toBe('정식 실행 파일 지문을 확인하지 못함');
    expect(먼저실행이유({ 자료: 자료() }, null)).toBe('정식 실행 파일 지문을 확인하지 못함');
    expect(먼저실행이유({ 자료: 자료() }, 글지문(`${기준}// 다음 줄\n`))).toBe('정식 실행 뒤 파일이 변경됨');
  });
});

const 확인글 = "test('MDA-1', async () => { await verify('이름', 값, 'a'); });\n";

describe('고장생략문장', () => {
  const 읽음 = (더: Partial<정식실행Fail> = {}) => ({ 자료: 자료({ caseSha256: 글지문(확인글), ...더 }) });

  it('정식 실행에서 먼저 Fail 한 확인 문장이 시작 상태 확인이 아니고, 그 파일이 기준 파일과 같고, 기준에 그 문장의 verify 부르기가 있을 때만 그 문장이다', () => {
    expect(고장생략문장(읽음(), 확인글)).toBe('이름');
    expect(고장생략문장(읽음({ assertion: { statement: '이름', expected: 'a', actual: 'b', blocker: true } }), 확인글)).toBeNull();
    expect(고장생략문장(읽음({ assertion: null }), 확인글)).toBeNull();
    expect(고장생략문장(읽음({ caseSha256: 글지문(기준) }), 확인글)).toBeNull();
    expect(고장생략문장(읽음({ assertion: { statement: '다른 문장', expected: 'a', actual: 'b' } }), 확인글)).toBeNull();
    expect(고장생략문장(읽음(), null)).toBeNull();
    expect(고장생략문장({ 없음: '정식 실행 Fail 자료가 없음' }, 확인글)).toBeNull();
  });
});

const 케이스선언 = (이름: string, tcId: string) => `const ${이름} = defineCase({ tcId: '${tcId}', name: '${이름}', platforms: ['android'], precondition: [], params: null, expected: null });`;
const 프로시저글 = `import { defineCase, defineProcedure, test, verify } from '@platform/kit';
${케이스선언('가', 'MDA-1')}
${케이스선언('나', 'MDA-2')}
${케이스선언('다', 'MDA-3')}
export const procedure = defineProcedure({ procId: 'MDA-TP-1', name: '흐름', platforms: ['android'], precondition: [], cases: [가, 나, 다] });
test(procedure, async () => {});
`;

describe('수정전정하기 · 먼저실행할케이스', () => {
  const 묶음: 테스트고침요청 = {
    issues: [{ issueKey: 'MDQ-1', from: 'TEST_FIX', note: '' }],
    cases: [
      { runId: 7, tcId: 'MDA-1', env: 'qa', issueKey: 'MDQ-1', reqIds: [] },
      { runId: 7, tcId: 'MDA-2', env: 'qa', issueKey: 'MDQ-1', reqIds: [] },
    ],
    note: '',
  };

  it('앱 Issue Bunker 묶음은 케이스마다 정하고, 바로 수정할 케이스는 수정 전 실행에서 뺀다', () => {
    const 폴더 = 새폴더();
    자료쓰기(폴더, 7, 'MDA-1', JSON.stringify(자료()));
    const 읽은파일: string[] = [];
    const 정함 = 수정전정하기(묶음, 폴더, true, (f) => {
      읽은파일.push(f);
      return 기준;
    });
    expect(정함.cases.map((x) => [x.tcId, x.먼저])).toEqual([['MDA-1', null], ['MDA-2', '정식 실행 Fail 자료가 없음']]);
    expect(읽은파일).toEqual(['mda/MDA-1.spec.ts']);
    expect(먼저실행할케이스(정함)).toEqual(['MDA-2']);
  });

  it('바로 수정하는 케이스가 정식 실행에서 시작 상태 확인으로 Fail 했으면 같은 프로시저의 뒤 케이스를 막힌 케이스로 적는다', () => {
    const 폴더 = 새폴더();
    const 막힘자료 = 자료({ file: 'mda/MDA-TP-1.spec.ts', caseSha256: 글지문(프로시저글), error: null, assertion: { statement: '로그인 상태', expected: true, actual: false, blocker: true } });
    자료쓰기(폴더, 7, 'MDA-1', JSON.stringify(막힘자료));
    자료쓰기(폴더, 7, 'MDA-2', JSON.stringify({ ...막힘자료, assertion: { ...막힘자료.assertion, blocker: undefined } }));
    const 정함 = 수정전정하기(묶음, 폴더, true, () => 프로시저글);
    expect(정함.cases.map((x) => [x.tcId, x.먼저, x.뒤막힘])).toEqual([['MDA-1', null, ['MDA-2', 'MDA-3']], ['MDA-2', null, undefined]]);
  });

  it('Issue Bunker 묶음은 네 종류 모두 고장 내 보기를 생략해도 되는 확인 문장을 싣는다. 수정 전 실행 여부는 앱만 정한다', () => {
    const 폴더 = 새폴더();
    자료쓰기(폴더, 7, 'MDA-1', JSON.stringify(자료({ caseSha256: 글지문(확인글) })));
    expect(수정전정하기(묶음, 폴더, false, () => 확인글).cases.map((x) => [x.tcId, x.먼저, x.생략])).toEqual([['MDA-1', undefined, '이름'], ['MDA-2', undefined, undefined]]);
    expect(수정전정하기(묶음, 폴더, true, () => 확인글).cases.map((x) => [x.tcId, x.먼저, x.생략])).toEqual([['MDA-1', null, '이름'], ['MDA-2', '정식 실행 Fail 자료가 없음', undefined]]);
  });

  it('앱이 아니면 맡은 케이스를 모두 실행하고, Issue Bunker 묶음이 아니면 그대로 둔다', () => {
    const 폴더 = 새폴더();
    자료쓰기(폴더, 7, 'MDA-1', JSON.stringify(자료()));
    expect(수정전정하기(묶음, 폴더, false, () => 기준)).toEqual(묶음);
    const 남은Fail: 테스트고침요청 = { held: true, cases: [{ tcId: 'MDA-1', env: '', reason: '보류' }], note: '' };
    expect(수정전정하기(남은Fail, 폴더, true, () => 기준)).toBe(남은Fail);
    expect(먼저실행할케이스(묶음)).toEqual(['MDA-1', 'MDA-2']);
    expect(먼저실행할케이스(undefined)).toBeUndefined();
  });
});
