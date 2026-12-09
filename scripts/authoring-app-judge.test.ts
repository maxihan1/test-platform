// 기획서 비교 기록 대조 — 문구 뽑기 · 마지막 화면 글 · 같음 · 다름 · 확인 못 함 · 비교 표 검사 · 명령
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PrdItem } from '@platform/kit/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type 맞대기재료, 맞대기검사 } from './authoring-app-compare.js';
import type { 앱배운줄 } from './authoring-app-learned.js';
import { 기록대조, 기획서문구들, 대조틀림, 마지막화면글, 실행, 항목대조 } from './authoring-app-judge.js';
import type { 해본기록 } from './authoring-app-try.js';

const 탭 = 'npx appium-cli -s=probe tap ~가입';
const 읽기 = 'npx appium-cli -s=probe find --regex "."';
const 기록 = (출력: string, 더: Partial<해본기록> = {}): 해본기록 => ({
  이름: 'x', 시작: '', 끝: '', 앞화면: null, 뒤화면: null, 해봄: true,
  명령: [{ 줄: 탭, 코드: 0, 출력: 'Ran: …' }, { 줄: 읽기, 코드: 0, 출력 }], ...더,
});
const 화면 = (...글: string[]) => 글.map((g, i) => `TextView text=${JSON.stringify(g)} [0,0][1,1] [ref=e${String(i + 1)}]`).join('\n');
const 항목 = (reqId: string, text: string): PrdItem => ({ reqId, feature: '가입', text, basis: [{ from: '기획서', quote: text }], status: 'CONFIRMED' });

describe('기획서문구들', () => {
  it('곧은 · 굽은 따옴표와 낫표 안의 문구를 뽑는다', () => {
    expect(기획서문구들('“게시” · "취소" 와 「삭제」 창이 뜬다')).toEqual(['게시', '취소', '삭제']); // words-ok
    expect(기획서문구들('글은 500자까지다')).toEqual([]);
    expect(기획서문구들('“확정”을 누르면 요청을 수락한다')).toEqual([]);
    expect(기획서문구들('“미디어 캐시 지우기”를 누르면 토스트 “미디어 캐시 지워짐”이 뜬다 · 이름에 "abc" 를 입력하면')).toEqual(['미디어 캐시 지워짐']);
  });
});

describe('마지막화면글', () => {
  it('마지막 디바이스 동작 뒤 읽은 글 · 설명 · 토스트를 모으고, 결과를 못 본 기록은 null', () => {
    const r = 기록(`${화면('가입')}\nImageButton desc="모두 지우기" [0,0][1,1]\nToast: 「저장했습니다」`); // words-ok
    expect(마지막화면글(r)).toEqual(['가입', '모두 지우기', '저장했습니다']);
    expect(마지막화면글({ ...r, 명령: [r.명령[1]!, r.명령[0]!] })).toBeNull();
    expect(마지막화면글({ ...r, 멈춤: 2 })).toBeNull();
    expect(마지막화면글(기록(화면('따옴표 "안" 글')))).toEqual(['따옴표 "안" 글']);
    expect(마지막화면글({ ...r, 명령: [...r.명령, { 줄: `echo 'text="가짜"'`, 코드: 0, 출력: 'text="가짜"' }] })).not.toContain('가짜');
  });
});

