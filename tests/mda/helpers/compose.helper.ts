import type { AppDriver } from '@platform/kit/app';
import { 글자들, 길게누르기, 될때까지, 뜰때까지, 먼저뜨는것, 보이나, 사라질때까지, 스크롤해서찾기, 요소안에서밀기, 움직이는화면에서, 줄찾기, 토스트글, type 앱요소 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 계정설정화면 } from '../pages/account-settings.page.js';
import { 글쓰기첨부 } from '../pages/compose-media.page.js';
import { 글쓰기화면 } from '../pages/compose.page.js';
import { 둘러보기화면 } from '../pages/explore.page.js';
import { 해시태그타임라인화면 } from '../pages/hashtag-timeline.page.js';
import { 홈화면 } from '../pages/home.page.js';
import { 프로필화면 } from '../pages/profile.page.js';
import { 검색입력화면 } from '../pages/search.page.js';
import { 설정화면 } from '../pages/settings.page.js';
import { 글상세화면 } from '../pages/status-detail.page.js';
import { 글읽기, 꾸러미, 누르기, 목록안글자, 목록안글자포함, 서버, 앱id } from './app.helper.js';
import { type 계정, 내글목록 } from './mastodon-api.helper.js';
import { 파일선택기떴나, 파일선택기에서고르기 } from './picker.helper.js';
import { 설정줄누르기 } from './system.helper.js';

const 사진선택기새영상 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().descriptionContains("촬영된 동영상"))';

export async function 사진선택기에서새영상고르기(driver: AppDriver, 시간 = 20_000): Promise<void> {
  await 누르기(driver, 사진선택기새영상, 시간);
  await 누르기(driver, 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().text("완료"))', 시간);
  if (!(await 될때까지(driver, async () => (await driver.getCurrentPackage()).includes(꾸러미), 시간))) {
    throw new Error('사진 선택기에서 [완료]를 누른 뒤 앱으로 돌아오지 않았다');
  }
}

export async function 칸에넣고남은글자읽기(driver: AppDriver, 칸: '본문' | '경고', 글: string): Promise<string> {
  const 글쓰기 = new 글쓰기화면(driver);
  const 전 = await 글쓰기.남은글자읽기();
  if (칸 === '본문') await 글쓰기.본문넣기(글);
  else await 글쓰기.경고넣기(글);
  let 지금 = 전;
  await 될때까지(driver, async () => {
    지금 = await 글쓰기.남은글자읽기();
    return 지금 !== 전;
  }, 10_000);
  return 지금;
}

export async function 본문비우고남은글자읽기(driver: AppDriver): Promise<string> {
  const 글쓰기 = new 글쓰기화면(driver);
  const 전 = await 글쓰기.남은글자읽기();
  await 글쓰기.본문비우기();
  let 지금 = 전;
  await 될때까지(driver, async () => {
    지금 = await 글쓰기.남은글자읽기();
    return 지금 !== 전;
  }, 10_000);
  return 지금;
}

export async function 미디어추가길게누르기(driver: AppDriver): Promise<void> {
  if (!(await 뜰때까지(driver, 글쓰기첨부.미디어추가, 10_000))) throw new Error('[미디어 추가] 버튼이 안 보인다');
  await 길게누르기(driver, 글쓰기첨부.미디어추가);
}

export async function 첨부부제기다리기(driver: AppDriver, 글자: string, 시간 = 30_000): Promise<boolean> {
  const 첨부 = new 글쓰기첨부(driver);
  return 움직이는화면에서(driver, () => 될때까지(driver, async () => (await 첨부.부제들읽기()).some((부제) => 부제.includes(글자)), 시간), 0);
}

export async function 첨부업로드끝날때까지(driver: AppDriver, 개수: number, 시간 = 60_000): Promise<boolean> {
  const 첨부 = new 글쓰기첨부(driver);
  if (!(await 첨부.조각기다리기(개수, 30_000))) return false;
  return 될때까지(driver, async () => {
    const 부제들 = await 첨부.부제들읽기();
    return 부제들.length >= 개수 && 부제들.every((부제) => !부제.includes('업로드') && !부제.includes('처리 중'));
  }, 시간);
}

