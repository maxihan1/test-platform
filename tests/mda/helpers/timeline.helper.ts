import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 뜰때까지, 보이나, 스크롤해서찾기, 요소안에서밀기, 줄찾기, type 앱요소 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 동작화면 } from '../pages/behavior.page.js';
import { 글쓰기투표 } from '../pages/compose-poll.page.js';
import { 글쓰기화면 } from '../pages/compose.page.js';
import { 둘러보기화면 } from '../pages/explore.page.js';
import { 홈화면 } from '../pages/home.page.js';
import { 프로필화면 } from '../pages/profile.page.js';
import { 신고화면 } from '../pages/report.page.js';
import { 검색입력화면 } from '../pages/search.page.js';
import { 설정화면 } from '../pages/settings.page.js';
import { 글메뉴 } from '../pages/status-menu.page.js';
import { 꾸러미, 목록안글자포함, 못찾음인가, 밀며보일때까지, 앱id, 찾기오류다시던지기 } from './app.helper.js';
import { 부모안id } from './locator.helper.js';
import { 홈목록에들었나, type 계정 } from './mastodon-api.helper.js';

export async function 첫글메뉴열기(driver: AppDriver): Promise<void> {
  const 더보기 = 부모안id('list', 'more');
  if (!(await 뜰때까지(driver, 더보기, 15_000))) throw new Error('목록 첫 글 카드의 [추가 옵션] 버튼이 안 보인다');
  await driver.$(더보기).click();
  if (!(await new 글메뉴(driver).떴나())) throw new Error('첫 글 카드의 [추가 옵션]을 눌렀지만 메뉴가 안 떴다');
}

export async function 동작스위치맞추기(driver: AppDriver, 제목: string, 켜기: boolean): Promise<boolean> {
  await 홈으로(driver);
  const 설정 = new 설정화면(driver);
  await 설정.홈에서열기();
  await 설정.동작열기();
  const 동작 = new 동작화면(driver);
  const 전 = await 동작.스위치켜졌나(제목);
  if (전 !== 켜기) {
    await 동작.항목누르기(제목);
    if (!(await 될때까지(driver, async () => (await 동작.스위치켜졌나(제목)) === 켜기, 10_000))) throw new Error(`[${제목}] 스위치가 ${켜기 ? '켜짐' : '꺼짐'}으로 안 바뀌었다`);
  }
  await 홈으로(driver);
  return 전;
}

export async function 위쪽글읽기(driver: AppDriver, 글자: string, 목록 = 'list'): Promise<string> {
  const 줄 = await 줄찾기(driver, 글자, { 목록 });
  const 기준 = (await 줄.getLocation()).y;
  let 고른 = '';
  let 고른y = -1;
  for (const 칸 of await driver.$$(앱id('text')).getElements()) {
    const y = (await 칸.getLocation()).y;
    if (y < 기준 && y > 고른y) {
      고른y = y;
      고른 = await 칸.getText();
    }
  }
  return 고른;
}

export async function 설명까지굴리기(driver: AppDriver, 설명: string, 목록 = 'list'): Promise<앱요소 | undefined> {
  if (!(await 밀며보일때까지(driver, 목록, `~${설명}`))) return undefined;
  return driver.$(`~${설명}`).getElement();
}

export async function 힌트읽기(driver: AppDriver, 주소: string): Promise<string> {
  if (!(await 뜰때까지(driver, 주소, 10_000))) return '';
  return (await driver.$(주소).getAttribute('hint')) ?? '';
}

export async function 글신고열기(driver: AppDriver, 글자: string): Promise<void> {
  await 홈으로(driver);
  const 홈 = new 홈화면(driver);
  await 목록에글자보일때까지(driver, 글자, () => 홈.당겨서새로고침());
  await 홈.추가옵션누르기(글자);
  await new 글메뉴(driver).항목포함누르기('신고');
  if (!(await new 신고화면(driver).떴나())) throw new Error(`"${글자}" 글 메뉴의 신고를 눌렀지만 [신고] 화면이 안 떴다`);
}

