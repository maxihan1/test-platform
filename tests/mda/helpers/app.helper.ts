import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 스크롤해서찾기, type 목록설정 } from '@platform/kit/parts';

export const 꾸러미 = 'org.joinmastodon.android';
export const 서버 = 'mastodon.maxihan.com';

export function 앱id(이름: string): string {
  return `id=${꾸러미}:id/${이름}`;
}

export function 목록안글자(글자: string, 목록 = 'list'): string {
  return `android=new UiSelector().resourceId("${꾸러미}:id/${목록}").childSelector(new UiSelector().text(${JSON.stringify(글자)}))`;
}

export function 목록안글자포함(글자: string, 목록 = 'list'): string {
  return `android=new UiSelector().resourceId("${꾸러미}:id/${목록}").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`;
}

export function 굴려서글자포함(글자: string, 목록 = 'list'): string {
  return `android=new UiScrollable(new UiSelector().resourceId("${꾸러미}:id/${목록}")).scrollIntoView(new UiSelector().textContains(${JSON.stringify(글자)}))`;
}

export function 사용자명(아이디: string): string {
  return 아이디.split('@')[0] ?? 아이디;
}

export function 계정줄(아이디: string): string {
  return `@${사용자명(아이디)}@${서버}`;
}

export async function 누르기(driver: AppDriver, 선택자: string, 시간 = 15_000): Promise<void> {
  if (!(await 뜰때까지(driver, 선택자, 시간))) throw new Error(`「${선택자}」가 ${String(시간)}ms 안에 안 보인다`);
  await driver.$(선택자).click();
}

export async function 글읽기(driver: AppDriver, 선택자: string, 시간 = 10_000): Promise<string> {
  if (!(await 뜰때까지(driver, 선택자, 시간))) return '';
  return driver.$(선택자).getText();
}

export async function 안드로이드버전(driver: AppDriver): Promise<number> {
  const 능력 = driver.capabilities as Record<string, unknown>;
  const 판 = 능력.platformVersion ?? 능력['appium:platformVersion'];
  return typeof 판 === 'string' ? Number.parseInt(판, 10) || 0 : 0;
}

export function 못찾음인가(err: unknown): boolean {
  return err instanceof Error && /찾지 못했다|no such element|could not be located/i.test(err.message);
}

export function 찾기오류다시던지기(err: unknown, 무엇: string): never {
  throw new Error(`${무엇} 중 오류 — ${err instanceof Error ? err.message : String(err)}`);
}

export async function 굴려서찾았나(driver: AppDriver, 글자: string, 설정: 목록설정 = {}): Promise<boolean> {
  try {
    const 요소 = await 스크롤해서찾기(driver, 글자, 설정);
    return (await 요소.getText()).includes(글자);
  } catch (err) {
    if (못찾음인가(err)) return false;
    return 찾기오류다시던지기(err, `"${글자}" 굴려 찾기`);
  }
}
