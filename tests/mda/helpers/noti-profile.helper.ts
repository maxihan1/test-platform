import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 보이나, 사라질때까지, 요소안에서밀기, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 꾸러미, 누르기, 목록안글자포함, 앱id } from './app.helper.js';
import { 부모안글자들, 부모안id } from './locator.helper.js';
import { 프로필글자까지굴리기 } from './profile.helper.js';
import { 프로필탭설정화면, type 탭스위치 } from '../pages/profile-tabs.page.js';
import { 프로필항목화면 } from '../pages/profile-fields.page.js';

type 요청버튼 = '확정' | '삭제';

const 요청버튼id: Record<요청버튼, string> = { 확정: 'notification_approve', 삭제: 'notification_decline' };
const 알림글칸 = `new UiSelector().resourceId("${꾸러미}:id/text")`;
const 알림목록 = 앱id('list');
const 요청아바타 = (이름: string): string => `~${이름} 님의 프로필로 이동`;

export async function 팔로우요청알림까지굴리기(driver: AppDriver, 이름: string, 최대 = 10): Promise<boolean> {
  for (let 번 = 0; 번 <= 최대; 번 += 1) {
    if (await 보이나(driver, 요청아바타(이름))) return true;
    if (번 < 최대) await 요소안에서밀기(driver, 알림목록, '위');
  }
  return 뜰때까지(driver, 요청아바타(이름), 3_000);
}

async function 요청알림아래요소(driver: AppDriver, 이름: string, 칸: string): Promise<앱요소 | undefined> {
  if (!(await 뜰때까지(driver, 요청아바타(이름), 5_000))) return undefined;
  const 기준 = (await driver.$(요청아바타(이름)).getLocation()).y;
  const 후보: { 요소: 앱요소; y: number }[] = [];
  for (const 요소 of await driver.$$(앱id(칸)).getElements()) {
    const y = (await 요소.getLocation()).y;
    if (y > 기준) 후보.push({ 요소, y });
  }
  후보.sort((가, 나) => 가.y - 나.y);
  return 후보[0]?.요소;
}

export async function 팔로우요청알림글읽기(driver: AppDriver, 이름: string): Promise<string> {
  const 요소 = await 요청알림아래요소(driver, 이름, 'text');
  return 요소 === undefined ? '' : 요소.getText();
}

export async function 팔로우요청버튼보이나(driver: AppDriver, 이름: string, 버튼: 요청버튼): Promise<boolean> {
  const 요소 = await 요청알림아래요소(driver, 이름, 요청버튼id[버튼]);
  return 요소 !== undefined && (await 요소.isDisplayed());
}

export async function 팔로우요청버튼누르기(driver: AppDriver, 이름: string, 버튼: 요청버튼): Promise<void> {
  const 요소 = await 요청알림아래요소(driver, 이름, 요청버튼id[버튼]);
  if (요소 === undefined) throw new Error(`${이름} 팔로우 요청 알림의 [${버튼}] 버튼을 못 찾았다`);
  await 요소.click();
}

export async function 팔로우요청알림누르기(driver: AppDriver, 이름: string): Promise<void> {
  const 요소 = await 요청알림아래요소(driver, 이름, 'text');
  if (요소 === undefined) throw new Error(`${이름} 팔로우 요청 알림 문구를 못 찾았다`);
  await 요소.click();
}

export async function 맨위알림에글자뜰때까지(driver: AppDriver, 글자: string, 시간 = 30_000): Promise<boolean> {
  if (!(await 뜰때까지(driver, 알림목록, 15_000))) return false;
  return 될때까지(
    driver,
    async () => {
      await 요소안에서밀기(driver, 알림목록, '아래');
      const 맨위 = (await 부모안글자들(driver, 'list', 알림글칸, 1))[0] ?? '';
      return 맨위.includes(글자);
    },
    시간,
  );
}

export async function 둘러보기영역부제들(driver: AppDriver, 칸: 'discover_hashtags' | 'discover_news', 시간 = 15_000): Promise<string[]> {
  if (!(await 뜰때까지(driver, 부모안id(칸, 'subtitle'), 시간))) return [];
  return 부모안글자들(driver, 칸, `new UiSelector().resourceId("${꾸러미}:id/subtitle")`, 10);
}

