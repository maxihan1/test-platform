import type { AppDriver } from '@platform/kit/app';

import { 꾸러미 } from './app.helper.js';

const 긴id = (이름: string): string => (이름.includes(':id/') ? 이름 : `${꾸러미}:id/${이름}`);

export function 부모안id(부모: string, 이름: string): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(new UiSelector().resourceId("${긴id(이름)}"))`;
}

export function 부모안클래스(부모: string, 클래스: string, 순서 = 0): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(new UiSelector().className("${클래스}").instance(${String(순서)}))`;
}

export function 메뉴항목(글자: string): string {
  return `android=new UiSelector().resourceId("android:id/title").text(${JSON.stringify(글자)})`;
}

export const 메뉴목록 = 'android=new UiSelector().className("android.widget.ListView")';

export function 굴려서id(목록: string, 이름: string): string {
  return `android=new UiScrollable(new UiSelector().resourceId("${긴id(목록)}")).scrollIntoView(new UiSelector().resourceId("${긴id(이름)}"))`;
}

export function 부모안순서(부모: string, 자식: string, 순서: number): string {
  return `android=new UiSelector().resourceId("${긴id(부모)}").childSelector(${자식}.instance(${String(순서)}))`;
}

export async function 부모안글자들(driver: AppDriver, 부모: string, 자식: string, 최대 = 40): Promise<string[]> {
  const 글: string[] = [];
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    const 요소 = driver.$(부모안순서(부모, 자식, 번));
    if (!(await 요소.isExisting())) break;
    글.push(await 요소.getText());
  }
  return 글;
}