export async function 맞춤탭떴나(driver: AppDriver, 시간 = 20_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()) === 'com.android.chrome' && (await driver.getCurrentActivity()).includes('CustomTab'), 시간);
}

export async function 브라우저앱떴나(driver: AppDriver, 시간 = 20_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()) === 'com.android.chrome' && !(await driver.getCurrentActivity()).includes('CustomTab'), 시간);
}

export async function 앞앱떴나(driver: AppDriver, 앱꾸러미: string, 시간 = 20_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()) === 앱꾸러미, 시간);
}

export async function 고정글수세기(driver: AppDriver, 밀기 = 12): Promise<number> {
  const 모두보기 = `android=new UiSelector().text("View all pinned posts")`;
  const 본문들 = new Set<string>();
  for (let 번 = 0; 번 <= 밀기; 번 += 1) {
    const 칸위치: { 글: string; y: number }[] = [];
    for (const 칸 of await driver.$$(앱id('text')).getElements()) 칸위치.push({ 글: await 칸.getText(), y: (await 칸.getLocation()).y });
    for (const 배지 of await driver.$$(프로필화면.고정배지).getElements()) {
      if ((await 배지.getText()) !== 'Pinned') continue;
      const y = (await 배지.getLocation()).y;
      const 아래글 = 칸위치.filter((칸) => 칸.y > y).sort((가, 나) => 가.y - 나.y)[0];
      if (아래글 !== undefined) 본문들.add(아래글.글);
    }
    if (await 보이나(driver, 모두보기)) await driver.$(모두보기).click();
    else if (번 < 밀기) await driver.swipe({ direction: 'up', percent: 0.3, duration: 1_500, scrollableElement: driver.$(프로필화면.스크롤) });
  }
  return 본문들.size;
}

export async function 탭줄로돌아가기(driver: AppDriver, 최대 = 6): Promise<void> {
  const 탭 = new 하단탭(driver);
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    if (번 === 0 ? await 보이나(driver, 탭.주소('홈')) : await 탭.보이나('홈', 1_500)) return;
    if ((await driver.getCurrentPackage()) === 꾸러미) await driver.back();
    else await driver.activateApp(꾸러미);
  }
  if (!(await 탭.보이나('홈', 5_000))) throw new Error(`뒤로 가기를 ${String(최대)}번 눌렀지만 하단 탭이 안 보인다`);
}

export async function 홈으로(driver: AppDriver): Promise<void> {
  await 탭줄로돌아가기(driver);
  await new 홈화면(driver).열기();
}

export async function 홈떠난사이새글받고돌아오기(driver: AppDriver, 회원: 계정, 새글올리기: () => Promise<void>, 마지막글: string): Promise<void> {
  const 홈 = new 홈화면(driver);
  await 홈.당겨서새로고침();
  for (let 번 = 0; 번 < 3; 번 += 1) await 홈.아래로굴리기();
  await new 둘러보기화면(driver).열기();
  await 새글올리기();
  if (!(await 될때까지(driver, () => 홈목록에들었나(회원, 마지막글), 30_000))) throw new Error(`서버 홈 목록에 "${마지막글}" 글이 30초 안에 안 들어왔다`);
  await 홈.탭.누르기('홈');
}

export async function 사람프로필로(driver: AppDriver, 사용자명: string): Promise<void> {
  await 탭줄로돌아가기(driver);
  const 둘러보기 = new 둘러보기화면(driver);
  await 둘러보기.열기();
  await 둘러보기.검색창누르기();
  const 검색 = new 검색입력화면(driver);
  await 검색.검색어넣기(사용자명);
  await 검색.사람결과누르기(사용자명);
  if (!(await new 프로필화면(driver).떴나())) throw new Error(`${사용자명} 프로필 머리가 안 보인다`);
}

const 고정글배지 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/badge").text("Pinned"))`;