export async function 파일로첨부하고토스트읽기(driver: AppDriver, 이름: string, 시간 = 10_000): Promise<string> {
  await 미디어추가길게누르기(driver);
  if (await 파일선택기떴나(driver, 8_000)) await 파일선택기에서고르기(driver, 이름);
  return 토스트글(driver, '//android.widget.Toast', 시간);
}

export async function 내프로필글수(driver: AppDriver, 글자: string): Promise<number> {
  const 프로필 = new 프로필화면(driver);
  await 프로필.내프로필열기();
  for (let 번 = 0; 번 < 2; 번 += 1) {
    if (번 > 0) await 프로필.당겨새로고침();
    const 뜬것 = await 먼저뜨는것(driver, { 글: 목록안글자포함(글자), 글줄: 목록안id('time_and_username') }, 15_000);
    if (뜬것 === undefined) continue;
    if (뜬것 === '글') return (await 글자들(driver, 목록안글자포함(글자))).length;
    try {
      await 카드를목록위로(driver, await 스크롤해서찾기(driver, 글자, { 목록: 'list', 최대: 4 }));
      return (await 글자들(driver, 목록안글자포함(글자))).length;
    } catch (err) {
      if (!(err instanceof Error && err.message.includes('굴려도 찾지 못했다'))) throw err;
    }
  }
  return 0;
}

function 목록안id(이름: string): string {
  return `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().resourceId("${꾸러미}:id/${이름}"))`;
}

async function 카드를목록위로(driver: AppDriver, 요소: 앱요소): Promise<void> {
  const 목록 = await driver.$(앱id('list')).getElement();
  const [{ y: 목록위 }, { height: 목록높이 }, { y: 요소위 }] = await Promise.all([목록.getLocation(), 목록.getSize(), 요소.getLocation()]);
  const 올릴만큼 = (요소위 - 목록위 - 목록높이 * 0.1) / 목록높이;
  if (올릴만큼 < 0.5) return;
  await 요소안에서밀기(driver, 앱id('list'), '위');
}

const 글쓰기본문칸 = 앱id('toot_text');
const 홈새글버튼 = 앱id('fab');
const 창지우기버튼 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().text("지우기"))';
const 사진선택기새사진 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().descriptionContains("촬영한 사진"))';
const 사진선택기완료 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().text("완료"))';
const 아래줄글들 = `android=new UiSelector().resourceId("${꾸러미}:id/bottom_bar").childSelector(new UiSelector().className("android.widget.TextView"))`;

export async function 새게시물새로열기(driver: AppDriver, 시간 = 45_000): Promise<void> {
  const 끝 = Date.now() + 시간;
  while (Date.now() < 끝) {
    if (!(await driver.getCurrentPackage()).includes(꾸러미)) {
      await 탭이면홈탭아니면뒤로(driver);
      continue;
    }
    const 뜬것 = await 먼저뜨는것(driver, { 지우기: 창지우기버튼, 홈: 홈새글버튼, 글쓰기: 글쓰기본문칸 }, 5_000);
    if (뜬것 === '지우기') {
      await driver.$(창지우기버튼).click();
    } else if (뜬것 === '홈') {
      await driver.$(홈새글버튼).click();
      if (await 뜰때까지(driver, 글쓰기본문칸, 15_000)) return;
    } else {
      await 탭이면홈탭아니면뒤로(driver);
    }
  }
  throw new Error(`[새 게시물] 화면을 ${String(시간)}ms 안에 새로 못 열었다`);
}

export async function 사진선택기에서새사진고르기(driver: AppDriver, 시간 = 20_000): Promise<void> {
  await 누르기(driver, 사진선택기새사진, 시간);
  await 누르기(driver, 사진선택기완료, 시간);
  if (!(await 될때까지(driver, async () => (await driver.getCurrentPackage()).includes(꾸러미), 시간))) {
    throw new Error('사진 선택기에서 [완료]를 누른 뒤 앱으로 돌아오지 않았다');
  }
}

export async function 업로드오류안내떴나(driver: AppDriver, 시간 = 60_000): Promise<boolean> {
  const 조각 = `android=new UiSelector().resourceId("${꾸러미}:id/attachments").childSelector(new UiSelector().resourceId("${꾸러미}:id/title").text("업로드 실패"))`;
  const 뜬것 = await 먼저뜨는것(driver, { 창: 'id=android:id/message', 토스트: '//android.widget.Toast', 조각 }, 시간);
  return 뜬것 !== undefined;
}

