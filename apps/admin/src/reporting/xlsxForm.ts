// 엑셀 두 개(요구사항 추적표 · 테스트 케이스 목록)가 같이 쓰는 시트 양식 — 제목 띠 · 헤더 · 테두리 · 틀 고정 · 자동 필터 · 판정 바탕색
// 열 구성과 셀 값은 부르는 쪽이 할 일이고 여기는 서식만 입힌다. 같은 입력이 같은 바이트여야 해서 new Date() 를 부르지 않는다

// reporting/xlsx.ts 헤더 주석 — 이름 import 는 노드 ESM 서버에서만 깨진다
import ExcelJS from 'exceljs';

const 파랑 = 'FF4472C4';
const 테두리색 = 'FFB4C6E7';
const 글꼴 = '맑은 고딕';
const 헤더줄 = 4;
const 첫데이터줄 = 5;
// A열은 폭 3 의 빈 여백이라 데이터 열은 B(2)부터 선다
const 첫열 = 2;

export const 판정바탕 = { PASS: 'FFC6EFCE', FAIL: 'FFFFC7CE', NA: 'FFF2F2F2' } as const;

export type 셀값 = string | number | null;

const 테두리 = (): Partial<ExcelJS.Borders> => {
  const 변 = { style: 'thin', color: { argb: 테두리색 } } as const;
  return { top: 변, left: 변, bottom: 변, right: 변 };
};

/** 시트 이름과 같은 제목 띠 + 헤더(4줄) + 데이터(5줄~)를 그린다. 데이터가 없어도 제목 띠와 헤더는 남는다 */
export function 양식시트(wb: ExcelJS.Workbook, 이름: string, 머리: string[], 너비: number[], 행들: 셀값[][]): ExcelJS.Worksheet {
  const sheet = wb.addWorksheet(이름, { properties: { tabColor: { argb: 파랑 } } });
  const 끝열 = 첫열 + 머리.length - 1;
  sheet.columns = [{ width: 3 }, ...너비.map((width) => ({ width }))];
  // 같은 값 셀을 세로로 병합하지 않는다. 시트 하나에 기능 묶음이 여럿이라 병합하면 엑셀의 필터 · 정렬이 깨진다
  sheet.mergeCells(2, 첫열, 2, 끝열);
  sheet.getRow(2).height = 35;
  const 제목 = sheet.getCell(2, 첫열);
  제목.value = 이름;
  제목.font = { name: 글꼴, size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  제목.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 파랑 } };
  제목.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  sheet.getRow(헤더줄).height = 30;
  머리.forEach((글, i) => {
    const 칸 = sheet.getCell(헤더줄, 첫열 + i);
    칸.value = 글;
    칸.font = { name: 글꼴, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    칸.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 파랑 } };
    칸.border = 테두리();
    칸.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  행들.forEach((값들, r) => {
    값들.forEach((값, i) => {
      const 칸 = sheet.getCell(첫데이터줄 + r, 첫열 + i);
      칸.value = 값;
      칸.font = { name: 글꼴, size: 10 };
      칸.border = 테두리();
      칸.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    });
  });

  sheet.views = [{ state: 'frozen', xSplit: 1, ySplit: 헤더줄 }];
  sheet.autoFilter = { from: { row: 헤더줄, column: 첫열 }, to: { row: 헤더줄, column: 끝열 } };
  return sheet;
}

/** 데이터 칸 하나에 바탕색만 칠한다. 줄 · 열은 0부터 센다 */
export function 바탕칠하기(sheet: ExcelJS.Worksheet, 줄: number, 열: number, argb: string): void {
  sheet.getCell(첫데이터줄 + 줄, 첫열 + 열).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
}