describe('기록대조', () => {
  it('문구가 다 있으면 같음 — 띄어쓰기 · 구두점만 다른 것과 자리 표시는 같다', () => {
    expect(기록대조(['게시', '취소'], ['게시', '취소', '미디어'])).toEqual({ 판정: '같음' });
    expect(기록대조(['입력하지 않았습니다.그대로 포스트 하시겠습니까?'], ['입력하지 않았습니다. 그대로 포스트 하시겠습니까'])).toEqual({ 판정: '같음' });
    expect(기록대조(['이미지 n개에 대체 텍스트를 입력하지 않았습니다.'], ['이미지 2개에 대체 텍스트를 입력하지 않았습니다.'])).toEqual({ 판정: '같음' });
    expect(기록대조(['%d분 전', '<이름> 님'], ['5분 전', '민준 님'])).toEqual({ 판정: '같음' });
  });
  it('같은 자리(80% 이상 겹치는 글)가 다르면 다름 — 화면 값을 남긴다', () => {
    expect(기록대조(['이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요.'], ['이 사용자 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요.', '가입'])).toEqual({
      판정: '다름', 화면: [{ 기획서: '이 사용자명은 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요.', 화면: '이 사용자 이미 사용 중입니다. 다른 것을 시도하거나 다른 서버를 선택하세요.' }],
    });
  });
  it('명령 줄이나 동작 전 화면에 있던 문구는 조건 문구라 마지막 화면에 없어도 판정에서 뺀다', () => {
    expect(기록대조(['보내기', '전송했습니다'], ['전송했습니다'], ['npx appium-cli -s=probe tap ~보내기'])).toEqual({ 판정: '같음' });
    expect(기록대조(['게시', '대체 텍스트가 없습니다'], ['대체 텍스트가 없습니다', '취소'], ['게시'])).toEqual({ 판정: '같음' });
    expect(기록대조(['게시'], ['다른 화면'], ['게시'])).toEqual({ 판정: '확인 못 함' });
  });
  it('대상이 없거나 덜 닮았으면(조건을 못 만든 기록) 확인 못 함', () => {
    expect(기록대조(['즐겨찾기 실행 취소'], ['즐겨찾기 보기', '부스트'])).toEqual({ 판정: '확인 못 함' });
    expect(기록대조(['게시', '취소'], ['게시'])).toEqual({ 판정: '확인 못 함' });
  });
});

describe('항목대조', () => {
  const 같음기록 = { 이름: '20261209000000000-가입.json', 기록: 기록(화면('가입')) };
  const 다름기록 = { 이름: '20261209000000001-가입2.json', 기록: 기록(화면('가입하기 완료')) };
  it('문구 없는 항목은 문구 없음, 다름이 하나라도 있으면 다름, 아니면 같음', () => {
    expect(항목대조('가입하면 홈으로 간다', [같음기록])).toEqual({ 판정: '문구 없음' });
    expect(항목대조('"가입하기 완룡" 버튼', [같음기록, 다름기록])).toEqual({ 판정: '다름', 근거: { 기록: 다름기록.이름, 판정: '다름', 화면: [{ 기획서: '가입하기 완룡', 화면: '가입하기 완료' }] } });
    expect(항목대조('"가입" 버튼', [같음기록])).toEqual({ 판정: '같음', 근거: { 기록: 같음기록.이름, 판정: '같음' } });
    expect(항목대조('"가입" 버튼', [{ 이름: 'y.json', 기록: null }])).toEqual({ 판정: '확인 못 함' });
  });
  it('여러 기록이면 시각이 가장 늦은 판정 기록이 정한다 — 다시 해 본 기록이 앞 실패를 덮는다', () => {
    const 다시 = { 이름: '20261209000000002-가입3.json', 기록: 기록(화면('가입하기 완룡')) };
    expect(항목대조('"가입하기 완룡" 버튼', [다시, 다름기록])).toEqual({ 판정: '같음', 근거: { 기록: 다시.이름, 판정: '같음' } });
  });
});

const 이름 = '20261209000000000-가입.json';
const 재료 = (더: Partial<맞대기재료>): 맞대기재료 => ({ 표: { 항목: [], 앱에만: [] }, 줄들: [], 빌드: '59', 결과: null, 지금판: [항목('MDA-REQ-089', '"이 사용자명은 이미 사용 중입니다." 안내가 뜬다')], 이번: new Set([이름]), 범위: {}, 기록읽기: () => 기록(화면('이 사용자 이미 사용 중입니다.')), ...더 });
const 다름근거 = { 기록: 이름, 판정: '다름' as const, 화면: [{ 기획서: '이 사용자명은 이미 사용 중입니다.', 화면: '이 사용자 이미 사용 중입니다.' }] };

