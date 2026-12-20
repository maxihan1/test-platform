// 일반 회원 N 으로 회차가 다 Fail 한 웹 결과를 가르고 판정에서 빼는 함수 검사 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다" · AHI-F2-09)
import { describe, expect, it } from 'vitest';

import { type 돌린판, 파일상태보기 } from './authoring-gate3.js';
import { 빨강줄들 } from './authoring-run3.js';
import { Fail기록말 } from './authoring-run3-plan.js';
import { 이번웹줄들 } from './authoring-run3-web-fail.js';
import { 계정Fail, 계정Fail있음, 계정차이말, 판계정 } from './authoring-web-account-diff.js';
import { 두곳나누기 } from './authoring-web-accounts.js';

const 판 = (덧: Partial<돌린판> = {}): 돌린판 => ({ 기록: 'gate3-part-login-1~계정2.json', 시작: 100, 느림: true, 끝: false, 상태들: ['unexpected'], 시간들: [10], 오류: '요소 없음: 팔로우 목록', ...덧 });
const 원래 = (덧: Partial<돌린판> = {}) => 판({ 기록: 'gate3-part-login-2.json', 시작: 200, 상태들: ['expected'], 오류: null, ...덧 });
const 표찾기 = (표: Record<string, 돌린판[]>) => (파일: string, 기기: string) => 표[`${파일}|${기기}`];

describe('계정 Fail 가르기', () => {
  it('일반 회원 N 기록에서 회차가 다 Fail 인 결과만 계정 Fail 이다. 일부만 Fail · 원래 계정 · 건너뜀 · 회차 없음은 아니다', () => {
    expect([판(), 판({ 기록: 'gate3-final-3-mobile~계정3.json' }), 원래()].map(판계정)).toEqual([2, 3, 1]);
    expect(계정Fail(판())).toBe(true);
    expect(계정Fail(판({ 상태들: ['unexpected', 'expected', 'unexpected'] }))).toBe(false);
    expect(계정Fail(판({ 기록: 'gate3-part-login-1.json' }))).toBe(false);
    expect(계정Fail(판({ 상태들: ['skipped'] }))).toBe(false);
    expect(계정Fail(판({ 상태들: [] }))).toBe(false);
    expect([계정Fail있음([원래(), 판()]), 계정Fail있음([원래()]), 계정Fail있음(undefined)]).toEqual([true, false, false]);
  });
});

describe('계정 Fail 결과는 판정에 넣지 않는다', () => {
  it('파일상태보기: 그 결과만 있으면 아직 실행하지 않은 파일이고, 회차 일부만 Fail 한 결과는 그대로 센다', () => {
    expect(파일상태보기([판()], 0)).toMatchObject({ 있음: false, 새것: false, 느린판: false });
    expect(파일상태보기([판({ 기록: 'gate3-final-1~계정2.json', 끝: true })], 0)).toMatchObject({ 끝판: null, 끝느린회차: 0, 끝실패: 0 });
    expect(파일상태보기([판({ 기록: 'gate3-final-1~계정2.json', 끝: true, 상태들: ['unexpected', 'expected', 'expected'] })], 0)).toMatchObject({ 끝느린회차: 3, 끝느린빨강: true });
  });

  it('빨강 줄은 계정 Fail 결과를 싣지 않고, 일반 회원 N 으로 일부만 Fail 한 줄에는 그 계정을 적는다', () => {
    const 찾기 = 표찾기({
      'A|desktop': [판()],
      'B|desktop': [판({ 상태들: ['unexpected', 'expected'], 오류: '시간 초과' })],
      'C|mobile': [판({ 기록: 'gate3-part-login-1-mobile.json', 오류: '검증 실패: 제목' })],
    });
    expect(빨강줄들({ A: 0, B: 0, C: 0 }, 찾기, ['desktop', 'mobile'], '/없음')).toEqual(['- B (PC · 일반 회원 2 · 1/2): 시간 초과', '- C (휴대폰 1/1): 검증 실패: 제목']);
  });

  it('Fail 누적 줄과 Fail 기록 안내도 계정 Fail 결과를 빼고 본다', () => {
    const 찾기 = 표찾기({ 'A|desktop': [판()], 'B|desktop': [원래({ 기록: 'gate3-part-login-1.json', 시작: 100 })] });
    const 회수 = new Map([['gate3-part-login-1~계정2.json', 1], ['gate3-part-login-1.json', 1]]);
    expect(이번웹줄들(['A', 'B'], 찾기, ['desktop'], 회수, { A: 0, B: 0 }, 5)).toEqual([{ 파일: 'B', tcId: null, 수정: 0, 오류: null, 실행: 5 }]);
    const 판들 = new Map([['A\0desktop', [판()]], ['B\0desktop', [판({ 기록: 'gate3-part-login-1.json' })]]]);
    expect(Fail기록말(판들, ['A\0desktop', 'B\0desktop'], 0, '/art')?.split('\n').slice(1)).toEqual(['- /art/playwright/gate3-part-login-1']);
  });

  it('두 곳 나누기: 계정 Fail 이 있던 파일은 첫 곳 앞에 넣고 나머지를 나눈다', () => {
    expect(두곳나누기(['a', 'b', 'c'], () => 1, (f) => f === 'c')).toEqual([['c', 'b'], ['a']]);
    expect(두곳나누기(['a', 'b'], () => 1, () => true)).toEqual([['a', 'b'], []]);
  });
});

