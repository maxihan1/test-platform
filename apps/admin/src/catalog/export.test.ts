import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import { renderCatalogXlsx, type ExportCase, type ExportHeld, type ExportInput } from './export.js';

const 로그인: ExportCase = {
  tcId: 'MKT-013',
  name: '로그인하면 홈으로 간다',
  platforms: ['desktop', 'mobile'],
  precondition: ['테스트 회원 계정이 있다', '홈에 있다'],
  paramSchema: {
    type: 'object',
    properties: {
      username: { type: 'string', description: '테스트 회원 아이디' },
      password: { type: 'string', description: '테스트 회원 비밀번호', default: 'pw1234', secret: true },
      apiToken: { type: 'string', default: 'abc' },
    },
  },
  expectedSchema: {
    type: 'object',
    properties: { url: { type: 'string', description: '가 있을 주소', default: '/' } },
  },
  lastResult: { status: 'PASS', at: '2026-09-29 14:10' },
  filledBy: null,
};

const 미확정: ExportCase = {
  tcId: 'MKT-046',
  name: '잠금 문구가 보인다',
  platforms: [],
  precondition: ['로그인 응답은 가짜 응답(모킹)이다'],
  paramSchema: { type: 'object', properties: {} },
  expectedSchema: { type: 'object', properties: {} },
  unconfirmed: '기획서와 다름',
  lastResult: null,
  filledBy: { rootId: 5877, by: 'maxi' },
  techniques: ['경계값 분석', '결정 테이블'],
  feature: '로그인',
  reqIds: ['MKT-REQ-002', 'MKT-REQ-007'],
};

const 보류들: ExportHeld[] = [
  {
    rootId: 5877,
    held: {
      tcId: 'MKT-040',
      kind: 'UNDECIDABLE',
      reason: '판정 불가 — 기준 숫자가 없다',
      fields: [{ side: 'params', key: 'count', description: '새로 고침 횟수' }],
    },
    input: { params: { count: 4 }, by: 'maxi', at: '2026-09-29 15:02' },
    merged: true,
  },
  {
    rootId: 5881,
    held: { tcId: 'ORD-012', kind: 'ON_HOLD', reason: '보류 — 실결제', fields: [] },
    input: null,
    merged: false,
  },
  {
    rootId: 5877,
    held: { tcId: 'MKT-049', kind: 'ON_HOLD', reason: '보류 — 남은 Fail(Error: 시간 초과)', fields: [] },
    input: { removed: true, by: 'maxi', at: '2026-09-29 15:03' },
    merged: true,
  },
];

const 기본: ExportInput = {
  generatedAt: '2026-09-29T06:00:00.000Z',
  cases: [로그인, 미확정],
  held: 보류들,
  canSeeRuns: true,
  canSeeAuthoring: true,
};

async function 읽기(input: ExportInput): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(new Uint8Array(await renderCatalogXlsx(input)).buffer);
  return wb;
}

function 줄(sheet: ExcelJS.Worksheet, n: number): unknown[] {
  return (sheet.getRow(n).values as unknown[]).slice(2);
}

