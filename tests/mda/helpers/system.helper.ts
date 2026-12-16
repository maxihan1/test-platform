import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 줄찾기, 권한상태에서 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from './app.helper.js';

const 크롬꾸러미 = 'com.android.chrome';

export function 제목줄(): string {
  return `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().className("android.widget.TextView"))`;
}

export function 제목줄글자(글자: string): string {
  return `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().text(${JSON.stringify(글자)}))`;
}

export async function 설정줄누르기(driver: AppDriver, 제목: string): Promise<void> {
  const 줄 = await 줄찾기(driver, 제목, { 목록: 'list' });
  await 줄.click();
}

export async function 설정줄부제읽기(driver: AppDriver, 제목: string): Promise<string> {
  const 줄 = await 줄찾기(driver, 제목, { 목록: 'list' });
  const 부제 = 줄.$(앱id('subtitle'));
  if (!(await 부제.isExisting())) return '';
  return 부제.getText();
}

export async function 설정줄스위치켜졌나(driver: AppDriver, 제목: string): Promise<boolean> {
  const 줄 = await 줄찾기(driver, 제목, { 목록: 'list' });
  const 스위치 = 줄.$('android=new UiSelector().className("android.widget.Switch")');
  if (!(await 스위치.isExisting())) throw new Error(`[${제목}] 줄에 스위치가 없다`);
  return (await 스위치.getAttribute('checked')) === 'true';
}

export async function 설정줄스위치있나(driver: AppDriver, 제목: string): Promise<boolean> {
  const 줄 = await 줄찾기(driver, 제목, { 목록: 'list' });
  return 줄.$('android=new UiSelector().className("android.widget.Switch")').isExisting();
}

export async function 설정줄켜졌나(driver: AppDriver, 제목: string): Promise<boolean> {
  const 줄 = await 줄찾기(driver, 제목, { 목록: 'list' });
  if ((await 줄.getAttribute('enabled')) !== 'true') return false;
  const 제목칸 = 줄.$(앱id('title'));
  if (!(await 제목칸.isExisting())) return true;
  return (await 제목칸.getAttribute('enabled')) === 'true';
}

export async function 크롬떴나(driver: AppDriver, 시간 = 20_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()) === 크롬꾸러미, 시간);
}

export async function 앱으로돌아오기(driver: AppDriver, 앵커: string, 시간 = 15_000): Promise<void> {
  await driver.activateApp(꾸러미);
  if (!(await 뜰때까지(driver, 앵커, 시간))) throw new Error(`앱으로 돌아온 뒤 ${String(시간)}ms 안에 「${앵커}」가 안 보인다`);
}

const 공유시트머리 = 'id=android:id/chooser_header';
const 공유시트미리보기글 = 'android=new UiSelector().resourceId("android:id/content_preview_container").childSelector(new UiSelector().className("android.widget.TextView"))';

export async function 공유시트떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 공유시트머리, 시간);
}

export async function 공유시트글들(driver: AppDriver): Promise<string[]> {
  if (!(await 뜰때까지(driver, 공유시트미리보기글, 10_000))) return [];
  const 글들: string[] = [];
  for (const 칸 of await driver.$$(공유시트미리보기글).getElements()) 글들.push(await 칸.getText());
  return 글들;
}


export async function 앱이권한을요청하나(driver: AppDriver, 권한: string): Promise<boolean> {
  try {
    await 권한상태에서(driver, { 준다: [권한] }, async () => undefined);
    return true;
  } catch (err) {
    const 글 = err instanceof Error ? err.message : String(err);
    if (글.includes('권한을 못 줬다') && /has not requested|not requested/i.test(글)) return false;
    throw new Error(`${권한} 요청 여부를 보다 실패했다 — ${글}`);
  }
}
