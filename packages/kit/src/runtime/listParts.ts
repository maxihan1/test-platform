// 앱 목록 부품 — 굴릴 목록을 골라 글자 찾기 · 글자로 목록 줄 하나 고르기. appParts.ts 가 300줄을 넘어 떼어 냈다 (도메인/러너 §5.2 "목록 안 요소")

import type { AppDriver } from './app.js';
import type { 앱요소 } from './appParts.js';
import { 네이티브전용 } from './webview.js';

/** 어느 목록을 몇 번까지 굴리나 — 목록은 resource-id(꾸러미 없는 짧은 꼴도 된다). 안 주면 굴릴 수 있는 첫 목록이다 */
export interface 목록설정 {
  목록?: string;
  최대?: number;
}

const 정규식글 = (글: string): string => 글.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

function 목록고르개(부품: string, 설정: 목록설정): string {
  if (설정.최대 !== undefined && (!Number.isInteger(설정.최대) || 설정.최대 < 1 || 설정.최대 > 100)) {
    throw new Error(`${부품} — 최대는 1~100 의 정수다: ${String(설정.최대)}`);
  }
  if (설정.목록 === undefined) return 'new UiSelector().scrollable(true).instance(0)';
  // 긴 꼴(com.shop:id/list)은 그대로, 짧은 꼴은 꾸러미가 붙었든 안 붙었든 맞춘다(Compose testTag 는 꾸러미가 없다)
  const 이름 = 설정.목록.includes(':id/') ? 정규식글(설정.목록) : `(.*:id/)?${정규식글(설정.목록)}`;
  return `new UiSelector().resourceIdMatches(${JSON.stringify(`^${이름}$`)})`;
}

/**
 * 굴려야 보이는 요소 — 목록을 그 글자가 보일 때까지 굴린다. 화면 밖 요소는 찾기부터 실패한다.
 * 탭 줄과 글 목록이 같이 있는 화면은 첫 목록이 탭 줄이라 `목록` 을 준다 (도메인/러너 §5.2 "목록 안 요소")
 */
export async function 스크롤해서찾기(driver: AppDriver, 글자: string, 설정: 목록설정 = {}): Promise<앱요소> {
  네이티브전용(driver, '스크롤해서찾기');
  const 횟수 = 설정.최대 === undefined ? '' : `.setMaxSearchSwipes(${설정.최대})`;
  const 선택자 = `android=new UiScrollable(${목록고르개('스크롤해서찾기', 설정)})${횟수}.scrollIntoView(new UiSelector().textContains(${JSON.stringify(글자)}))`;
  // 한 번만 묻는다 — 이 선택자는 물을 때마다 목록을 처음부터 굴려, 되풀이해 기다리면 없는 글자에 케이스 제한 시간을 다 쓴다
  let 요소 = await driver.$(선택자).getElement();
  // UiScrollable 은 글자를 못 찾으면 목록 자체를 준다. 그대로 주면 "있나" 판정이 거짓 Pass 다(MDA 작성 #16183). 그 안을 한 번 더 본다
  if (요소.elementId !== undefined && !(await 요소.getText()).includes(글자)) {
    요소 = await 요소.$(`android=new UiSelector().textContains(${JSON.stringify(글자)})`).getElement();
  }
  if (요소.elementId === undefined) throw new Error(`「${글자}」가 든 요소를 굴려도 찾지 못했다`); // words-ok: appParts.ts 에서 옮긴 기존 오류 문구
  return 요소;
}

/** XPath 글 값 — 두 따옴표가 다 든 글은 못 싼다 */
function 구조식글(부품: string, 글: string): string {
  if (!글.includes('"')) return `"${글}"`;
  if (!글.includes("'")) return `'${글}'`;
  throw new Error(`${부품} — 큰따옴표와 작은따옴표가 다 든 글자는 못 찾는다: ${글}`);
}

/**
 * 그 글자가 든 목록 줄(목록 바로 아래 요소) 하나 — 줄마다 같은 id 인 버튼은 돌려받은 줄의 `$('id=…')` 로 그 줄 안에서만 찾는다.
 * 굴려서 보이게 한 뒤 화면 구조식으로 줄을 고른다. 구조식은 여기에만 있고 케이스는 쓰지 않는다 (도메인/러너 §5.2 "목록 안 요소")
 */
export async function 줄찾기(driver: AppDriver, 글자: string, 설정: 목록설정 = {}): Promise<앱요소> {
  네이티브전용(driver, '줄찾기');
  await 스크롤해서찾기(driver, 글자, 설정);
  const 글 = 구조식글('줄찾기', 글자);
  const 목록 =
    설정.목록 === undefined
      ? '(//*[@scrollable="true"])[1]'
      : `//*[@resource-id=${구조식글('줄찾기', 설정.목록)} or @resource-id=concat(substring-before(@resource-id, ":id/"), ":id/", ${구조식글('줄찾기', 설정.목록)})]`;
  const 줄들 = await driver.$$(`${목록}/*[contains(@text, ${글}) or .//*[contains(@text, ${글})]]`).getElements();
  if (줄들.length === 0) throw new Error(`"${글자}" 가 든 목록 줄을 찾지 못했다`);
  // "글 1" 은 "글 10" 줄에도 든다 — 엉뚱한 줄의 버튼을 누르지 않게 하나만 맞을 때만 준다
  if (줄들.length > 1) throw new Error(`"${글자}" 가 든 목록 줄이 화면에 ${줄들.length}개다. 그 줄에만 있는 더 긴 글자로 찾는다`);
  return 줄들[0]!;
}
