// 옮긴 직후 대조 검사 — 자식의 prd:ledger 가 업로드와 같은 판정으로 잃은 것을 자르지 않고 찍고, 설계 잃음만 막는다
import { describe, expect, it } from 'vitest';

import { 설계하기 } from './authoring-design.js';
import type { 옮긴것 } from './authoring-prd.js';
import { 옮긴직후대조 } from './authoring-prd-check.js';

const 항목 = (text: string, ref: string) => ({ feature: '회원가입', text, basis: [{ from: '기획서.docx', ref, quote: text }], status: 'CONFIRMED' as const });
const 옮김 = (items: 옮긴것['items']): 옮긴것 => ({ items, removed: [], notRequirements: [], 버림: [] });
const 원문 = '비밀번호는 영문·숫자 조합 8~16자로 입력하고, 형식에 맞지 않으면 안내 문구를 보여 준다';
const 원장 = { 항목: [{ 번호: 'REQ-MEM-002', 자료: '기획서.docx', 설계: 설계하기(원문) }, { 번호: 'REQ-MEM-003', 자료: '기획서.docx' }], 빠진자료: [] };

describe('옮긴직후대조', () => {
  it('설계 잃음과 빠짐을 한 줄씩 다 찍고, 설계 잃음이 있으면 막는다', () => {
    expect(옮긴직후대조(원장, 옮김([항목('비밀번호는 8자 이상이다', 'REQ-MEM-002')]))).toEqual({
      줄: [
        '옮기기 대조: 요구 2 중 빠짐 1 · 요구 아님 0 · 설계 잃음 2',
        '⚠️ 설계 잃음 2건 — 업로드가 거절한다. 항목 문장에 원본의 숫자 · 조건을 그대로 되살리고 다시 돌려라',
        '  REQ-MEM-002 경계 \u300c8~16자\u300d',
        '  REQ-MEM-002 예외 동등 분할 \u300c형식에 맞지\u300d',
        '⚠️ 옮기기 빠짐 1건 — 그 번호를 근거로 단 항목도 요구 아님도 없다',
        '  REQ-MEM-003',
      ],
      막힘: true,
    });
  });

  it('잃은 것이 없으면 막지 않고, 원장에 못 넣은 자료는 대조하지 않았다고 적는다', () => {
    const 옮긴 = 옮김([항목('비밀번호는 영문·숫자 조합 8~16자이고 형식에 맞지 않으면 안내 문구를 보인다', 'REQ-MEM-002'), 항목('이메일은 필수다', 'REQ-MEM-003')]);
    expect(옮긴직후대조({ ...원장, 빠진자료: ['화면.pdf'] }, 옮긴)).toEqual({
      줄: ['옮기기 대조: 요구 2 중 빠짐 0 · 요구 아님 0 · 설계 잃음 0', '⚠️ 원장에 못 넣은 자료는 대조하지 않았다 — 화면.pdf'],
      막힘: false,
    });
  });

  it('원본 원장 사본이 없으면(옮기지 않는 작성 · 화면만) 아무것도 찍지 않는다', () => {
    expect(옮긴직후대조(undefined, 옮김([항목('이메일은 필수다', 'REQ-MEM-003')]))).toEqual({ 줄: [], 막힘: false });
  });
});
