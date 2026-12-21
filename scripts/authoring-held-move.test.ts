// 보류 등록 명령이 케이스 파일과 목록 문서를 맞추는 순수 함수 검사 — held 달기 · 맨 뒤로 옮기기 · 첫 케이스 계정 칸 복사 · 절 줄 · 출처 칸
import { describe, expect, it } from 'vitest';

import { checkSource } from '../apps/admin/src/catalog/rules.js';
import { 구간, 선언, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { 보류글들 } from './authoring-held-apply.js';
import { 계정칸옮기기, 맨뒤로, 보류달기, 절맨뒤로, 출처쓰기 } from './authoring-held-move.js';

const 본문 =
  절차('글쓰기 화면을 연다') +
  구간('본문없음', '본문을 비운다') +
  절차('본문을 채운다') +
  구간('글자수초과', '본문에 501자를 넣는다') +
  절차('본문을 수정한다') +
  구간('게시확인', '게시를 누른다');
const 글 = 프로시저글(본문);

function 됨<T extends object>(r: T | { 사유: string }): T {
  if ('사유' in r) throw new Error(r.사유);
  return r;
}

const 위반 = (원문: string): string[] => checkSource('XQ-TP-001.spec.ts', 원문).violations.map((v) => `${v.rule} ${v.what}`);
const 차례 = (원문: string, 찾을: string[]): number[] => 찾을.map((x) => 원문.indexOf(x));

describe('보류달기 — 그 케이스 선언에 held 한 줄', () => {
  it('없으면 name 다음 줄에 단다. 다른 케이스 · 다른 줄은 그대로다', () => {
    const r = 됨(보류달기(글, 'XQ-FN-102', '보류 — 다른 앱 로그인 — 웹 승인'));
    expect(보류글들(r.글)).toEqual(new Map([['XQ-FN-102', '보류 — 다른 앱 로그인 — 웹 승인']]));
    expect(r.글).toContain("  name: '글자수초과',\n  held: '보류 — 다른 앱 로그인 — 웹 승인',\n  platforms");
    expect(r.글.replace("  held: '보류 — 다른 앱 로그인 — 웹 승인',\n", '')).toBe(글);
  });

  it('있으면 글만 변경하고, 같으면 그대로 둔다', () => {
    const 단 = 됨(보류달기(글, 'XQ-FN-102', '보류 — 남은 Fail(검증 실패: 버튼)')).글;
    const 바꾼 = 됨(보류달기(단, 'XQ-FN-102', '보류 — 남은 Fail(검증 실패: 글자)')).글;
    expect(보류글들(바꾼).get('XQ-FN-102')).toBe('보류 — 남은 Fail(검증 실패: 글자)');
    expect(바꾼.split('\n')).toHaveLength(단.split('\n').length);
    expect(됨(보류달기(바꾼, 'XQ-FN-102', '보류 — 남은 Fail(검증 실패: 글자)')).글).toBe(바꾼);
  });

  it('작은따옴표가 든 사유도 문법 오류를 만들지 않는다', () => {
    const r = 됨(보류달기(글, 'XQ-FN-101', "보류 — 남은 Fail(검증 실패: '확인' 버튼)"));
    expect(보류글들(r.글).get('XQ-FN-101')).toBe("보류 — 남은 Fail(검증 실패: '확인' 버튼)");
  });

  it('번호가 없으면 사유를 준다', () => {
    expect(보류달기(글, 'XQ-FN-999', '보류 — 끊김: GET /')).toHaveProperty('사유');
  });
});

describe('맨뒤로 — cases · test.case 차례를 같이 옮기고 준비 절차는 그 자리에 둔다', () => {
  it('가운데 케이스 — 앞 준비 절차는 다음 케이스 앞에 남는다', () => {
    const r = 됨(맨뒤로(글, 'XQ-FN-102'));
    expect(r.첫케이스).toBeNull();
    expect(r.글).toContain('cases: [본문없음, 게시확인, 글자수초과]');
    const [채운다, 수정한다, 게시, 초과] = 차례(r.글, ['본문을 채운다', '본문을 수정한다', 'test.case(게시확인', 'test.case(글자수초과']);
    expect(채운다).toBeLessThan(수정한다);
    expect(수정한다).toBeLessThan(게시!);
    expect(게시).toBeLessThan(초과!);
    expect(위반(r.글)).toEqual([]);
  });

  it('첫 케이스 — 공통 준비는 그대로고 새 첫 케이스 번호를 알려 준다', () => {
    const r = 됨(맨뒤로(글, 'XQ-FN-101'));
    expect(r.첫케이스).toEqual({ 옛: 'XQ-FN-101', 새: 'XQ-FN-102' });
    expect(r.글).toContain('cases: [글자수초과, 게시확인, 본문없음]');
    expect(r.글.indexOf('글쓰기 화면을 연다')).toBeLessThan(r.글.indexOf('test.case(글자수초과'));
    expect(위반(r.글)).toEqual([]);
  });

  it('이미 맨 뒤면 글이 그대로다', () => {
    const r = 됨(맨뒤로(글, 'XQ-FN-103'));
    expect(r).toEqual({ 글, 첫케이스: null });
  });

  it('프로시저 파일이 아니면 그대로다', () => {
    const 하나 = `import { defineCase, test } from '@platform/kit';\n\n${선언('본문없음', 'XQ-FN-101')}\ntest(본문없음, async () => {});\n`;
    expect(됨(맨뒤로(하나, 'XQ-FN-101'))).toEqual({ 글: 하나, 첫케이스: null });
  });
});

const 아이디 = "    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),";
const 비번 = "    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),";
const 둘째 = "    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),";
const 새비번 = "    newPassword: z.string().describe('새 비밀번호').optional().meta({ secret: true }),";
const 본문칸 = "    본문: z.string().describe('넣을 글').default('가'),";

function 칸선언(이름: string, tcId: string, 칸들: string[] | null): string {
  const params = 칸들 === null ? 'null' : `z.object({${칸들.length === 0 ? '' : `\n${칸들.join('\n')}\n  `}})`;
  return `const ${이름} = defineCase({\n  tcId: '${tcId}',\n  name: '${이름}',\n  platforms: ['android'],\n  precondition: [],\n  params: ${params},\n  expected: null,\n});\n`;
}

const 계정글 = (첫: string[], 둘: string[] | null): string =>
  프로시저글(구간('본문없음', '비운다') + 구간('글자수초과', '넣는다'), {
    가져오기: "import { z } from 'zod';",
    선언들: 칸선언('본문없음', 'XQ-FN-101', 첫) + 칸선언('글자수초과', 'XQ-FN-102', 둘),
    cases: '[본문없음, 글자수초과]',
  });

describe('계정칸옮기기 — 첫 케이스의 계정 칸을 새 첫 케이스에 글자 그대로', () => {
  it('빈 z.object 에 아이디 · 비밀번호 · 꼬리표 계정 칸을 옮기고 그 밖 칸은 남긴다', () => {
    const r = 됨(계정칸옮기기(계정글([아이디, 비번, 둘째, 새비번, 본문칸], []), 'XQ-FN-101', 'XQ-FN-102'));
    expect(r.옮긴).toEqual(['loginId', 'loginPassword', 'user2Id']);
    expect(r.남긴).toEqual(['newPassword', '본문']);
    expect(r.다른).toEqual([]);
    const 받은 = r.글.slice(r.글.indexOf("tcId: 'XQ-FN-102'"));
    for (const 줄 of [아이디, 비번, 둘째]) expect(받은).toContain(줄.trim());
    expect(받은.slice(0, 받은.indexOf('});'))).not.toContain('newPassword');
    expect(위반(r.글)).toEqual([]);
  });

  it('params 가 null 이면 z.object 로 만들어 넣는다', () => {
    const r = 됨(계정칸옮기기(계정글([아이디, 비번], null), 'XQ-FN-101', 'XQ-FN-102'));
    expect(r.옮긴).toEqual(['loginId', 'loginPassword']);
    const 받은 = r.글.slice(r.글.indexOf("tcId: 'XQ-FN-102'"));
    expect(받은).toContain(`params: z.object({\n${아이디}\n${비번}\n  }),`);
  });

  it('같은 이름 칸이 있으면 두고, 글이 다르면 다른 에 적는다', () => {
    const 다른아이디 = "    loginId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),";
    const 같음 = 됨(계정칸옮기기(계정글([아이디, 비번], [아이디]), 'XQ-FN-101', 'XQ-FN-102'));
    expect(같음.옮긴).toEqual(['loginPassword']);
    expect(같음.다른).toEqual([]);
    expect(같음.글.split(아이디.trim())).toHaveLength(3);
    const 다름 = 됨(계정칸옮기기(계정글([아이디, 비번], [다른아이디]), 'XQ-FN-101', 'XQ-FN-102'));
    expect(다름.옮긴).toEqual(['loginPassword']);
    expect(다름.다른).toEqual(['loginId']);
  });

  it('계정 칸이 없으면 글이 그대로다', () => {
    const 원 = 계정글([본문칸], []);
    expect(됨(계정칸옮기기(원, 'XQ-FN-101', 'XQ-FN-102'))).toEqual({ 글: 원, 옮긴: [], 다른: [], 남긴: ['본문'] });
  });
});

const 표 = `# XQ

## 요구사항

| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |
|------|----|------|------|------|------|------|------|----------|
| 1 | 정상 |  | 로그인 | 연다 | 보인다 | XQ-REQ-001 | XQ-FN-101 | 2026-12-19 |
| 2 | 정상 |  | 로그인 | 넣는다 | 막힌다 | XQ-REQ-002 · 보류 — 옛 사유 (해 본 것: 없음) | \`XQ-FN-102\` | 2026-12-19 |
| 3 | 정상 |  | 로그인 | 게시 | 올라간다 | XQ-REQ-003 | XQ-FN-103 | 2026-12-19 |

## 테스트 프로시저

| 프로시저 | 흐름 | 케이스 |
|---|---|---|
| XQ-TP-001 | 글쓰기 | XQ-FN-101 → XQ-FN-102 → XQ-FN-103 |
`;

describe('목록 문서 — 절 줄과 출처 칸', () => {
  it('절맨뒤로 — 그 번호를 케이스 칸 끝으로', () => {
    expect(절맨뒤로(표, 'XQ-FN-101')).toContain('| XQ-TP-001 | 글쓰기 | XQ-FN-102 → XQ-FN-103 → XQ-FN-101 |');
    expect(절맨뒤로(표, 'XQ-FN-103')).toBe(표);
    expect(절맨뒤로(표, 'XQ-FN-999')).toBe(표);
    const 가운뎃점 = 표.replace('XQ-FN-101 → XQ-FN-102 → XQ-FN-103', 'XQ-FN-101 · XQ-FN-102 · XQ-FN-103');
    expect(절맨뒤로(가운뎃점, 'XQ-FN-101')).toContain('| XQ-TP-001 | 글쓰기 | XQ-FN-102 · XQ-FN-103 · XQ-FN-101 |');
  });

  it('출처쓰기 — 보류 표시가 없으면 끝에 붙이고 있으면 그 자리부터 새 글로 쓴다', () => {
    const 첫 = 출처쓰기(표, 'XQ-FN-101', '보류 — 다른 앱 로그인 (찾아본 것: 가이드 · 해 본 것: 20261219000000000-로그인.json)');
    expect(첫).toContain('| XQ-REQ-001 · 보류 — 다른 앱 로그인 (찾아본 것: 가이드 · 해 본 것: 20261219000000000-로그인.json) | XQ-FN-101 |');
    const 둘 = 출처쓰기(표, 'XQ-FN-102', '보류 — 새 사유');
    expect(둘).toContain('| XQ-REQ-002 · 보류 — 새 사유 | `XQ-FN-102` |');
    expect(출처쓰기(표, 'XQ-FN-102', '보류 — a | b')).toContain('보류 — a \\| b |');
    expect(출처쓰기(표, 'XQ-FN-999', '보류 — x')).toBe(표);
  });
});
