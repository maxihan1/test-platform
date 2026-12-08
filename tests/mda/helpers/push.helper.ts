import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지, 사라질때까지, 알림창열기, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 꾸러미 } from './app.helper.js';

const 알림더미 = 'com.android.systemui:id/notification_stack_scroller';
const 알림더미안 = (자식: string): string => `android=new UiSelector().resourceId("${알림더미}").childSelector(${자식})`;
const 권한허용버튼 = 'id=com.android.permissioncontroller:id/permission_allow_button';

export async function 푸시뜰때까지(driver: AppDriver, 글자: string, 시간 = 30_000): Promise<boolean> {
  await 알림창열기(driver);
  return 뜰때까지(driver, 알림더미안(`new UiSelector().textContains(${JSON.stringify(글자)})`), 시간);
}

async function 푸시줄(driver: AppDriver, 글자: string): Promise<앱요소> {
  return 줄찾기(driver, 글자, { 목록: 알림더미, 최대: 3 });
}

export async function 푸시누르기(driver: AppDriver, 글자: string): Promise<void> {
  const 글 = 알림더미안(`new UiSelector().textContains(${JSON.stringify(글자)})`);
  if (!(await 뜰때까지(driver, 글, 10_000))) throw new Error(`알림 창에 "${글자}" 가 든 푸시가 없다`);
  await driver.$(글).click();
  await 사라질때까지(driver, `id=${알림더미}`, 10_000);
}

export async function 푸시펼치기(driver: AppDriver, 글자: string): Promise<void> {
  const 단추 = await (await 푸시줄(driver, 글자)).$$('id=android:id/expand_button').getElements();
  if (단추[0] === undefined) throw new Error(`"${글자}" 푸시에 펼치기 버튼이 없다`);
  if ((await 단추[0].getAttribute('content-desc')) !== '접기') await 단추[0].click();
  if (!(await 뜰때까지(driver, 알림더미안('new UiSelector().resourceId("android:id/actions")'), 5_000))) throw new Error(`"${글자}" 푸시를 펼쳤지만 동작 버튼 줄이 안 떴다`);
}

export async function 푸시버튼글자들(driver: AppDriver, 글자: string): Promise<string[]> {
  const 줄 = await 푸시줄(driver, 글자);
  const 글: string[] = [];
  for (const 단추 of await 줄.$('id=android:id/actions').$$('android.widget.Button').getElements()) 글.push(await 단추.getText());
  return 글;
}

export async function 푸시버튼누르기(driver: AppDriver, 글자: string, 순서: number): Promise<void> {
  const 단추들 = await (await 푸시줄(driver, 글자)).$('id=android:id/actions').$$('android.widget.Button').getElements();
  const 단추 = 단추들[순서];
  if (단추 === undefined) throw new Error(`"${글자}" 푸시에 ${String(순서 + 1)}번째 동작 버튼이 없다`);
  await 단추.click();
}

export async function 알림창글자들(driver: AppDriver): Promise<string[]> {
  if (!(await 뜰때까지(driver, `id=${알림더미}`, 10_000))) return [];
  return 글자들(driver, 알림더미안('new UiSelector().className("android.widget.TextView")'));
}

export async function 알림창닫기(driver: AppDriver): Promise<void> {
  await driver.back();
  await 사라질때까지(driver, `id=${알림더미}`, 10_000);
  await driver.activateApp(꾸러미);
}

export async function 권한창떴나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 권한허용버튼, 시간);
}