export async function 아래줄글자들읽기(driver: AppDriver, 시간 = 10_000): Promise<string[]> {
  let 글들: string[] = [];
  await 될때까지(
    driver,
    async () => {
      글들 = await 글자들(driver, 아래줄글들);
      return 글들.length > 1;
    },
    시간,
  );
  return 글들;
}

export async function 내글언어기다려읽기(driver: AppDriver, 누구: 계정, 표시: string, 시간 = 20_000): Promise<string> {
  let 언어 = '';
  await 될때까지(
    driver,
    async () => {
      const 찾음 = (await 내글목록(누구)).find((g) => (g.content ?? '').includes(표시));
      if (찾음 === undefined) return false;
      언어 = (찾음 as { language?: string | null }).language ?? '';
      return true;
    },
    시간,
  );
  return 언어;
}

export async function 사람프로필열기(driver: AppDriver, 사용자명: string): Promise<void> {
  await 하단탭보일때까지뒤로(driver);
  const 둘러보기 = new 둘러보기화면(driver);
  await 둘러보기.열기();
  await 둘러보기.검색창누르기();
  const 검색 = new 검색입력화면(driver);
  if (!(await 검색.떴나())) throw new Error('둘러보기 검색창을 눌렀지만 검색 입력칸이 안 떴다');
  await 검색.검색어넣기(사용자명);
  await 검색.사람결과누르기(사용자명);
}

export async function 해시태그검색해서열기(driver: AppDriver, 태그: string): Promise<void> {
  await 하단탭보일때까지뒤로(driver);
  const 둘러보기 = new 둘러보기화면(driver);
  await 둘러보기.열기();
  await 둘러보기.검색창누르기();
  const 검색 = new 검색입력화면(driver);
  if (!(await 검색.떴나())) throw new Error('둘러보기 검색창을 눌렀지만 검색 입력칸이 안 떴다');
  await 검색.검색어넣기(`#${태그}`);
  await 누르기(driver, 목록안글자(태그));
  if (!(await new 해시태그타임라인화면(driver).떴나())) throw new Error(`검색 제안 "${태그}" 줄을 눌렀지만 해시태그 타임라인이 안 떴다`);
}

async function 탭이면홈탭아니면뒤로(driver: AppDriver): Promise<void> {
  const 홈탭 = new 하단탭(driver).주소('홈');
  if (!(await driver.getCurrentPackage()).includes(꾸러미)) {
    await driver.activateApp(꾸러미);
    await 뜰때까지(driver, 홈탭, 10_000);
    return;
  }
  if (await 보이나(driver, 홈탭)) await driver.$(홈탭).click();
  else await driver.back();
}

export async function 홈첫화면으로(driver: AppDriver, 시간 = 15_000): Promise<void> {
  for (let 번 = 0; 번 < 5 && !(await 보이나(driver, 홈화면.제목버튼)); 번 += 1) {
    await 탭이면홈탭아니면뒤로(driver);
    await 뜰때까지(driver, 홈화면.제목버튼, 2_000);
  }
  if (!(await 보이나(driver, 홈화면.제목버튼))) await new 홈화면(driver).열기();
  if (!(await 뜰때까지(driver, 홈화면.제목버튼, 시간))) throw new Error('뒤로 가기를 눌러도 [홈] 화면 상단 제목이 안 보인다');
}

export async function 계정설정열기(driver: AppDriver): Promise<void> {
  await new 설정화면(driver).홈에서열기();
  await 설정줄누르기(driver, `@${서버}`);
  if (!(await new 계정설정화면(driver).떴나())) throw new Error('[설정] 화면 계정 줄을 눌렀지만 [계정 설정] 화면이 안 떴다');
}

export async function 링크카드누르기(driver: AppDriver, 카드제목: string): Promise<void> {
  const 줄 = await 줄찾기(driver, 카드제목, { 목록: 'list' });
  await 줄.click();
}

export async function 앱안브라우저떴나(driver: AppDriver, 시간 = 20_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentActivity()).includes('CustomTab'), 시간);
}

export async function 글상세오류문구읽기(driver: AppDriver, 시간 = 15_000): Promise<string> {
  return 글읽기(driver, 앱id('error_text'), 시간);
}

