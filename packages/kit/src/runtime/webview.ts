// 앱 안 웹 화면(웹뷰) 구간 — 웹 맥락으로 바꿨다 되돌리고, 구간 안에서 네이티브 전용 부품을 막고, kit 이 보내는 네이티브 명령은 잠깐 네이티브로 보낸다 (도메인/러너 §5.2 「범용 앱 부품」)

import type { AppDriver } from './app.js';
import { 될때까지, 움직이는화면에서 } from './appParts.js';
import { stepScope } from './context.js';
import { W3C요소, 앱사진, type 상자 } from './highlight.js';

const 네이티브 = 'NATIVE_APP';
// 구간 안인 driver 와 그 웹 맥락 이름 — 부품 · 사진이 지금 맥락을 폰에 묻지 않고 안다
const 웹맥락 = new WeakMap<AppDriver, string>();

export const 웹맥락인가 = (driver: AppDriver): boolean => 웹맥락.has(driver);
export const 웹맥락이름 = (driver: AppDriver): string | undefined => 웹맥락.get(driver);

/** 웹뷰 구간 안에서 다룬 요소 — 단계 사진은 구간이 끝난 뒤에 찍힐 수 있어(step 이 구간을 감쌀 때) 그 맥락을 같이 적는다 */
export interface 웹요소 {
  웹: string;
  id: string;
}
export const 웹요소인가 = (x: unknown): x is 웹요소 => typeof x === 'object' && x !== null && 'id' in x && '웹' in x;

/** 네이티브 주소 · UiAutomator2 명령을 쓰는 부품 — 웹 맥락에서 부르면 조용히 엉뚱하게 돌지 않게 던진다 */
export function 네이티브전용(driver: AppDriver, 부품: string): void {
  if (웹맥락.has(driver)) throw new Error(`${부품} 은 웹 맥락에서는 못 쓴다 — 웹뷰에서 구간 밖에서 부르거나, 구간 안에서는 웹 케이스처럼 driver.$('<웹 주소>') 로 쓴다`);
}

const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** kit 이 스스로 보내는 네이티브 명령(사진 · 화면 멈춤 기다림 설정 · 폰 파일) — 웹뷰 구간 안이면 네이티브로 갔다가 웹 맥락으로 돌아온다 */
export async function 네이티브에서<값>(driver: AppDriver, 일: () => Promise<값>): Promise<값> {
  const 웹 = 웹맥락.get(driver);
  if (웹 === undefined) return 일();
  await driver.switchContext(네이티브);
  let 값: 값;
  try {
    값 = await 일();
  } catch (err) {
    // 돌아가기 실패가 일의 오류를 가리지 않게 — 그 이유는 덧붙이기만 한다
    await driver.switchContext(웹).catch((e: unknown) => console.error(`[kit] 웹 맥락(${웹})으로 돌아가지 못했다: ${글(e)}`));
    throw err;
  }
  await driver.switchContext(웹);
  return 값;
}

async function 맥락들(driver: AppDriver): Promise<string[]> {
  const 목록 = (await driver.getContexts()) as (string | { id: string })[];
  return 목록.map((x) => (typeof x === 'string' ? x : x.id));
}

const 크롬 = 'com.android.chrome:id/';
// 신규 디바이스 · Chrome 데이터 삭제 · 업데이트 뒤에는 맞춤 탭보다 Chrome 첫 실행 화면이 먼저 떠 웹 화면을 가린다(MDA 작성 #16251 TP-190).
// 첫 실행 화면을 닫으면 알림 안내가 이어 뜬다. 한 번에 둘 중 하나를 묻는다. 아무것도 없을 때(거의 늘) 찾기가 한 번이다
const 크롬첫화면 = `android=new UiSelector().resourceIdMatches("${크롬}(signin_fre_dismiss_button|notification_permission_rationale_title)")`;
// 첫 실행 화면 · 알림 안내 둘을 닫고 맞춤 탭을 한 번 더 기다린다
const 크롬창상한 = 3;

/** Chrome 첫 실행 화면이면 닫고 true. 계정으로 들어가는 버튼은 누르지 않는다. 알림 안내의 "나중에"(negative_button)는 그 안내 제목이 있을 때만 누른다. 같은 id 를 Chrome 의 다른 창도 쓴다 */
async function 크롬첫화면닫기(driver: AppDriver): Promise<boolean> {
  const 창 = await driver.$(크롬첫화면).getElement();
  if (창.elementId === undefined) return false;
  const id = (await 창.getAttribute('resource-id')) ?? '';
  const 버튼 = id.endsWith('signin_fre_dismiss_button') ? 창 : await driver.$(`id=${크롬}negative_button`).getElement();
  if (버튼.elementId === undefined) return false;
  await 버튼.click();
  console.error(`[kit] Chrome 첫 실행 화면을 닫았다(${id.slice(크롬.length)})`);
  return true;
}

