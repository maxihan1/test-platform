// 요구사항 추적표 엑셀(prd/xlsx.ts)의 칸 · 미작성 바탕색 · 비밀번호 가림 · 실행 read 없을 때 빈 결과 칸을 본다
import ExcelJS from 'exceljs';
import type { Platform, PrdItem } from '@platform/kit';
import { describe, expect, it } from 'vitest';

import type { 덮는케이스 } from './trace.js';
import { 추적표만들기, type 추적표자료 } from './xlsx.js';

const 항목 = (reqId: string, text: string, status: PrdItem['status'] = 'CONFIRMED'): PrdItem => ({
  reqId,
  feature: '회원가입',
  text,
  basis: [{ from: '기획서.docx', quote: text }],
  status,
});

const 덮음 = (tcId: string, axis: string, techniques: string[] = []): 덮는케이스 => ({ tcId, axis, techniques, platforms: ['desktop'] });

const 자료 = (결과: 추적표자료['결과']): 추적표자료 => ({
  generatedAt: '2026-10-11T03:00:00.000Z',
  perf: { 'MKT-REQ-001': { targets: 2, verdict: 'FAIL', runId: 7 } },
  items: [항목('MKT-REQ-001', '비밀번호는 8자 이상 20자 이하다 — 예 Mkt!pass99'), 항목('MKT-REQ-003', '약관에 동의해야 가입된다', 'NEEDS_CHECK')],
  cases: {
    'MKT-REQ-001': [
      덮음('MKT-FN-001', '정상', ['동등 분할']),
      덮음('MKT-FN-002', '경계', ['경계값 분석']),
      덮음('MKT-FN-003', '예외', ['경계값 분석']),
      덮음('MKT-UI-001', 'UI'),
      덮음('MKT-GS-001', '미션'),
    ],
  },
  결과,
});

async function 읽기(파일: Buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(new Uint8Array(파일).buffer);
  const sheet = wb.getWorksheet('요구사항 추적표')!;
  const 줄 = (n: number) => (sheet.getRow(n).values as unknown[]).slice(2);
  return { sheet, 줄 };
}

