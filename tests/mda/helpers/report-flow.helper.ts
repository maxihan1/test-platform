import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 보이나, 요소안에서밀기 } from '@platform/kit/parts';

import { 꾸러미, 누르기 } from './app.helper.js';
import { 메뉴목록, 부모안글자들 } from './locator.helper.js';
import { 남의프로필열기 } from './profile.helper.js';
import { 프로필화면 } from '../pages/profile.page.js';
import { 신고화면 } from '../pages/report.page.js';

const 계정신고항목 = 'android=new UiSelector().resourceId("android:id/title").textMatches("^(.+ 신고|Report account)$")';

export async function 신고완료줄누르기(driver: AppDriver, 끝말: string): Promise<string> {
  const 글들 = await 부모안글자들(driver, 'appkit_content', 'new UiSelector().className("android.widget.TextView")');
  const 줄글 = 글들.find((글) => 글.endsWith(` ${끝말}`));
  if (줄글 === undefined) throw new Error(`신고 완료 화면에 "… ${끝말}" 줄이 없다 — 읽은 글: ${글들.join(' | ')}`);
  const 주소 = `android=new UiSelector().resourceId("${꾸러미}:id/appkit_content").childSelector(new UiSelector().text(${JSON.stringify(줄글)}))`;
  if (!(await 뜰때까지(driver, 주소, 10_000))) throw new Error(`신고 완료 화면 "${줄글}" 줄이 10초 안에 안 보인다`);
  await driver.$(주소).click();
  return 줄글;
}

export async function 계정스팸신고하기(driver: AppDriver, 이름: string): Promise<boolean> {
  await 남의프로필열기(driver, 이름);
  await new 프로필화면(driver).추가옵션누르기();
  if (!(await 뜰때까지(driver, 계정신고항목, 5_000))) {
    if (await 보이나(driver, 메뉴목록)) await 요소안에서밀기(driver, 메뉴목록, '위');
  }
  await 누르기(driver, 계정신고항목, 5_000);
  const 신고 = new 신고화면(driver);
  if (!(await 신고.떴나())) throw new Error(`${이름} 프로필 메뉴의 신고 항목을 눌렀지만 [신고] 화면이 안 떴다`);
  return 스팸신고보내기(driver);
}

export async function 스팸신고보내기(driver: AppDriver): Promise<boolean> {
  const 신고 = new 신고화면(driver);
  await 신고.이유누르기('스팸입니다');
  for (let 번 = 0; 번 < 4; 번 += 1) {
    if (await 신고.신고됨도장뜰때까지(1_000)) return true;
    await 신고.다음누르기();
  }
  return 신고.신고됨도장뜰때까지(15_000);
}
