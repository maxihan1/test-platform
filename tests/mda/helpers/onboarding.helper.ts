import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 요소안에서밀기, 토스트글 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from './app.helper.js';

const 화면안 = (조건: string): string => `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().${조건})`;
const 목록안 = (조건: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().${조건})`;

export async function 화면글자포함보이나(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 화면안(`textContains(${JSON.stringify(글자)})`), 시간);
}

export async function 빈틈줄보이나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 목록안(`textContains(${JSON.stringify('놓친 게시물 불러오기')})`), 시간);
}

export async function 목록글자수(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<number> {
  const 주소 = 목록안(`text(${JSON.stringify(글자)})`);
  if (!(await 뜰때까지(driver, 주소, 시간))) return 0;
  return (await 글자들(driver, 주소)).length;
}

export async function 목록앞글자수(driver: AppDriver, 앞: string, 시간 = 10_000): Promise<number> {
  const 주소 = 목록안(`textStartsWith(${JSON.stringify(앞)})`);
  if (!(await 뜰때까지(driver, 주소, 시간))) return 0;
  return (await 글자들(driver, 주소)).length;
}

export async function 목록앞글자모아세기(driver: AppDriver, 앞: string, 최대 = 15): Promise<number> {
  const 주소 = 목록안(`textStartsWith(${JSON.stringify(앞)})`);
  const 모은것 = new Set<string>();
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    const 전 = 모은것.size;
    for (const 글 of await 글자들(driver, 주소)) 모은것.add(글);
    if (번 > 0 && 모은것.size === 전) break;
    await 요소안에서밀기(driver, 앱id('list'), '위');
  }
  return 모은것.size;
}

export async function 화면글자포함읽기(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<string | undefined> {
  const 주소 = 화면안(`textContains(${JSON.stringify(글자)})`);
  if (!(await 뜰때까지(driver, 주소, 시간))) return undefined;
  return driver.$(주소).getText();
}

export async function 앞글자요소상태(driver: AppDriver, 앞: string, 시간 = 10_000): Promise<{ 글: string; 켜짐: boolean } | undefined> {
  const 주소 = 화면안(`textStartsWith(${JSON.stringify(앞)})`);
  if (!(await 뜰때까지(driver, 주소, 시간))) return undefined;
  const 요소 = driver.$(주소);
  return { 글: await 요소.getText(), 켜짐: (await 요소.getAttribute('enabled')) === 'true' };
}

export async function 앞글자요소누르기(driver: AppDriver, 앞: string, 시간 = 10_000): Promise<void> {
  const 주소 = 화면안(`textStartsWith(${JSON.stringify(앞)})`);
  if (!(await 뜰때까지(driver, 주소, 시간))) throw new Error(`"${앞}" 로 시작하는 요소가 ${String(시간)}ms 안에 안 보인다`);
  await driver.$(주소).click();
}

export async function 시스템토스트읽기(driver: AppDriver, 시간 = 10_000): Promise<string> {
  return 토스트글(driver, '//android.widget.Toast', 시간);
}