describe('비교 표 검사 — 대조틀림', () => {
  it('AI 가 근거 없이 적은 같음 · 다름은 막는다', () => {
    expect(맞대기검사(재료({ 표: { 항목: [{ 요구: 'MDA-REQ-089', 갈래: '다름', 배운줄: [], 해본것: [이름] }], 앱에만: [] } }))).toEqual([expect.stringMatching(/판정 명령/)]);
  });
  it('기록 대조로 다름인데 기획서에만으로 두면 판정 명령을 부르라고 막는다', () => {
    expect(맞대기검사(재료({ 표: { 항목: [{ 요구: 'MDA-REQ-089', 갈래: '기획서에만', 배운줄: [], 해본것: [이름] }], 앱에만: [] } }))).toEqual([expect.stringMatching(/기록 대조로 다름/)]);
  });
  it('도구가 적은 대조 근거와 갈래가 기록과 맞으면 지난다', () => {
    expect(맞대기검사(재료({ 표: { 항목: [{ 요구: 'MDA-REQ-089', 갈래: '다름', 배운줄: [], 해본것: [이름], 대조: 다름근거 }], 앱에만: [] } }))).toEqual([]);
  });
  it('확인 줄로 같음인데 기록이 다름이면 다름으로 둔다(근거 둘)', () => {
    const 줄: 앱배운줄 = { kind: 'SIGNAL', key: 'signal:중복', name: '중복', screen: 'app:.A/가입', learned: { text: '중복 안내', belief: 'CONFIRMED', seen: 2, build: '59' } };
    const x = { 요구: 'MDA-REQ-089', 배운줄: ['signal:중복'], 해본것: [이름] };
    expect(대조틀림({ ...x, 갈래: '같음', 대조: 다름근거 }, 재료({}).지금판[0]!.text, 재료({}))).toEqual([expect.stringMatching(/다름으로 둔다/)]);
    expect(맞대기검사(재료({ 줄들: [줄], 표: { 항목: [{ ...x, 갈래: '다름', 대조: 다름근거 }], 앱에만: [] } }))).toEqual([]);
  });
  it('기록을 다시 읽어 판정이 바뀌었으면 막는다', () => {
    expect(맞대기검사(재료({ 기록읽기: () => 기록(화면('이 사용자명은 이미 사용 중입니다.')), 표: { 항목: [{ 요구: 'MDA-REQ-089', 갈래: '다름', 배운줄: [], 해본것: [이름], 대조: 다름근거 }], 앱에만: [] } }))).toEqual([expect.stringMatching(/기록과 안 맞는다/)]);
  });
});

describe('명령', () => {
  let 자료 = '';
  beforeEach(() => {
    자료 = mkdtempSync(join(tmpdir(), 'app-judge-'));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(자료, { recursive: true, force: true });
  });
  it('표의 갈래 · 대조 칸을 기록 대조대로 고쳐 쓰고 검사가 지난다', () => {
    mkdirSync(join(자료, 'app-try'));
    writeFileSync(join(자료, 'app-try', 이름), JSON.stringify(기록(화면('이 사용자 이미 사용 중입니다.'))));
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [항목('MDA-REQ-089', '"이 사용자명은 이미 사용 중입니다." 안내가 뜬다')] }));
    writeFileSync(join(자료, 'app-compare.json'), JSON.stringify({ 항목: [{ 요구: 'MDA-REQ-089', 갈래: '기획서에만', 해본것: [이름] }], 앱에만: [] }));
    expect(실행([자료, 'MDA'])).toBe(0);
    const 표 = JSON.parse(readFileSync(join(자료, 'app-compare.json'), 'utf8')) as { 항목: { 갈래: string; 대조: unknown }[] };
    expect(표.항목[0]).toMatchObject({ 갈래: '다름', 대조: 다름근거 });
    expect(실행([자료])).toBe(2);
  });
});