/**
 * 웹 맥락 안의 보이는 탭(창)으로 옮긴다. chromedriver 는 맥락에 처음 들어간 탭을 계속 붙잡아, Chrome 맞춤 탭이 닫혔다 새로 열리면
 * 닫힌 탭에 명령을 보내 "no such window: target window already closed" 로 깨졌다(MDA 작성 #16262 TP-190).
 * 보이는지 못 읽은 탭(불러오는 중)은 안 보이는 탭으로 본다. 보이는 탭이 없으면 처음 붙어 있던 탭으로 돌아간다. 그 탭이 닫혔으면 마지막으로 본 탭에 남아 할일이 실제 오류를 낸다
 */
async function 보이는탭으로(driver: AppDriver): Promise<void> {
  const 탭들 = await driver.getWindowHandles();
  const 처음 = await driver.getWindowHandle().catch(() => undefined);
  for (const 탭 of [...탭들].reverse()) {
    await driver.switchToWindow(탭);
    if ((await driver.execute('return document.visibilityState').catch(() => undefined)) === 'visible') return;
  }
  if (처음 !== undefined && 탭들.includes(처음)) await driver.switchToWindow(처음);
}

/**
 * 웹뷰 맥락이 뜰 때까지(10초) 기다려 그 맥락으로 바꾸고 보이는 탭에 붙어 할일을 돌린 뒤(던져도) 네이티브로 되돌린다.
 * 시험 대상 앱의 웹뷰(`WEBVIEW_<꾸러미>`)가 먼저고, 없으면 첫 웹뷰다 — Chrome 맞춤 탭(`WEBVIEW_chrome`)이 같이 떠 있을 수 있다.
 * 앱 것이 아닌 웹뷰를 기다리는 동안 Chrome 첫 실행 화면 · 알림 안내가 앞에 있으면 닫는다. 그 화면이 떠 있어도 WEBVIEW_chrome 이 목록에 있을 수 있어 맥락을 고르기 전에 본다.
 * 닫으면 10초를 새로 기다린다. Chrome 이 첫 실행 뒤 맞춤 탭을 여는 시간이 앞 기다림에 묻히지 않게 한다.
 * 안의 요소는 웹 케이스 순서로 찾는다(공통/2-명세선언 「Android 앱 케이스」 「범용 앱」)
 */
export async function 웹뷰에서<값>(driver: AppDriver, 할일: () => Promise<값>): Promise<값> {
  if (웹맥락.has(driver)) throw new Error('웹뷰에서 구간 안에서 웹뷰에서 를 또 부를 수 없다');
  const caps = driver.capabilities as Record<string, unknown> | undefined;
  const 앱웹뷰 = `WEBVIEW_${String(caps?.appPackage ?? caps?.['appium:appPackage'])}`;
  let 목록: string[] = [];
  let 웹: string | undefined;
  for (let 번 = 0; 번 < 크롬창상한; 번++) {
    let 닫았다 = false;
    await 될때까지(driver, async () => {
      목록 = await 맥락들(driver);
      웹 = 목록.find((x) => x === 앱웹뷰) ?? 목록.find((x) => x.startsWith('WEBVIEW'));
      // 앱 자기 웹뷰는 Chrome 과 상관없다. 로딩 애니메이션이 도는 웹뷰에서 화면 멈춤 기다림(10초)에 걸리지 않게 Chrome 확인을 건너뛴다
      if (웹 === 앱웹뷰) return true;
      닫았다 = await 움직이는화면에서(driver, () => 크롬첫화면닫기(driver));
      return 닫았다 || 웹 !== undefined;
    });
    if (!닫았다) break;
    웹 = undefined;
  }
  if (웹 === undefined) {
    throw new Error(`웹뷰 맥락이 10초 안에 뜨지 않았다(지금 맥락: ${목록.join(' · ')}) — 웹 화면이 안 열렸거나 앱이 웹뷰 디버깅을 켠 빌드가 아니다`);
  }
  await driver.switchContext(웹);
  웹맥락.set(driver, 웹);
  try {
    // 앱 자기 웹뷰는 화면 뒤에 숨은 웹뷰도 visible 로 읽힐 수 있어 chromedriver 가 고른 창을 그대로 쓴다
    if (웹 !== 앱웹뷰) await 보이는탭으로(driver);
    return await 할일();
  } finally {
    try {
      await driver.switchContext(네이티브);
      웹맥락.delete(driver);
    } catch (err) {
      // 되돌리기 실패가 케이스의 진짜 결과를 가리지 않게 알리기만 한다. 표시는 남겨 둔다 — 폰은 아직 웹 맥락이라 네이티브 부품이 엉뚱하게 돌지 않게
      console.error(`[kit] 웹뷰에서 네이티브로 되돌리지 못했다: ${글(err)}`);
    }
  }
}

