import { 계산기화면 } from '../pages/calculator.page.js';
import { 추가옵션메뉴 } from '../pages/options-menu.page.js';

export async function 계산기처음으로(driver: WebdriverIO.Browser): Promise<void> {
  const 계산기 = new 계산기화면(driver);
  const 메뉴 = new 추가옵션메뉴(driver);
  await 계산기.열기();
  await 메뉴.창닫기();
  await 계산기.기록접기();
  if ((await 계산기.기록결과수()) > 0) await 메뉴.기록모두삭제();
  await 계산기.모두지우기();
  if (!(await 계산기.수식비워질때까지())) throw new Error('계산기처음으로: 수식 칸이 비지 않았다');
}