describe('renderCatalogXlsx', () => {
  it('시트 둘에 머리 칸이 있고 머리행이 고정된다', async () => {
    const wb = await 읽기(기본);
    expect(wb.worksheets.map((s) => s.name)).toEqual(['테스트 케이스', '보류 처리 기록']);
    const [케이스, 보류] = wb.worksheets;
    expect(줄(케이스, 4)).toEqual(['TC ID', '케이스명', '디바이스', '전제', '입력값', '기대 결과', '상태', '마지막 결과', '설계 기법', '기능 묶음', '요구사항 번호']);
    expect(줄(보류, 4)).toEqual(['작성 요청', 'TC ID', '구분', '왜 보류됐나', '처리', '넣은 값', '누가', '언제', '반영']);
    expect(케이스.views[0]).toMatchObject({ state: 'frozen', xSplit: 1, ySplit: 4 });
    expect(wb.created.toISOString()).toBe('2026-09-29T06:00:00.000Z');
  });

  it('케이스 한 줄 — 기기 · 전제 · 비밀값 가림 · 실행 때 넣음 · 마지막 결과', async () => {
    const 케이스 = (await 읽기(기본)).worksheets[0];
    expect(줄(케이스, 5)).toEqual([
      'MKT-013',
      '로그인하면 홈으로 간다',
      'PC · 모바일',
      '테스트 회원 계정이 있다\n홈에 있다',
      '테스트 회원 아이디 = (실행 때 넣음)\n테스트 회원 비밀번호 = ••••\napiToken = ••••',
      '가 있을 주소 = /',
      '정식',
      'Pass · 2026-09-29 14:10',
    ]);
  });

  it('기대 결과 칸은 케이스의 확인 문장을 줄바꿈으로 잇고 스키마 글이 있으면 그 뒤에 붙인다', async () => {
    const 케이스 = (await 읽기({ ...기본, cases: [{ ...로그인, verifyStatements: ['하단 「홈」 탭이 보인다', '주소가 홈이다'] }, { ...미확정, verifyStatements: ['잠금 문구가 보인다'] }] })).worksheets[0];
    expect(줄(케이스, 5)[5]).toBe('하단 「홈」 탭이 보인다\n주소가 홈이다\n가 있을 주소 = /');
    expect(줄(케이스, 6)[5]).toBe('잠금 문구가 보인다');
  });

  it('상태 — 미확정 사유 · 모킹 · 사람이 값 채움, 결과 없으면 —', async () => {
    const 케이스 = (await 읽기(기본)).worksheets[0];
    const 셋째 = 줄(케이스, 6);
    expect(셋째[2]).toBe('PC');
    expect(셋째[6]).toBe('미확정 — 기획서와 다름 · 모킹 · 사람이 값 채움 — 작성 요청 #5877 · maxi');
    expect(셋째[7]).toBe('—');
  });

  it('기능 묶음 · 요구 번호는 설계 기법 뒤 — 번호는 줄마다 하나 · 없으면 빈칸', async () => {
    const 케이스 = (await 읽기(기본)).worksheets[0];
    expect([케이스.getRow(5).getCell(11).value, 케이스.getRow(5).getCell(12).value]).toEqual([null, null]);
    expect([케이스.getRow(6).getCell(11).value, 케이스.getRow(6).getCell(12).value]).toEqual(['로그인', 'MKT-REQ-002\nMKT-REQ-007']);
  });

  it('설계 기법은 마지막 결과 다음 열 — 기법을 · 로 잇고 없으면 빈칸', async () => {
    const 케이스 = (await 읽기(기본)).worksheets[0];
    expect(케이스.getRow(5).getCell(10).value).toBeNull();
    expect(케이스.getRow(6).getCell(10).value).toBe('경계값 분석 · 결정 테이블');
  });

  it('UI 테스트 목록에서 받으면 설계 기법 열이 없고 기능 묶음이 그 자리에 선다', async () => {
    const 케이스 = (await 읽기({ ...기본, kind: 'UI' })).worksheets[0];
    expect(줄(케이스, 4)).toEqual(['TC ID', '케이스명', '디바이스', '전제', '입력값', '기대 결과', '상태', '마지막 결과', '기능 묶음', '요구사항 번호']);
    expect(케이스.getRow(6).getCell(10).value).toBe('로그인');
  });

  it('보류 처리 기록 — 구분은 작성 상세 표의 묶음 이름 · 처리 · 넣은 값 · 반영', async () => {
    const 보류 = (await 읽기(기본)).worksheets[1];
    expect(줄(보류, 5)).toEqual([
      '#5877', 'MKT-040', '기대 결과를 정할 케이스', '판정 불가 — 기준 숫자가 없다', '값 채움', '새로 고침 횟수 = 4', 'maxi', '2026-09-29 15:02', '반영됨',
    ]);
    expect(줄(보류, 6)).toEqual(['#5881', 'ORD-012', '준비가 필요한 케이스', '보류 — 실결제', '입력 필요', '—', '—', '—', '반영 전']);
    expect(줄(보류, 7).slice(2, 5)).toEqual(['AI 가 이어서 확인할 케이스', '보류 — 남은 Fail(Error: 시간 초과)', '제거함']);
  });

  it('실행 권한이 없으면 마지막 결과를 비운다', async () => {
    const 케이스 = (await 읽기({ ...기본, canSeeRuns: false })).worksheets[0];
    expect(케이스.getRow(5).getCell(9).value).toBeNull();
    expect(케이스.getRow(6).getCell(9).value).toBeNull();
  });

  it('작성 권한이 없으면 사람이 값 채움을 안 붙인다', async () => {
    const 케이스 = (await 읽기({ ...기본, canSeeAuthoring: false, held: null })).worksheets[0];
    expect(케이스.getRow(6).getCell(8).value).toBe('미확정 — 기획서와 다름 · 모킹');
  });

  it('held 가 null 이면 시트 하나', async () => {
    const wb = await 읽기({ ...기본, held: null });
    expect(wb.worksheets.map((s) => s.name)).toEqual(['테스트 케이스']);
  });

  it('양식 — 제목 띠 · 4행 헤더 · A열 여백 · 틀 고정 · 자동 필터 · 테두리가 두 시트에 같다', async () => {
    const wb = await 읽기(기본);
    for (const [시트, 끝열] of [[wb.worksheets[0]!, 'L'], [wb.worksheets[1]!, 'J']] as const) {
      expect(시트.getCell('B2').value).toBe(시트.name);
      expect(시트.model.merges).toEqual([`B2:${끝열}2`]);
      expect(시트.getCell('B2').fill).toMatchObject({ fgColor: { argb: 'FF4472C4' } });
      expect(시트.getCell('B2').font).toMatchObject({ name: '맑은 고딕', size: 16, bold: true, color: { argb: 'FFFFFFFF' } });
      expect(시트.getRow(2).height).toBe(35);
      expect(시트.getRow(4).height).toBe(30);
      expect(시트.getCell('B4').fill).toMatchObject({ fgColor: { argb: 'FF4472C4' } });
      expect(시트.getCell('B4').font).toMatchObject({ name: '맑은 고딕', size: 10, bold: true, color: { argb: 'FFFFFFFF' } });
      expect(시트.getCell('B4').alignment).toMatchObject({ horizontal: 'center', vertical: 'middle', wrapText: true });
      expect(시트.getCell('B5').font).toMatchObject({ name: '맑은 고딕', size: 10 });
      expect(시트.getCell('B5').alignment).toMatchObject({ horizontal: 'left', vertical: 'middle', wrapText: true });
      expect(시트.getCell('B5').border).toMatchObject({ top: { style: 'thin', color: { argb: 'FFB4C6E7' } }, bottom: { style: 'thin', color: { argb: 'FFB4C6E7' } } });
      expect(시트.getColumn(1).width).toBe(3);
      expect(시트.views[0]).toMatchObject({ state: 'frozen', xSplit: 1, ySplit: 4 });
      expect(시트.properties.tabColor).toMatchObject({ argb: 'FF4472C4' });
      expect(시트.autoFilter).toBe(`B4:${끝열}4`);
    }
  });

  it('데이터가 없어도 제목 띠와 헤더는 그린다', async () => {
    const 케이스 = (await 읽기({ ...기본, cases: [], held: [] })).worksheets[0]!;
    expect(케이스.getCell('B2').value).toBe('테스트 케이스');
    expect(줄(케이스, 4)[0]).toBe('TC ID');
    expect(케이스.rowCount).toBe(4);
  });

  it('마지막 결과 칸은 판정에 따라 바탕만 칠한다 — 결과 없음 · 권한 없음은 칠하지 않는다', async () => {
    const 칸바탕 = (시트: ExcelJS.Worksheet, n: number) => (시트.getRow(n).getCell(9).fill as { fgColor?: { argb: string } }).fgColor?.argb;
    const 케이스 = (await 읽기({ ...기본, cases: [로그인, { ...로그인, lastResult: { status: 'FAIL', at: 'x' } }, { ...로그인, lastResult: { status: 'NA', at: 'x' } }, 미확정] })).worksheets[0]!;
    expect([5, 6, 7, 8].map((n) => 칸바탕(케이스, n))).toEqual(['FFC6EFCE', 'FFFFC7CE', 'FFF2F2F2', undefined]);
    expect(케이스.getRow(5).getCell(9).font).toMatchObject({ name: '맑은 고딕', size: 10 });
    const 권한없음 = (await 읽기({ ...기본, canSeeRuns: false })).worksheets[0]!;
    expect([5, 6].map((n) => 칸바탕(권한없음, n))).toEqual([undefined, undefined]);
  });
});