describe('추적표만들기', () => {
  it('요구 한 줄에 케이스 수 · 번호 · 종류 · 기법 · 마지막 결과를 싣고 비밀번호를 가린다', async () => {
    const 결과표: Record<string, 'PASS' | 'FAIL'> = { 'MKT-FN-001:desktop': 'PASS', 'MKT-FN-002:desktop': 'FAIL', 'MKT-UI-001:desktop': 'PASS' };
    const { 줄 } = await 읽기(await 추적표만들기(자료((tc: string, p: Platform) => 결과표[`${tc}:${p}`]), ['Mkt!pass99']));
    expect(줄(4)).toEqual(['요구사항 번호', '기능 묶음', '요구사항 문장', '상태', '케이스 수', 'TC ID', '정상', '경계', '예외', 'UI', '미션', '설계 기법', '마지막 결과', '성능 목표']);
    expect(줄(5)).toEqual([
      'MKT-REQ-001',
      '회원가입',
      '비밀번호는 8자 이상 20자 이하다 — 예 ••••••',
      '확정',
      5,
      'MKT-FN-001\nMKT-FN-002\nMKT-FN-003\nMKT-GS-001\nMKT-UI-001',
      1,
      1,
      1,
      1,
      1,
      '경계값 분석 2 · 동등 분할 1',
      'Pass 2 · Fail 1 · Not tested 2',
      '2개 · Fail',
    ]);
  });

  it('못 읽은 케이스가 있으면 마지막 결과 칸에 Unread 건수를 붙인다', async () => {
    const 결과표: Record<string, 'PASS' | 'FAIL' | 'UNREAD'> = { 'MKT-FN-001:desktop': 'PASS', 'MKT-FN-002:desktop': 'UNREAD', 'MKT-UI-001:desktop': 'UNREAD' };
    const { 줄 } = await 읽기(await 추적표만들기(자료((tc: string, p: Platform) => 결과표[`${tc}:${p}`]), []));
    expect(줄(5)[12]).toBe('Pass 1 · Fail 0 · Not tested 2 · Unread 2');
  });

  it('케이스가 전부 못 읽음이면 미커버라 케이스 없는 줄과 같은 바탕을 칠하고 결과 칸에는 Unread 가 남는다', async () => {
    const { sheet, 줄 } = await 읽기(await 추적표만들기(자료(() => 'UNREAD'), []));
    expect(줄(5)[12]).toBe('Pass 0 · Fail 0 · Not tested 0 · Unread 5');
    expect(sheet.getRow(5).getCell(13).fill).toMatchObject({ fgColor: { argb: 'FFFFF1E4' } });
  });

  it('테스트 없는 요구는 「미작성」에 바탕색을 칠하고 결과 칸을 비운다', async () => {
    const { sheet, 줄 } = await 읽기(await 추적표만들기(자료(() => undefined), []));
    expect(줄(6).slice(0, 11)).toEqual(['MKT-REQ-003', '회원가입', '약관에 동의해야 가입된다', '확인 필요', 0, '미작성', 0, 0, 0, 0, 0]);
    expect(줄(6).length).toBe(11);
    expect(sheet.getRow(6).getCell(13).fill).toMatchObject({ fgColor: { argb: 'FFFFF1E4' } });
    expect(sheet.getRow(5).getCell(2).fill).not.toHaveProperty('fgColor');
  });

  it('계정이 없어 보류된 요구는 TC ID 칸에 이유를 적는다 — 계정을 넣었으면 이어 작성 전이라고 적는다', async () => {
    const 보류 = { reqs: { 'MKT-REQ-003': ['관리자', '판매자'] }, roles: [{ role: '관리자', registered: false }, { role: '판매자', registered: true }] };
    const 칸 = async (held: typeof 보류) => (await 읽기(await 추적표만들기({ ...자료(null), held }, []))).줄(6)[5];
    expect(await 칸(보류)).toBe('보류 — 관리자 계정 미등록');
    expect(await 칸({ ...보류, roles: 보류.roles.map((r) => ({ ...r, registered: true })) })).toBe('보류 — 관리자 · 판매자 계정 등록됨 · 이어 작성 전');
  });

  it('준비 경로가 없어 못 쓴 요구는 TC ID 칸에 준비 경로 없음 · 가이드를 저장했으면 이어 작성 전이라고 적는다', async () => {
    const 칸 = async (guideSaved: boolean) =>
      (await 읽기(await 추적표만들기({ ...자료(null), held: { reqs: {}, roles: [], prep: { reqs: { 'MKT-REQ-003': '서버 규칙 만들기' }, guideSaved } } }, []))).줄(6)[5];
    expect(await 칸(false)).toBe('보류 — 준비 경로 없음');
    expect(await 칸(true)).toBe('보류 — 가이드 저장됨 · 이어 작성 전');
  });

  it('성능 목표 칸은 목표 수와 최근 판정을 싣고 판정이 아직 없으면 미실행, 목표가 없으면 비운다', async () => {
    const 칸 = async (perf: 추적표자료['perf']) => (await 읽기(await 추적표만들기({ ...자료(null), perf }, []))).줄;
    expect((await 칸({ 'MKT-REQ-001': { targets: 1, verdict: 'PASS', runId: 3 } }))(5)[13]).toBe('1개 · Pass');
    expect((await 칸({ 'MKT-REQ-001': { targets: 3, verdict: null, runId: null } }))(5)[13]).toBe('3개 · Not tested');
    expect((await 칸({}))(5)[13]).toBeUndefined();
  });

  it('실행 보기 권한이 없으면 마지막 결과 칸이 빈다', async () => {
    const { 줄 } = await 읽기(await 추적표만들기(자료(null), []));
    expect(줄(5)[12]).toBeUndefined();
    expect(줄(5)[4]).toBe(5);
  });

  it('양식 — 제목 띠 · 4행 헤더 · A열 여백 · 틀 고정 · 자동 필터 · 테두리', async () => {
    const { sheet } = await 읽기(await 추적표만들기(자료(null), []));
    expect(sheet.getCell('B2').value).toBe('요구사항 추적표');
    expect(sheet.model.merges).toEqual(['B2:O2']);
    expect(sheet.getCell('B2').fill).toMatchObject({ fgColor: { argb: 'FF4472C4' } });
    expect(sheet.getCell('B2').font).toMatchObject({ name: '맑은 고딕', size: 16, bold: true, color: { argb: 'FFFFFFFF' } });
    expect(sheet.getRow(2).height).toBe(35);
    expect(sheet.getRow(4).height).toBe(30);
    expect(sheet.getCell('B4').fill).toMatchObject({ fgColor: { argb: 'FF4472C4' } });
    expect(sheet.getCell('B4').font).toMatchObject({ name: '맑은 고딕', size: 10, bold: true, color: { argb: 'FFFFFFFF' } });
    expect(sheet.getCell('B5').font).toMatchObject({ name: '맑은 고딕', size: 10 });
    expect(sheet.getCell('B5').alignment).toMatchObject({ horizontal: 'left', vertical: 'middle', wrapText: true });
    expect(sheet.getCell('B5').border).toMatchObject({ top: { style: 'thin', color: { argb: 'FFB4C6E7' } }, right: { style: 'thin', color: { argb: 'FFB4C6E7' } } });
    expect(sheet.getColumn(1).width).toBe(3);
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', xSplit: 1, ySplit: 4 });
    expect(sheet.properties.tabColor).toMatchObject({ argb: 'FF4472C4' });
    expect(sheet.autoFilter).toBe('B4:O4');
  });

  it('요구가 없어도 제목 띠와 헤더는 그린다', async () => {
    const { sheet, 줄 } = await 읽기(await 추적표만들기({ ...자료(null), items: [] }, []));
    expect(sheet.getCell('B2').value).toBe('요구사항 추적표');
    expect(줄(4)[0]).toBe('요구사항 번호');
    expect(sheet.rowCount).toBe(4);
  });

  it('마지막 결과 칸은 요구 판정이 통과면 초록 · 실패면 빨강 · 일부만 실행했으면 회색이고, 테스트 없는 줄 바탕은 B열부터 칠한다', async () => {
    const 바탕 = (시트: ExcelJS.Worksheet, 줄번호: number, 열: number) => (시트.getRow(줄번호).getCell(열).fill as { fgColor?: { argb: string } } | undefined)?.fgColor?.argb;
    const 통과 = await 읽기(await 추적표만들기(자료((tc: string) => (tc === 'MKT-GS-001' ? 'FAIL' : 'PASS')), []));
    expect(바탕(통과.sheet, 5, 14)).toBe('FFFFC7CE');
    const 모두통과 = await 읽기(await 추적표만들기(자료(() => 'PASS'), []));
    expect(바탕(모두통과.sheet, 5, 14)).toBe('FFC6EFCE');
    expect(바탕(모두통과.sheet, 5, 2)).toBeUndefined();
    const 일부 = await 읽기(await 추적표만들기(자료((tc: string) => (tc === 'MKT-FN-001' ? 'PASS' : undefined)), []));
    expect(바탕(일부.sheet, 5, 14)).toBe('FFF2F2F2');
    expect(바탕(일부.sheet, 6, 2)).toBe('FFFFF1E4');
    expect(바탕(일부.sheet, 6, 15)).toBe('FFFFF1E4');
    expect(바탕(일부.sheet, 6, 1)).toBeUndefined();
  });
});