describe('계정차이말', () => {
  it('원래 계정으로 Pass 면 계정 차이, 아직 원래 계정으로 실행하지 않았으면 확인 전이다. 원래 계정으로도 Fail 이거나 수정 전 결과면 싣지 않는다', () => {
    const 찾기 = 표찾기({
      'A|desktop': [판(), 원래()],
      'B|mobile': [판({ 기록: 'gate3-final-1-mobile~계정3.json', 오류: '알림 0건' })],
      'C|desktop': [판(), 원래({ 상태들: ['unexpected'], 오류: '요소 없음' })],
      'D|desktop': [판({ 시작: 50 }), 원래()],
      'E|desktop': [원래()],
    });
    expect(계정차이말({ A: 0, B: 0, C: 0, D: 80, E: 0 }, 찾기, ['desktop', 'mobile'])).toEqual({
      말들: [
        '계정 차이 1건. 일반 회원 N 으로는 회차가 다 Fail 하고 원래 계정으로는 Pass 한다. 그 계정에 데이터가 없어서 난 Fail 로 보고 케이스를 수정하지 않는다. 결과 요약에 적는다\n- A (PC · 일반 회원 2): 요소 없음: 팔로우 목록',
        '원래 계정으로 다시 실행할 Fail 1건. 일반 회원 N 으로만 회차가 다 Fail 했다. 케이스를 수정하지 않고 같은 명령을 다시 부른다. 원래 계정으로 실행해 계정 차이인지 가른다\n- B (휴대폰 · 일반 회원 3): 알림 0건',
      ],
      확인전: 1,
    });
  });

  it('원래 계정 결과가 여럿이면 가장 늦은 결과로 가른다. Pass 뒤에 원래 계정으로 Fail 하면 계정 차이로 싣지 않는다', () => {
    const 찾기 = 표찾기({
      'A|desktop': [판(), 원래(), 원래({ 기록: 'gate3-part-login-3.json', 시작: 300, 상태들: ['unexpected'], 오류: '요소 없음' })],
      'B|desktop': [판(), 원래({ 상태들: ['unexpected'], 오류: '요소 없음' }), 원래({ 기록: 'gate3-part-login-3.json', 시작: 300 })],
    });
    expect(계정차이말({ A: 0, B: 0 }, 찾기, ['desktop'])).toEqual({
      말들: ['계정 차이 1건. 일반 회원 N 으로는 회차가 다 Fail 하고 원래 계정으로는 Pass 한다. 그 계정에 데이터가 없어서 난 Fail 로 보고 케이스를 수정하지 않는다. 결과 요약에 적는다\n- B (PC · 일반 회원 2): 요소 없음: 팔로우 목록'],
      확인전: 0,
    });
  });
});