export async function 목록에글자보일때까지(driver: AppDriver, 글자: string, 새로고침: () => Promise<void>, 시간 = 30_000): Promise<boolean> {
  return 될때까지(
    driver,
    async () => {
      if (await 뜰때까지(driver, 목록안글자포함(글자), 3_000)) return true;
      if ((await 보이나(driver, 고정글배지)) && (await 목록글자있나(driver, 글자, 'list', 3))) return true;
      await 새로고침();
      return false;
    },
    시간,
  );
}

export async function 목록글자찾기(driver: AppDriver, 글자: string, 목록 = 'list', 최대 = 8): Promise<앱요소 | undefined> {
  try {
    const 요소 = await 스크롤해서찾기(driver, 글자, { 목록, 최대 });
    return (await 요소.getText()).includes(글자) ? 요소 : undefined;
  } catch (err) {
    if (못찾음인가(err)) return undefined;
    return 찾기오류다시던지기(err, '목록 요소 찾기');
  }
}

export async function 밀며글자찾기(driver: AppDriver, 글자: string, 목록 = 'list', 최대 = 12): Promise<앱요소 | undefined> {
  const 주소 = 목록안글자포함(글자, 목록);
  for (let 번 = 0; 번 <= 최대; 번 += 1) {
    if (await 보이나(driver, 주소)) return driver.$(주소).getElement();
    if (번 < 최대) await 요소안에서밀기(driver, 앱id(목록), '위');
  }
  return undefined;
}

export async function 프로필글까지굴리기(driver: AppDriver, 글자: string, _시간?: number): Promise<boolean> {
  return 밀며보일때까지(driver, 'scroller', `android=new UiSelector().resourceId("${꾸러미}:id/scroller").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`, 20);
}

export async function 목록글자있나(driver: AppDriver, 글자: string, 목록 = 'list', 최대 = 8): Promise<boolean> {
  return (await 목록글자찾기(driver, 글자, 목록, 최대)) !== undefined;
}

export async function 줄안요소(driver: AppDriver, 글자: string, 이름: string, 목록 = 'list'): Promise<앱요소 | undefined> {
  try {
    const 줄 = await 줄찾기(driver, 글자, { 목록 });
    return (await 줄.$$(앱id(이름)).getElements())[0];
  } catch (err) {
    if (못찾음인가(err)) return undefined;
    return 찾기오류다시던지기(err, '목록 요소 찾기');
  }
}

export async function 줄안요소보이나(driver: AppDriver, 글자: string, 이름: string, 목록 = 'list'): Promise<boolean> {
  const 요소 = await 줄안요소(driver, 글자, 이름, 목록);
  return 요소 !== undefined && (await 요소.isDisplayed());
}

export async function 줄안글읽기(driver: AppDriver, 글자: string, 이름: string, 목록 = 'list'): Promise<string> {
  const 요소 = await 줄안요소(driver, 글자, 이름, 목록);
  return 요소 === undefined ? '' : 요소.getText();
}

