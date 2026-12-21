// 앱 목록 부품 — 굴릴 목록을 골라 글자 찾기 · 글자로 목록 줄 하나 고르기. appParts.ts 가 300줄을 넘어 떼어 냈다 (도메인/러너 §5.2 "목록 안 요소")

import type { AppDriver } from './app.js';
import type { 앱요소 } from './appParts.js';
import { 네이티브전용 } from './webview.js';

/** 어느 목록을 몇 번까지 굴리나 — 목록은 resource-id(꾸러미 없는 짧은 형태도 된다). 안 주면 굴릴 수 있는 첫 목록이다 */
export interface 목록설정 {
  목록?: string;
  최대?: number;
}

const 정규식글 = (글: string): string => 글.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');

/** UiScrollable 의 기본 횟수와 같다 — 한 쪽으로 이만큼 밀어도 없으면 반대쪽을 본다 */
const 기본횟수 = 30;
/** 한 번에 미는 정도 — 앞 화면의 마지막 줄이 다음 화면에도 남아 그 줄 글자를 놓치지 않는다 */
const 한번 = 0.6;
/** 접힌 헤더 영역을 다시 펼 때 위로 당기는 정도 */
const 조금 = 0.15;
/** 가장자리에 걸친 요소를 안으로 들일 때 미는 정도 — 아래로 찾은 요소는 대개 아래 가장자리에 걸려, 헤더 영역을 펴려 당길 여유까지 남긴다 */
const 안으로 = 조금 * 2;

function 목록고르개(부품: string, 설정: 목록설정): string {
  if (설정.최대 !== undefined && (!Number.isInteger(설정.최대) || 설정.최대 < 1 || 설정.최대 > 100)) {
    throw new Error(`${부품} — 최대는 1~100 의 정수다: ${String(설정.최대)}`);
  }
  if (설정.목록 === undefined) return 'new UiSelector().scrollable(true).instance(0)';
  // 긴 형태(com.shop:id/list)는 그대로, 짧은 형태는 꾸러미가 붙었든 안 붙었든 맞춘다(Compose testTag 는 꾸러미가 없다)
  const 이름 = 설정.목록.includes(':id/') ? 정규식글(설정.목록) : `(.*:id/)?${정규식글(설정.목록)}`;
  return `new UiSelector().resourceIdMatches(${JSON.stringify(`^${이름}$`)})`;
}

interface 칸 {
  위: number;
  아래: number;
}

async function 자리(요소: 앱요소): Promise<칸> {
  const [{ y }, { height }] = await Promise.all([요소.getLocation(), 요소.getSize()]);
  return { 위: y, 아래: y + height };
}

/**
 * 목록 안에서 글자가 든 요소를 보이게 하고 그 요소와 목록을 준다.
 * UiScrollable.scrollIntoView 를 쓰지 않는다 — 지금 화면에 없으면 목록을 처음으로 되감고 찾아, 한 화면 밖 버튼을 찾으려 줄을 다시 찾으면 줄이 또 위로 밀려났다(MDA 작성 #16183 UI-CARD-016 · 018).
 * 지금 자리에서 아래로 한 번씩 밀며 보고, 끝까지 없으면 위로 올라가며 본다
 */