// 웹뷰 안 자리 — CSS 화소 · 보이는 창 기준. 넓이로 웹뷰 상자에 맞추고, 높이는 Chrome 주소창을 뺄 때 쓴다
const 자리읽기 = 'const r = arguments[0].getBoundingClientRect(); return [r.x, r.y, r.width, r.height, window.innerWidth, window.innerHeight];';

async function 웹자리(driver: AppDriver, 요소: 웹요소): Promise<number[]> {
  const 읽기 = async (): Promise<number[]> => (await driver.execute(자리읽기, { [W3C요소]: 요소.id })) as number[];
  if (웹맥락.get(driver) === 요소.웹) return 읽기();
  // 구간이 끝난 뒤의 사진 — 그 웹 맥락에 잠깐 들어가 읽고 네이티브로 나온다
  await driver.switchContext(요소.웹);
  try {
    return await 읽기();
  } finally {
    await driver.switchContext(네이티브);
  }
}

/**
 * 웹 화면이 든 네이티브 상자. Chrome 은 웹 화면을 WebView 로 내보내지 않아(S21+ Chrome 159 · 2026-12-23) 화면 틀을 찾는다.
 * 앱 웹뷰의 요소는 Chrome 틀로 옮기지 않는다. 웹뷰가 안 보이면 맞춤 탭이 앞에 떠 가린 것이라 엉뚱한 곳을 짚는다. 못 찾은 요소는 번호가 비어 온다
 */
async function 웹상자(driver: AppDriver, 웹: string): Promise<{ 번호: string; 크롬: boolean }> {
  const 찾기 = async (주소: string): Promise<string | undefined> => (await driver.$(`android=new UiSelector().${주소}`).getElement()).elementId;
  const 웹뷰 = await 찾기('className("android.webkit.WebView")');
  if (웹뷰 !== undefined) return { 번호: 웹뷰, 크롬: false };
  const 틀 = 웹 === 'WEBVIEW_chrome' ? await 찾기('resourceIdMatches(".*:id/compositor_view_holder")') : undefined;
  if (틀 === undefined) throw new Error('웹뷰도 Chrome 화면 틀도 화면에 없다');
  return { 번호: 틀, 크롬: true };
}

/**
 * 웹뷰 요소가 걸린 단계 사진 — 폰 화면 전체를 네이티브로 찍고, 다룬 웹 요소는 웹뷰 상자 안 폰 화소로 옮겨 표시한다.
 * 웹 요소 자리를 못 읽으면 맨 사진이다. ponytail: 화면에 웹뷰가 여럿이면 첫 웹뷰 상자로 옮긴다 — 어긋나는 앱이 나오면 맥락의 웹뷰를 고른다
 */
export async function 웹뷰사진(driver: AppDriver, path: string, 요소: 웹요소 | undefined): Promise<void> {
  let 안: number[] | undefined;
  if (요소 !== undefined) {
    try {
      안 = await 웹자리(driver, 요소);
    } catch (err) {
      console.error(`[kit] 웹 요소 자리를 읽지 못했다: ${글(err)}`);
    }
  }
  // 웹뷰 상자 찾기를 다룬 요소로 적지 않게 — 사진 뒤에도 절차의 마지막 요소는 케이스가 다룬 웹 요소다
  const scope = stepScope.getStore();
  const 앞요소 = scope?.마지막요소;
  try {
    await 네이티브에서(driver, async () => {
      let 자리: 상자 | undefined;
      if (안 !== undefined && 안[4]! > 0) {
        try {
          const 틀 = await 웹상자(driver, 요소!.웹);
          const r = await driver.getElementRect(틀.번호);
          const 배 = r.width / 안[4]!;
          // Chrome 화면 틀에는 주소창이 들어 있다. 웹 화면은 틀의 아래쪽 끝에 붙어, 아래에서 웹 화면 높이를 뺀 곳이 맨 위다(주소창이 접혀도 맞다)
          const 위 = 틀.크롬 ? r.y + r.height - 안[5]! * 배 : r.y;
          // 화면 키보드가 뜨면 틀만 줄고 웹 화면 높이는 그대로라 맨 위가 틀 밖으로 나간다
          if (위 < r.y - 2 * 배) throw new Error('화면 키보드가 떠 있어 웹 요소 자리를 옮기지 못한다');
          자리 = { x: r.x + 안[0]! * 배, y: 위 + 안[1]! * 배, width: 안[2]! * 배, height: 안[3]! * 배 };
        } catch (err) {
          console.error(`[kit] 웹뷰 상자를 찾지 못했다: ${글(err)}`);
        }
      }
      await 앱사진(driver, path, undefined, 자리);
    });
  } finally {
    if (scope) scope.마지막요소 = 앞요소;
  }
}