export async function 투표글화면으로올리기(driver: AppDriver, 본문: string, 항목들: readonly string[]): Promise<void> {
  await 홈으로(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  await 글쓰기.홈에서열기();
  await 글쓰기.본문넣기(본문);
  const 투표 = new 글쓰기투표(driver);
  await 투표.켜기();
  for (const [번, 항목] of 항목들.entries()) {
    if (번 >= (await 투표.옵션수())) await 투표.옵션추가누르기();
    await 투표.옵션넣기(번 + 1, 항목);
  }
  await 글쓰기.게시누르기();
  if (!(await new 홈화면(driver).떴나(20_000))) throw new Error('투표 글 [게시]를 눌렀지만 [홈] 화면으로 안 돌아왔다');
}

export async function 글카드요소(driver: AppDriver, 글자: string, 이름: string, 쪽: '위' | '아래', 목록 = 'list'): Promise<앱요소> {
  for (let 번 = 0; 번 < 2; 번 += 1) {
    const 줄 = await 줄찾기(driver, 글자, { 목록 });
    const 안 = await 줄.$$(앱id(이름)).getElements();
    if (안[0] !== undefined) return 안[0];
    const 기준 = (await 줄.getLocation()).y;
    const 후보: { 요소: 앱요소; y: number }[] = [];
    for (const 요소 of await driver.$$(앱id(이름)).getElements()) {
      const y = (await 요소.getLocation()).y;
      if (쪽 === '아래' ? y > 기준 : y < 기준) 후보.push({ 요소, y });
    }
    후보.sort((가, 나) => (쪽 === '아래' ? 가.y - 나.y : 나.y - 가.y));
    if (후보[0] !== undefined) return 후보[0].요소;
    await 요소안에서밀기(driver, 앱id(목록), 쪽 === '아래' ? '위' : '아래');
  }
  throw new Error(`"${글자}" 글 카드의 ${이름} 을(를) 찾지 못했다`);
}

async function 요소y들(driver: AppDriver, 이름: string): Promise<{ 요소: 앱요소; y: number }[]> {
  const 모음: { 요소: 앱요소; y: number }[] = [];
  for (const 요소 of await driver.$$(앱id(이름)).getElements()) 모음.push({ 요소, y: (await 요소.getLocation()).y });
  return 모음;
}

export async function 글카드아래요소(driver: AppDriver, 글자: string, 이름: string, 목록 = 'list', 최대 = 3): Promise<앱요소> {
  await 줄찾기(driver, 글자, { 목록 });
  for (let 번 = 0; 번 <= 최대; 번 += 1) {
    const 글칸 = driver.$(목록안글자포함(글자, 목록));
    const 기준 = (await 글칸.isExisting()) ? (await 글칸.getLocation()).y : Number.NEGATIVE_INFINITY;
    const 다음머리 = Math.min(Number.POSITIVE_INFINITY, ...(await 요소y들(driver, 'clickable_thing')).map((칸) => 칸.y).filter((y) => y > 기준));
    const 후보 = (await 요소y들(driver, 이름)).filter((칸) => 칸.y > 기준 && 칸.y < 다음머리).sort((가, 나) => 가.y - 나.y);
    if (후보[0] !== undefined) return 후보[0].요소;
    if (다음머리 !== Number.POSITIVE_INFINITY) throw new Error(`"${글자}" 글 카드 안에 ${이름} 이(가) 없다`);
    await 요소안에서밀기(driver, 앱id(목록), '위');
  }
  throw new Error(`"${글자}" 글 카드를 ${String(최대)}번 밀어도 ${이름} 을(를) 찾지 못했다`);
}

export async function 첫글카드아래요소(driver: AppDriver, 글자: string, 이름: string, 목록 = 'list', 최대 = 3): Promise<앱요소> {
  for (let 번 = 0; 번 <= 최대; 번 += 1) {
    const 글칸 = driver.$(목록안글자포함(글자, 목록));
    if (await 글칸.isExisting()) {
      const 기준 = (await 글칸.getLocation()).y;
      const 다음머리 = Math.min(Number.POSITIVE_INFINITY, ...(await 요소y들(driver, 'clickable_thing')).map((칸) => 칸.y).filter((y) => y > 기준));
      const 후보 = (await 요소y들(driver, 이름)).filter((칸) => 칸.y > 기준 && 칸.y < 다음머리).sort((가, 나) => 가.y - 나.y);
      if (후보[0] !== undefined) return 후보[0].요소;
      if (다음머리 !== Number.POSITIVE_INFINITY) throw new Error(`"${글자}" 가 든 첫 글 카드 안에 ${이름} 이(가) 없다`);
    }
    await 요소안에서밀기(driver, 앱id(목록), '위');
  }
  throw new Error(`"${글자}" 가 든 글 카드를 ${String(최대)}번 밀어도 ${이름} 을(를) 찾지 못했다`);
}