export async function 글상세에서글열기(driver: AppDriver, 글자: string): Promise<void> {
  const 줄 = await 줄찾기(driver, 글자, { 목록: 'list' });
  await 줄.click();
  if (!(await new 글상세화면(driver).떴나())) throw new Error(`"${글자}" 줄을 눌렀지만 [글 상세] 화면이 안 떴다`);
}

const 버리기창지우기 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().text("지우기"))';
const 하단검색탭 = '~검색';

export function 글주소만들기(사용자명: string, 번호: string): string {
  return `https://${서버}/@${사용자명}/${번호}`;
}

export async function 하단탭보일때까지뒤로(driver: AppDriver): Promise<void> {
  for (let 번 = 0; 번 < 6; 번 += 1) {
    if (await 뜰때까지(driver, 하단검색탭, 2_000)) return;
    if (await 보이나(driver, 버리기창지우기)) await driver.$(버리기창지우기).click();
    else await driver.back();
  }
  if (!(await 뜰때까지(driver, 하단검색탭, 5_000))) throw new Error('뒤로 가기를 여섯 번 눌러도 하단 탭이 안 보인다');
}

export async function 글주소로상세열기(driver: AppDriver, 주소: string): Promise<void> {
  await 하단탭보일때까지뒤로(driver);
  const 탭 = new 하단탭(driver);
  const 둘러보기 = new 둘러보기화면(driver);
  await 탭.누르기('검색');
  if (!(await 둘러보기.떴나(10_000))) {
    await 탭.누르기('검색');
    if (!(await 둘러보기.떴나())) throw new Error('하단 [둘러보기] 탭을 두 번 눌렀지만 둘러보기 화면이 안 떴다');
  }
  await 둘러보기.검색창누르기();
  const 검색 = new 검색입력화면(driver);
  await 검색.검색어넣기(주소);
  await 검색.제안줄누르기('URL 열기');
  if (!(await new 글상세화면(driver).떴나(20_000))) throw new Error(`"${주소}" 를 [URL 열기]로 열었지만 [글 상세] 화면이 안 떴다`);
}

export async function 내글상세열기(driver: AppDriver, 글자: string): Promise<void> {
  await 하단탭보일때까지뒤로(driver);
  const 프로필 = new 프로필화면(driver);
  await 프로필.내프로필열기();
  await 프로필.당겨새로고침();
  const 줄 = await 프로필.글줄찾기(글자);
  const 본문 = await 줄.$$(앱id('text')).getElements();
  await (본문[0] ?? 줄).click();
  if (!(await new 글상세화면(driver).떴나())) throw new Error(`내 프로필 "${글자}" 글을 눌렀지만 [글 상세] 화면이 안 떴다`);
}

export async function 내글편집열기(driver: AppDriver, 글자: string): Promise<void> {
  if (await 뜰때까지(driver, 글쓰기화면.본문칸, 3_000)) return;
  await 내글상세열기(driver, 글자);
  await new 글상세화면(driver).수정열기(글자);
}

export async function 인용글쓰기열기(driver: AppDriver, 주소: string, 글자: string): Promise<void> {
  await 글주소로상세열기(driver, 주소);
  await new 글상세화면(driver).인용열기(글자);
}

export async function 게시뒤글쓰기닫힐때까지(driver: AppDriver, 시간 = 30_000): Promise<void> {
  if (!(await 사라질때까지(driver, 글쓰기화면.본문칸, 시간))) throw new Error(`[게시]를 누르고 ${String(시간)}ms 가 지나도 [새 게시물] 화면이 안 닫혔다`);
}

export async function 인용카드사라졌나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 사라질때까지(driver, 글쓰기화면.인용카드, 시간);
}

export async function 인용카드개수(driver: AppDriver): Promise<number> {
  if (!(await 뜰때까지(driver, 글쓰기화면.인용카드, 10_000))) return 0;
  return (await driver.$$(글쓰기화면.인용카드).getElements()).length;
}

export async function 목록에글자포함보이나(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 목록안글자포함(글자), 시간);
}

export async function 게시버튼글읽기(driver: AppDriver): Promise<string> {
  if (!(await 뜰때까지(driver, 글쓰기화면.게시버튼, 10_000))) return '';
  const 버튼 = driver.$(글쓰기화면.게시버튼);
  const 글 = await 버튼.getText();
  return 글 !== '' ? 글 : ((await 버튼.getAttribute('content-desc')) ?? '');
}