async function 보이게하기(driver: AppDriver, 부품: string, 글자: string, 설정: 목록설정): Promise<{ 요소: 앱요소; 목록: 앱요소 }> {
  const 목록주소 = 목록고르개(부품, 설정);
  const 목록 = await driver.$(`android=${목록주소}`).getElement();
  if (목록.elementId === undefined) throw new Error(`${부품} — 굴릴 목록이 화면에 없다: ${설정.목록 ?? '굴릴 수 있는 첫 목록'}`);
  // 목록 안 자손만 묻는다 — 목록 밖(탭 줄 · 제목)의 같은 글자를 주지 않고, 못 찾으면 목록 자체도 주지 않는다
  const 지금본다 = async (): Promise<앱요소 | undefined> => {
    const 요소 = await driver.$(`android=${목록주소}.childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`).getElement();
    return 요소.elementId === undefined ? undefined : 요소;
  };
  // 더 밀 수 있으면 true 다(UiAutomator2 mobile: scrollGesture)
  const 민다 = async (쪽: 'down' | 'up', 정도: number): Promise<boolean> =>
    (await driver.execute('mobile: scrollGesture', { elementId: 목록.elementId, direction: 쪽, percent: 정도 })) === true;

  // 민 뒤에는 다시 본다 — RecyclerView 는 밀면 요소를 다른 줄에 다시 써서 앞 요소를 그대로 주면 낡았거나 엉뚱한 줄이다
  const 다시본다 = async (): Promise<앱요소> => {
    const 요소 = await 지금본다();
    if (요소 === undefined) throw new Error(`${부품} — 「${글자}」가 든 요소를 다 보이게 민 뒤 다시 보이지 않는다`);
    return 요소;
  };

  const 횟수 = 설정.최대 ?? 기본횟수;
  let 요소 = await 지금본다();
  let 찾은쪽: 'down' | 'up' | undefined;
  let 내린수 = 0;
  // 실제로 내려갔나 · 마지막 위 밀기 뒤에도 위가 남았나 — 목록 맨 위에서 위로 밀면 당겨서 새로고침이 돼 목록이 바뀐다
  let 내려갔다 = false;
  let 위가남았다 = false;
  for (const 쪽 of ['down', 'up'] as const) {
    // 위로는 아래로 민 만큼 더 간다 — 시작 자리보다 위에 있는 글자도 본다(끝없는 피드는 아래 끝이 없어 늘 최대만큼 내려간다)
    const 상한 = 쪽 === 'down' ? 횟수 : 횟수 + 내린수;
    for (let 번 = 0; 요소 === undefined && 번 < 상한; 번 += 1) {
      const 더있다 = await 민다(쪽, 한번);
      if (쪽 === 'down') {
        내린수 += 1;
        내려갔다 ||= 더있다;
      } else 위가남았다 = 더있다;
      요소 = await 지금본다();
      if (요소 !== undefined) 찾은쪽 = 쪽;
      if (!더있다) break;
    }
    if (요소 !== undefined) break;
  }
  if (요소 === undefined) throw new Error(`「${글자}」가 든 요소를 굴려도 찾지 못했다`); // words-ok: appParts.ts 에서 옮긴 기존 오류 문구

  // 목록 가장자리에 걸친 요소는 잘린 채 보인다 — 6px 만 보이는 아바타를 누르면 옆 줄이 열렸다(UI-NOTI-007). 그쪽으로 조금 밀어 다 보이게 한다.
  // 위 가장자리는 위로 밀어 보이게 했고 위가 남았을 때만 민다. ponytail: 굴리지 않고 보인 요소가 위 가장자리에 잘려 있으면 그대로 준다 — 목록이 맨 위인지 밀어 보지 않고는 몰라서다
  const 틀 = await 자리(목록);
  const 칸 = await 자리(요소);
  let 아래로찾았다 = 찾은쪽 === 'down';
  if (칸.아래 >= 틀.아래 - 1) {
    // ||= 오른쪽에 두면 이미 내려갔을 때 밀기를 건너뛴다
    const 더있다 = await 민다('down', 안으로);
    내려갔다 ||= 더있다;
    아래로찾았다 = true;
    요소 = await 다시본다();
  } else if (칸.위 <= 틀.위 + 1 && 찾은쪽 === 'up' && 위가남았다) {
    await 민다('up', 안으로);
    요소 = await 다시본다();
  }
  // 아래로 밀면 접히는 헤더 영역(탭 줄 · 검색 막대)이 있다 — 다음 동작이 그 탭을 못 누른다(UI-NOTI 10건). 위로 조금 당겨 다시 편다.
  // 실제로 내려간 목록에서, 당겨도 요소가 목록 안에 남을 때만 당긴다. ponytail: 위로 당길 때 바로 펴지는 헤더 영역(enterAlways)만 펴진다. 맨 위에서만 펴지는 앱은 케이스가 목록을 맨 위로 굴린다
  if (아래로찾았다 && 내려갔다 && (await 자리(요소)).아래 + (틀.아래 - 틀.위) * 조금 < 틀.아래) {
    await 민다('up', 조금);
    요소 = await 다시본다();
    // 펴진 헤더 영역만큼 목록이 내려와 요소가 다시 아래 가장자리에 걸칠 수 있다 — 그때는 요소를 다 보이게 하는 쪽을 택한다
    if ((await 자리(요소)).아래 >= (await 자리(목록)).아래 - 1) {
      await 민다('down', 조금);
      요소 = await 다시본다();
    }
  }
  return { 요소, 목록 };
}

/**
 * 굴려야 보이는 요소 — 목록을 그 글자가 보일 때까지 굴린다. 화면 밖 요소는 찾기부터 실패한다.
 * 탭 줄과 글 목록이 같이 있는 화면은 첫 목록이 탭 줄이라 `목록` 을 준다 (도메인/러너 §5.2 "목록 안 요소")
 */
export async function 스크롤해서찾기(driver: AppDriver, 글자: string, 설정: 목록설정 = {}): Promise<앱요소> {
  네이티브전용(driver, '스크롤해서찾기');
  return (await 보이게하기(driver, '스크롤해서찾기', 글자, 설정)).요소;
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
  const 글 = 구조식글('줄찾기', 글자);
  await 보이게하기(driver, '줄찾기', 글자, 설정);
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
