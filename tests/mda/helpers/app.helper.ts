import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 모든창에서, 뜰때까지, 보이나, 스크롤해서찾기, 요소안에서밀기, 움직이는화면에서, type 목록설정 } from '@platform/kit/parts';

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

export async function 앱로그비우기(driver: AppDriver): Promise<void> {
  await driver.getLogs('logcat');
}

export async function 앱로그줄기다리기(driver: AppDriver, 조각들: readonly string[], 시간 = 15_000): Promise<boolean> {
  const 줄들: string[] = [];
  return 될때까지(driver, async () => {
    줄들.push(...(await driver.getLogs('logcat')).map((줄) => JSON.stringify(줄)));
    return 줄들.some((줄) => 조각들.every((조각) => 줄.includes(조각)));
  }, 시간);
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

export async function 밀며보일때까지(driver: AppDriver, 목록: string, 주소: string, 최대 = 10, 쪽: '위' | '아래' = '위'): Promise<boolean> {
  for (let 번 = 0; 번 <= 최대; 번 += 1) {
    if (await 보이나(driver, 주소)) return true;
    if (번 < 최대) await 요소안에서밀기(driver, 앱id(목록), 쪽);
  }
  return false;
}

export async function 끌어서보인횟수(driver: AppDriver, 스크롤: string, 주소: string, 쪽: '위' | '아래' = '위', 최대 = 20): Promise<number | undefined> {
  for (let 번 = 0; 번 <= 최대; 번 += 1) {
    if (await 보이나(driver, 주소)) return 번;
    if (번 < 최대) await driver.swipe({ direction: 쪽 === '위' ? 'up' : 'down', percent: 0.5, duration: 1_000, scrollableElement: driver.$(스크롤) });
  }
  return undefined;
}

export async function 끌며보일때까지(driver: AppDriver, 스크롤: string, 주소: string, 쪽: '위' | '아래' = '위', 최대 = 20): Promise<boolean> {
  return (await 끌어서보인횟수(driver, 스크롤, 주소, 쪽, 최대)) !== undefined;
}

export async function 길게눌러끌어놓기(driver: AppDriver, 어디서: string, 어디로: string, 시간 = 10_000): Promise<void> {
  if (!(await 뜰때까지(driver, 어디서, 시간))) throw new Error(`끌 요소 「${어디서}」가 ${String(시간)}ms 안에 안 보인다`);
  if (!(await 뜰때까지(driver, 어디로, 시간))) throw new Error(`놓을 자리 「${어디로}」가 ${String(시간)}ms 안에 안 보인다`);
  const 집을 = await driver.getElementRect((await driver.$(어디서).getElement()).elementId);
  const 놓을 = await driver.getElementRect((await driver.$(어디로).getElement()).elementId);
  const 시작 = { x: Math.round(집을.x + 집을.width / 2), y: Math.round(집을.y + 집을.height / 2) };
  const 가운데 = { x: Math.round(놓을.x + 놓을.width / 2), y: Math.round(놓을.y + 놓을.height / 2) };
  const 끝 = { x: 가운데.x, y: Math.max(1, Math.round(가운데.y + (가운데.y - 시작.y) / 2)) };
  await driver.performActions([
    {
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: 시작.x, y: 시작.y },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 1_000 },
        { type: 'pointerMove', duration: 600, x: 가운데.x, y: 가운데.y },
        { type: 'pointerMove', duration: 400, x: 끝.x, y: 끝.y },
        { type: 'pause', duration: 500 },
        { type: 'pointerUp', button: 0 },
      ],
    },
  ]);
}

export async function 떠있는창글읽기(driver: AppDriver, 조각: string, 시간 = 10_000): Promise<string> {
  return 누르고떠있는창글읽기(driver, async () => undefined, 조각, 시간);
}

export async function 누르고떠있는창글읽기(driver: AppDriver, 누르기: () => Promise<void>, 조각: string, 시간 = 10_000): Promise<string> {
  let 글 = '';
  await 모든창에서(driver, () =>
    움직이는화면에서(
      driver,
      async () => {
        const 주소 = `//android.widget.TextView[contains(@text, ${JSON.stringify(조각)}) and not(contains(@resource-id, "id/title"))]`;
        await 누르기();
        await 될때까지(
          driver,
          async () => {
            글 = (await 글자들(driver, 주소).catch((): string[] => [])).find((하나) => 하나.includes(조각)) ?? '';
            return 글 !== '';
          },
          시간,
        );
      },
      0,
    ),
  );
  return 글;
}