export async function 해시태그줄메뉴열기(driver: AppDriver, 태그: string): Promise<void> {
  const 줄 = await 줄찾기(driver, 태그.replace(/^#/, ''), { 목록: 'list' });
  await 줄.$(앱id('options_btn')).click();
  if (!(await 뜰때까지(driver, 'id=android:id/title', 10_000))) throw new Error(`"${태그}" 줄 해제 버튼을 눌렀지만 메뉴가 안 떴다`);
}

export async function 스낵바사라질때까지(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 사라질때까지(driver, 앱id('snackbar_text'), 시간);
}

export async function 프로필탭줄보이나(driver: AppDriver, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 부모안id('scrollable_content', 'tabbar'), 시간);
}

export async function 프로필탭스위치맞추기(driver: AppDriver, 이름: 탭스위치, 켜기: boolean): Promise<void> {
  const 탭설정 = new 프로필탭설정화면(driver);
  if (!(await 탭설정.스위치보이나(이름, 10_000))) throw new Error(`[Profile tab settings] 화면에 [${이름}] 스위치가 안 보인다`);
  if ((await 탭설정.스위치켜졌나(이름)) === 켜기) return;
  await 탭설정.스위치누르기(이름);
  if (!(await 될때까지(driver, async () => (await 탭설정.스위치켜졌나(이름)) === 켜기, 10_000))) {
    throw new Error(`[${이름}] 스위치를 눌렀지만 ${켜기 ? '켜진' : '꺼진'} 상태가 안 됐다`);
  }
}

export async function 프로필탭스위치제목으로맞추기(driver: AppDriver, 이름: 탭스위치, 켜기: boolean): Promise<void> {
  const 탭설정 = new 프로필탭설정화면(driver);
  if ((await 탭설정.제목줄스위치켜졌나(이름)) === 켜기) return;
  await 탭설정.제목줄스위치누르기(이름);
  if (!(await 될때까지(driver, async () => (await 탭설정.제목줄스위치켜졌나(이름)) === 켜기, 10_000))) {
    throw new Error(`[${이름}] 스위치를 눌렀지만 ${켜기 ? '켜진' : '꺼진'} 상태가 안 됐다`);
  }
}

export async function 첫째항목될때까지(driver: AppDriver, 라벨: string, 시간 = 10_000): Promise<string> {
  const 항목 = new 프로필항목화면(driver);
  let 첫째 = '';
  await 될때까지(
    driver,
    async () => {
      첫째 = (await 항목.항목라벨들())[0] ?? '';
      return 첫째 === 라벨;
    },
    시간,
  );
  return 첫째;
}

export async function 컬렉션아래글읽기(driver: AppDriver, 이름: string, 칸 = 'author'): Promise<string> {
  const 제목 = `android=new UiSelector().resourceId("${꾸러미}:id/title").text(${JSON.stringify(이름)})`;
  if (!(await 뜰때까지(driver, 제목, 10_000))) return '';
  const 기준 = (await driver.$(제목).getLocation()).y;
  const 후보: { 요소: 앱요소; y: number }[] = [];
  for (const 요소 of await driver.$$(앱id(칸)).getElements()) {
    const y = (await 요소.getLocation()).y;
    if (y > 기준) 후보.push({ 요소, y });
  }
  후보.sort((가, 나) => 가.y - 나.y);
  return 후보[0] === undefined ? '' : 후보[0].요소.getText();
}

export async function 프로필컬렉션열기(driver: AppDriver, 글자: string): Promise<void> {
  if (!(await 프로필글자까지굴리기(driver, 글자))) throw new Error(`프로필 [추천] 탭에 "${글자}" 가 든 컬렉션 줄이 안 보인다`);
  await 누르기(driver, 목록안글자포함(글자));
}

export async function 컬렉션메뉴열기(driver: AppDriver): Promise<void> {
  await 누르기(driver, '~추가 옵션');
  if (!(await 뜰때까지(driver, 'id=android:id/title', 10_000))) throw new Error('컬렉션 화면 [추가 옵션]을 눌렀지만 메뉴가 안 떴다');
}


