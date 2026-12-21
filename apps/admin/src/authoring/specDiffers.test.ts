// 작성 끝내기 result.specDiffers 형식 검사 — 어느 끝내기에 실을 수 있나 · 저장된 result 다시 읽기
import { describe, expect, it } from 'vitest';

import { 끝내기다름맞나, 다름건수상한, 다름모양검사, 다름문장상한, 다름요구상한, 다름화면상한, 진행다름, 진행다름모양검사, 행다름 } from './specDiffers.js';

const 줄 = { tcId: 'MDA-FN-001', statement: '검증 실패: 닉네임은 20자까지 (기대 20 · 화면 21)' };

describe('다름모양검사', () => {
  it('tcId · statement 두 필드만 받고, 같은 tcId 두 줄 · 빈 문장 · 상한 넘김 · 틀린 tcId 는 틀린 것이다', () => {
    expect(다름모양검사([줄])).toEqual([줄]);
    expect(다름모양검사([])).toEqual([]);
    expect(다름모양검사([줄, 줄])).toBeNull();
    expect(다름모양검사([{ ...줄, reqs: [] }])).toBeNull();
    expect(다름모양검사([{ ...줄, statement: ' ' }])).toBeNull();
    expect(다름모양검사([{ ...줄, statement: '가'.repeat(다름문장상한 + 1) }])).toBeNull();
    expect(다름모양검사([{ ...줄, tcId: 'mda-1' }])).toBeNull();
    expect(다름모양검사(Array.from({ length: 다름건수상한 + 1 }, (_, i) => ({ tcId: `MDA-FN-${String(i).padStart(3, '0')}`, statement: '가' })))).toBeNull();
    expect(다름모양검사('MDA-FN-001')).toBeNull();
  });

  it('Fail 순간 화면 글 screen 은 있어도 되고, 있으면 비지 않은 글이고 상한 안이어야 한다', () => {
    const 화면 = { ...줄, screen: '닉네임 · 21자까지 입력할 수 있어요 · 저장' };
    expect(다름모양검사([화면])).toEqual([화면]);
    expect(다름모양검사([{ ...줄, screen: ' ' }])).toBeNull();
    expect(다름모양검사([{ ...줄, screen: 3 }])).toBeNull();
    expect(다름모양검사([{ ...줄, screen: '가'.repeat(다름화면상한 + 1) }])).toBeNull();
    expect(행다름({ specDiffers: [화면] })).toEqual([화면]);
  });
});

describe('끝내기다름맞나', () => {
  it('안 실으면 늘 맞고, 실으면 작성 · 재작성의 DONE 이고 케이스 고치기가 아니고 그 애플리케이션 번호여야 한다', () => {
    expect(끝내기다름맞나('MERGE', 'DONE', {}, undefined)).toBe(true);
    expect(끝내기다름맞나('AUTHOR', 'DONE', {}, [줄], 'MDA')).toBe(true);
    expect(끝내기다름맞나('RERUN', 'DONE', {}, [줄])).toBe(true);
    expect(끝내기다름맞나('AUTHOR', 'FAILED', {}, [줄])).toBe(false);
    expect(끝내기다름맞나('MERGE', 'DONE', {}, [줄])).toBe(false);
    expect(끝내기다름맞나('RERUN', 'DONE', { edits: [{ tcId: 'MDA-FN-001' }] }, [줄])).toBe(false);
    expect(끝내기다름맞나('AUTHOR', 'DONE', {}, [줄], 'MTA')).toBe(false);
    expect(끝내기다름맞나('AUTHOR', 'DONE', {}, [줄, 줄])).toBe(false);
  });
});

describe('행다름', () => {
  it('저장된 result 의 목록을 읽고, 없거나 형식이 틀리면 빈 목록이다', () => {
    expect(행다름({ specDiffers: [줄] })).toEqual([줄]);
    expect(행다름({})).toEqual([]);
    expect(행다름(null)).toEqual([]);
    expect(행다름({ specDiffers: [{ tcId: 1 }] })).toEqual([]);
  });
});

describe('진행다름모양검사', () => {
  const 진행줄 = { ...줄, reqs: ['MDA-REQ-001'] };

  it('tcId · statement · reqs 세 필드를 받고 reqs 는 비어도 된다. 화면 글 · 모르는 필드 · 같은 tcId 두 줄 · 상한 넘김은 틀린 것이다', () => {
    expect(진행다름모양검사([진행줄])).toEqual([진행줄]);
    expect(진행다름모양검사([{ ...줄, reqs: [] }])).toEqual([{ ...줄, reqs: [] }]);
    expect(진행다름모양검사([줄])).toBeNull();
    expect(진행다름모양검사([{ ...진행줄, screen: '저장' }])).toBeNull();
    expect(진행다름모양검사([진행줄, 진행줄])).toBeNull();
    expect(진행다름모양검사([{ ...진행줄, reqs: [''] }])).toBeNull();
    expect(진행다름모양검사([{ ...진행줄, reqs: [1] }])).toBeNull();
    expect(진행다름모양검사([{ ...진행줄, reqs: Array.from({ length: 다름요구상한 + 1 }, (_, i) => `MDA-REQ-${String(i)}`) }])).toBeNull();
    expect(진행다름모양검사([{ ...진행줄, statement: '가'.repeat(다름문장상한 + 1) }])).toBeNull();
    expect(진행다름모양검사([{ ...진행줄, tcId: 'mda-1' }])).toBeNull();
  });

  it('저장된 progress 의 목록을 읽고, 없거나 형식이 틀리면 빈 목록이다', () => {
    expect(진행다름({ childRunning: true, specDiffers: [진행줄] })).toEqual([진행줄]);
    expect(진행다름({ childRunning: true })).toEqual([]);
    expect(진행다름(null)).toEqual([]);
    expect(진행다름({ specDiffers: [줄] })).toEqual([]);
  });
});
