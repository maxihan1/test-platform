import type { AppDriver } from '@platform/kit/app';
import { 권한창답하기, 글자들, 될때까지, 뜰때까지, 먼저뜨는것, 보이나, 사라질때까지, 토스트글, 웹뷰에서 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 꾸러미, 밀며보일때까지, 서버 } from './app.helper.js';
import { 토큰받기 } from './login-inject.helper.js';
import { 둘러보기화면 } from '../pages/explore.page.js';
import { 프로필화면 } from '../pages/profile.page.js';
import { 검색입력화면 } from '../pages/search.page.js';
import { 프로필편집화면 } from '../pages/profile-edit.page.js';
import { 설정화면 } from '../pages/settings.page.js';
import { 계정설정화면 } from '../pages/account-settings.page.js';
import { 앱다시켜기 } from '@platform/kit/parts';
import { 홈에들어가기 } from './start.helper.js';
import { 프로필메뉴 } from '../pages/profile-menu.page.js';
import { 자기소개편집화면 } from '../pages/bio-edit.page.js';
import { 표시이름편집화면 } from '../pages/display-name-edit.page.js';
import { 프로필항목화면 } from '../pages/profile-fields.page.js';
import { 메뉴항목, 부모안글자들 } from './locator.helper.js';
import { PNG풀기 } from './png.helper.js';
import { 사람최근글, type 첨부 } from './mastodon-api.helper.js';
import { 홈화면 } from '../pages/home.page.js';
import { 목록관리화면 } from '../pages/lists.page.js';
import { 목록편집화면 } from '../pages/list-edit.page.js';
import { 필터목록화면 } from '../pages/filters.page.js';
import { 필터편집화면 } from '../pages/filter-edit.page.js';
import { 동작화면 } from '../pages/behavior.page.js';
import { 디스플레이화면 } from '../pages/display.page.js';
import { 설정줄누르기, 설정줄스위치켜졌나, 설정줄부제읽기 } from './system.helper.js';
import { 크롬첫화면넘기기 } from './signup.helper.js';

export async function 탭화면으로(driver: AppDriver, 최대 = 6): Promise<void> {
  const 탭 = new 하단탭(driver);
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    if (번 === 0 ? await 보이나(driver, 탭.주소('홈')) : await 탭.보이나('홈', 1_500)) return;
    if ((await driver.getCurrentPackage()) === 꾸러미) await driver.back();
    else await driver.activateApp(꾸러미);
  }
  if (!(await 탭.보이나('홈', 5_000))) throw new Error(`뒤로 가기를 ${String(최대)}번 눌렀지만 하단 탭이 안 보인다`);
}

export async function 머리배지글자들(driver: AppDriver): Promise<string[]> {
  const 프로필 = new 프로필화면(driver);
  if (!(await 프로필.떴나(10_000))) return [];
  if (!(await 뜰때까지(driver, 프로필화면.배지줄, 5_000))) return [];
  return (await 부모안글자들(driver, 'badges', 'new UiSelector().className("android.widget.TextView")')).filter((글) => 글.trim() !== '');
}

export async function 남의프로필열기(driver: AppDriver, 사용자명: string): Promise<void> {
  await 탭화면으로(driver);
  const 둘러보기 = new 둘러보기화면(driver);
  await 둘러보기.열기();
  await 둘러보기.검색창누르기();
  const 검색 = new 검색입력화면(driver);
  await 검색.검색어넣기(사용자명);
  await 검색.사람결과누르기(사용자명);
  if (!(await new 프로필화면(driver).떴나())) throw new Error(`${사용자명} 프로필 머리가 안 보인다`);
}

export async function 프로필글자까지굴리기(driver: AppDriver, 글자: string, _시간?: number): Promise<boolean> {
  return 밀며보일때까지(driver, 'scroller', `android=new UiSelector().resourceId("${꾸러미}:id/scroller").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`, 20);
}

export async function 프로필빈안내까지굴리기(driver: AppDriver, 글자: string, _시간?: number): Promise<boolean> {
  return 밀며보일때까지(driver, 'scroller', `android=new UiSelector().resourceId("${꾸러미}:id/scroller").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`, 20);
}

export async function 거른글본문들(driver: AppDriver, 글자: string, 시간 = 15_000): Promise<string[]> {
  const 본문 = `id=${꾸러미}:id/text`;
  let 읽음: string[] = [];
  await 될때까지(
    driver,
    async () => {
      읽음 = (await 글자들(driver, 본문)).filter((글) => 글 !== '' && 글 !== 'View all pinned posts');
      return 읽음.length > 0 && 읽음.every((글) => 글.includes(글자));
    },
    시간,
  );
  return 읽음;
}

export async function 확인창떴나(driver: AppDriver, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 'id=android:id/button1', 시간);
}

export async function 창닫고탭화면으로(driver: AppDriver, 최대 = 8): Promise<void> {
  const 탭 = new 하단탭(driver);
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    if (await 보이나(driver, 탭.주소('홈'))) return;
    if (await 보이나(driver, 'id=android:id/button1')) await driver.$('id=android:id/button1').click();
    else await driver.back();
  }
  if (await 탭.보이나('홈', 3_000)) return;
  await 앱다시켜기(driver, 꾸러미);
  await 홈에들어가기(driver);
}

export async function 프로필편집열기(driver: AppDriver): Promise<void> {
  await 창닫고탭화면으로(driver);
  const 프로필 = new 프로필화면(driver);
  await 프로필.내프로필열기();
  await 프로필.동작버튼누르기();
  if (!(await new 프로필편집화면(driver).떴나())) throw new Error('내 프로필 [프로필 편집]을 눌렀지만 [프로필 편집] 화면이 안 떴다');
}

export async function 프라이버시설정열기(driver: AppDriver, 아이디: string): Promise<void> {
  await 창닫고탭화면으로(driver);
  await new 하단탭(driver).누르기('홈');
  const 설정 = new 설정화면(driver);
  await 설정.홈에서열기();
  await 설정.계정줄누르기(아이디);
  await new 계정설정화면(driver).프라이버시열기();
}

export async function 목록관리열기(driver: AppDriver): Promise<void> {
  await 창닫고탭화면으로(driver);
  const 홈 = new 홈화면(driver);
  await 홈.열기();
  await 홈.드롭다운열기();
  await 홈.드롭다운항목누르기('목록');
  await 홈.드롭다운항목누르기('목록 관리');
  if (!(await new 목록관리화면(driver).떴나())) throw new Error('홈 드롭다운 [목록] › [목록 관리]를 눌렀지만 [목록 관리] 화면이 안 떴다');
}

export async function 목록만들기열기(driver: AppDriver): Promise<void> {
  await 목록관리열기(driver);
  await new 목록관리화면(driver).만들기누르기();
  if (!(await new 목록편집화면(driver).이름칸보이나(10_000))) throw new Error('[목록 만들기]를 눌렀지만 목록 이름 입력칸이 안 떴다');
}

export async function 뜨는메뉴항목보이나(driver: AppDriver, 글자: string, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 메뉴항목(글자), 시간);
}

export async function 뜨는메뉴항목누르기(driver: AppDriver, 글자: string): Promise<void> {
  if (!(await 뜰때까지(driver, 메뉴항목(글자), 10_000))) throw new Error(`뜨는 메뉴에 "${글자}" 항목이 안 보인다`);
  await driver.$(메뉴항목(글자)).click();
}

export async function 확인창있으면누르기(driver: AppDriver, 시간 = 5_000): Promise<boolean> {
  const 시트 = `id=${꾸러미}:id/btn_confirm`;
  const 창 = 'id=android:id/button1';
  const 뜬것 = await 먼저뜨는것(driver, { 시트, 창 }, 시간);
  if (뜬것 === undefined) return false;
  const 주소 = 뜬것 === '시트' ? 시트 : 창;
  await driver.$(주소).click();
  await 사라질때까지(driver, 주소, 10_000);
  return true;
}

export async function 프로필메뉴항목있으면누르기(driver: AppDriver, 사용자명: string, 항목: string): Promise<boolean> {
  await 권한창답하기(driver, '허용', 2_000);
  await 남의프로필열기(driver, 사용자명);
  await new 프로필화면(driver).추가옵션누르기();
  const 메뉴 = new 프로필메뉴(driver);
  if (!(await 메뉴.항목보이나(항목))) {
    await 메뉴.닫기();
    return false;
  }
  await 메뉴.항목누르기(항목);
  await 확인창있으면누르기(driver);
  return true;
}

export async function 알림종켜졌나(driver: AppDriver): Promise<boolean> {
  const 설명 = await new 프로필화면(driver).알림종설명읽기();
  return 설명 !== '' && !설명.endsWith('켜기');
}

export async function 알림종끄기(driver: AppDriver): Promise<void> {
  if (!(await 알림종켜졌나(driver))) return;
  await new 프로필화면(driver).알림종누르기();
  const 꺼짐 = await 될때까지(driver, async () => !(await 알림종켜졌나(driver)), 10_000);
  if (!꺼짐) throw new Error('[알림 종]을 눌렀지만 10초 안에 꺼진 상태가 안 됐다');
  await 사라질때까지(driver, `id=${꾸러미}:id/snackbar_text`, 10_000);
}

export async function 남의알림종되돌리기(driver: AppDriver, 사용자명: string): Promise<void> {
  await 권한창답하기(driver, '허용', 2_000);
  await 남의프로필열기(driver, 사용자명);
  await 알림종끄기(driver);
}

export async function 게시물수될때까지(driver: AppDriver, 기대: number, 시간 = 30_000): Promise<number> {
  const 프로필 = new 프로필화면(driver);
  let 읽음 = await 프로필.게시물수읽기();
  await 될때까지(
    driver,
    async () => {
      if (읽음 === 기대) return true;
      await 프로필.당겨새로고침();
      읽음 = await 프로필.게시물수읽기();
      return 읽음 === 기대;
    },
    시간,
  );
  return 읽음;
}

export async function 팔로워수될때까지(driver: AppDriver, 기대: number, 시간 = 30_000): Promise<number> {
  const 프로필 = new 프로필화면(driver);
  let 읽음 = await 프로필.팔로워수읽기();
  await 될때까지(
    driver,
    async () => {
      await 프로필.당겨새로고침();
      읽음 = await 프로필.팔로워수읽기();
      return 읽음 === 기대;
    },
    시간,
  );
  return 읽음;
}

export async function 소개와항목채우기(driver: AppDriver, 소개: string, 라벨: string, 내용: string): Promise<void> {
  await 프로필편집열기(driver);
  const 편집 = new 프로필편집화면(driver);
  if ((await 편집.자기소개줄제목읽기()) === 'Add bio') {
    await 편집.자기소개줄누르기();
    const 소개화면 = new 자기소개편집화면(driver);
    await 소개화면.소개넣기(소개);
    await 소개화면.저장누르기();
    if (!(await 편집.떴나())) throw new Error('자기소개를 저장했지만 [프로필 편집] 화면으로 안 돌아왔다');
  }
  if ((await 편집.항목줄제목읽기()).includes('(0)')) {
    await 편집.항목줄누르기();
    const 항목 = new 프로필항목화면(driver);
    await 항목.추가누르기();
    await 항목.창칸넣기('라벨', 라벨);
    await 항목.창칸넣기('내용', 내용);
    await 항목.창저장누르기();
    if (!(await 항목.항목보이나(라벨, 10_000))) throw new Error(`프로필 항목 "${라벨}"을 저장했지만 목록에 안 보인다`);
    await 항목.닫기();
    if (!(await 편집.떴나())) throw new Error('[Custom fields] 화면을 닫았지만 [프로필 편집] 화면으로 안 돌아왔다');
  }
  await 편집.닫기();
}

export async function 검색입력열기(driver: AppDriver): Promise<void> {
  await 탭화면으로(driver);
  const 결과탭줄 = `id=${꾸러미}:id/search_tabbar`;
  if (await 보이나(driver, 결과탭줄)) {
    await driver.$(`id=${꾸러미}:id/search_back`).click();
    await 사라질때까지(driver, 결과탭줄, 10_000);
  }
  const 둘러보기 = new 둘러보기화면(driver);
  await 둘러보기.열기();
  await 둘러보기.검색창누르기();
}

export async function 검색결과열기(driver: AppDriver, 검색어: string): Promise<void> {
  await 검색입력열기(driver);
  const 검색 = new 검색입력화면(driver);
  await 검색.검색어넣기(검색어);
  await 검색.완료키누르기();
}

export async function 토스트있나(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<boolean> {
  return (await 토스트글(driver, '//android.widget.Toast', 시간)).includes(글자);
}

export async function 최근모두지우기보이나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, `id=${꾸러미}:id/action_btn`, 시간);
}

const 둘러보기칸안 = (칸: string, 자식: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/${칸}").childSelector(${자식})`;

export async function 유행글줄보이나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 둘러보기칸안('discover_posts', `new UiSelector().resourceId("${꾸러미}:id/text")`), 시간);
}

export async function 유행해시태그줄글보이나(driver: AppDriver, 글자: string, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 둘러보기칸안('discover_hashtags', `new UiSelector().textContains(${JSON.stringify(글자)})`), 시간);
}

export async function 유행소식줄보이나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 둘러보기칸안('discover_news', `new UiSelector().resourceId("${꾸러미}:id/title")`), 시간);
}

export async function 추천계정줄보이나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 둘러보기칸안('discover_users', `new UiSelector().resourceId("${꾸러미}:id/username")`), 시간);
}

export async function 둘러보기빈안내보이나(driver: AppDriver, 칸: 'discover_posts' | 'discover_hashtags' | 'discover_news' | 'discover_users', 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 둘러보기칸안(칸, `new UiSelector().resourceId("${꾸러미}:id/empty_text")`), 시간);
}

export async function 사람제안수(driver: AppDriver, 글자: string, 시간 = 15_000): Promise<number> {
  let 읽음: string[] = [];
  await 될때까지(
    driver,
    async () => {
      읽음 = await 글자들(driver, `id=${꾸러미}:id/username`);
      return 읽음.length > 0 && 읽음.every((글) => 글.toLowerCase().includes(글자.toLowerCase()));
    },
    시간,
  );
  return 읽음.length;
}

export async function 해시태그제안줄수(driver: AppDriver, 글자: string, 시간 = 15_000): Promise<number> {
  let 수 = 0;
  await 될때까지(
    driver,
    async () => {
      수 = (await 글자들(driver, `id=${꾸러미}:id/title`)).filter((글) => 글.startsWith(글자)).length;
      return 수 > 0;
    },
    시간,
  );
  return 수;
}

export async function 검색제안줄누르기(driver: AppDriver, 글자: string, 시간 = 15_000): Promise<void> {
  const 주소 = `android=new UiSelector().resourceId("${꾸러미}:id/list").childSelector(new UiSelector().text(${JSON.stringify(글자)}))`;
  if (!(await 뜰때까지(driver, 주소, 시간))) throw new Error(`검색 제안 목록에 "${글자}" 줄이 안 보인다`);
  await driver.$(주소).click();
}

export async function 사진글주소(누구: { 아이디: string; 암호: string }, 사용자명: string, 장수: number): Promise<string> {
  const 찾음 = (await 사람최근글(누구, 사용자명)).find((g) => (g.media_attachments ?? []).length === 장수 && typeof g.url === 'string');
  if (찾음 === undefined || typeof 찾음.url !== 'string') throw new Error(`${사용자명} 의 최근 글 40건에 사진 ${String(장수)}장 글이 없다`);
  return 찾음.url;
}

export async function 표시이름되돌리기(driver: AppDriver, 원래: string): Promise<void> {
  await 프로필편집열기(driver);
  const 편집 = new 프로필편집화면(driver);
  if ((await 편집.표시이름읽기()) === 원래) return;
  await 편집.표시이름줄누르기();
  const 이름화면 = new 표시이름편집화면(driver);
  await 이름화면.이름넣기(원래);
  if (!(await 이름화면.저장켜졌나())) throw new Error(`표시 이름을 "${원래}"로 되돌리려 했지만 [저장] 버튼이 꺼져 있다`);
  await 이름화면.저장누르기();
  const 됨 = await 될때까지(driver, async () => (await 편집.떴나(3_000)) && (await 편집.표시이름읽기()) === 원래, 20_000);
  if (!됨) throw new Error(`표시 이름을 "${원래}"로 저장했지만 [프로필 편집] 화면에 안 보인다`);
}

export async function 자기소개되돌리기(driver: AppDriver, 원래: string): Promise<void> {
  await 프로필편집열기(driver);
  await new 프로필편집화면(driver).자기소개줄누르기();
  const 소개화면 = new 자기소개편집화면(driver);
  const 지금 = await 소개화면.소개읽기();
  if (지금 === 원래 || (원래 === '' && 지금 === '자기소개')) return;
  if (원래 === '') await 소개화면.소개비우기();
  else await 소개화면.소개넣기(원래);
  if (!(await 소개화면.저장켜졌나())) throw new Error('자기소개를 되돌리려 했지만 [저장] 버튼이 꺼져 있다');
  await 소개화면.저장누르기();
  if (!(await new 프로필편집화면(driver).떴나(20_000))) throw new Error('자기소개를 되돌려 저장했지만 [프로필 편집] 화면으로 안 돌아왔다');
}

export async function 알림종켜기(driver: AppDriver): Promise<void> {
  if (await 알림종켜졌나(driver)) return;
  await new 프로필화면(driver).알림종누르기();
  const 켜짐 = await 될때까지(driver, async () => 알림종켜졌나(driver), 10_000);
  if (!켜짐) throw new Error('[알림 종]을 눌렀지만 10초 안에 켜진 상태가 안 됐다');
  await 사라질때까지(driver, `id=${꾸러미}:id/snackbar_text`, 10_000);
}

export async function 필터목록열기(driver: AppDriver, 아이디: string): Promise<void> {
  await 창닫고탭화면으로(driver);
  await new 하단탭(driver).누르기('홈');
  await new 설정화면(driver).홈에서열기();
  await new 설정화면(driver).계정줄누르기(아이디);
  await new 계정설정화면(driver).항목누르기('필터');
  if (!(await new 필터목록화면(driver).떴나())) throw new Error('[계정 설정] [필터]를 눌렀지만 [필터] 화면이 안 떴다');
}

export async function 확인창제목읽기(driver: AppDriver, 시간 = 5_000): Promise<string> {
  const 주소 = `android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  if (!(await 뜰때까지(driver, 주소, 시간))) return '';
  return driver.$(주소).getText();
}

export async function 확인창취소보이나(driver: AppDriver, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 'id=android:id/button2', 시간);
}

export async function 앱필터지우기(driver: AppDriver, 아이디: string, 제목: string): Promise<number> {
  await 필터목록열기(driver, 아이디);
  const 목록 = new 필터목록화면(driver);
  let 지움 = 0;
  while (await 목록.필터보이나(제목, 3_000)) {
    await 목록.필터누르기(제목);
    const 편집 = new 필터편집화면(driver);
    if (!(await 편집.삭제줄보이나(10_000))) throw new Error(`필터 "${제목}" 편집 화면에 [필터 삭제]가 안 보인다`);
    await 편집.삭제누르기();
    if (!(await 확인창있으면누르기(driver, 10_000))) throw new Error(`필터 "${제목}" [필터 삭제] 뒤 확인 팝업이 안 떴다`);
    if (!(await 목록.떴나())) throw new Error(`필터 "${제목}"을 지운 뒤 [필터] 화면으로 안 돌아왔다`);
    지움 += 1;
    if (지움 > 5) throw new Error(`필터 "${제목}"을 5번 지웠지만 아직 남아 있다`);
  }
  return 지움;
}

export async function 확인창글보이나(driver: AppDriver, 글자: string, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, `android=new UiSelector().resourceId("android:id/parentPanel").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`, 시간);
}

export async function 설정열기(driver: AppDriver): Promise<void> {
  await 권한창답하기(driver, '허용', 2_000);
  await 창닫고탭화면으로(driver);
  await new 하단탭(driver).누르기('홈');
  await new 설정화면(driver).홈에서열기();
}

export async function 계정설정열기(driver: AppDriver, 아이디: string): Promise<void> {
  await 설정열기(driver);
  await new 설정화면(driver).계정줄누르기(아이디);
}

const 선택창항목 = (글자: string): string =>
  `android=new UiSelector().resourceId("android:id/select_dialog_listview").childSelector(new UiSelector().text(${JSON.stringify(글자)}))`;

export async function 선택창항목보이나(driver: AppDriver, 글자: string, 시간 = 5_000): Promise<boolean> {
  return 뜰때까지(driver, 선택창항목(글자), 시간);
}

export async function 선택창항목누르기(driver: AppDriver, 글자: string): Promise<void> {
  if (!(await 뜰때까지(driver, 선택창항목(글자), 10_000))) throw new Error(`선택 창에 "${글자}" 항목이 안 보인다`);
  await driver.$(선택창항목(글자)).click();
  await 사라질때까지(driver, 'id=android:id/select_dialog_listview', 10_000);
}

export async function 설정값고르기(driver: AppDriver, 제목: string, 값: string): Promise<void> {
  if ((await 설정줄부제읽기(driver, 제목)) === 값) return;
  await 설정줄누르기(driver, 제목);
  await 선택창항목누르기(driver, 값);
  const 됨 = await 될때까지(driver, async () => (await 설정줄부제읽기(driver, 제목)) === 값, 15_000);
  if (!됨) throw new Error(`[${제목}]에서 "${값}"을 골랐지만 줄 값이 안 바뀌었다`);
}

export async function 설정스위치맞추기(driver: AppDriver, 제목: string, 켜기: boolean): Promise<void> {
  if ((await 설정줄스위치켜졌나(driver, 제목)) === 켜기) return;
  await 설정줄누르기(driver, 제목);
  const 됨 = await 될때까지(driver, async () => (await 설정줄스위치켜졌나(driver, 제목)) === 켜기, 10_000);
  if (!됨) throw new Error(`[${제목}] 줄을 눌렀지만 스위치가 ${켜기 ? '켜지지' : '꺼지지'} 않았다`);
}

export async function 동작열기(driver: AppDriver): Promise<void> {
  await 설정열기(driver);
  await new 설정화면(driver).동작열기();
}

export async function 디스플레이열기(driver: AppDriver): Promise<void> {
  await 설정열기(driver);
  await new 설정화면(driver).디스플레이열기();
}

export async function 동작설정되돌리기(driver: AppDriver): Promise<void> {
  await 동작열기(driver);
  await 설정값고르기(driver, '링크 열기', '앱내 브라우저');
  await 설정스위치맞추기(driver, '부스트 전에 묻기', false);
  if (!(await new 동작화면(driver).떴나(5_000))) throw new Error('[동작] 설정을 되돌린 뒤 [동작] 화면이 안 보인다');
}

export async function 디스플레이설정되돌리기(driver: AppDriver): Promise<void> {
  await 디스플레이열기(driver);
  await 설정값고르기(driver, '테마-화면 스타일', '기기 모드에 맞춰 자동 적용');
  const 화면 = new 디스플레이화면(driver);
  if (!(await 화면.떴나())) throw new Error('테마를 되돌린 뒤 [디스플레이] 화면이 안 보인다');
  await 설정스위치맞추기(driver, '열람 주의 표시', true);
  await 설정스위치맞추기(driver, '게시물 상호작용 수', true);
}

async function PNG평균밝기(png: Buffer): Promise<number> {
  const { 너비, 높이, 칸, 점 } = await PNG풀기(png);
  let 합 = 0;
  let 수 = 0;
  for (let y = 0; y < 높이; y += 4) {
    for (let x = 0; x < 너비; x += 4) {
      const i = (y * 너비 + x) * 칸;
      합 += 0.299 * (점[i] ?? 0) + 0.587 * (점[i + 1] ?? 0) + 0.114 * (점[i + 2] ?? 0);
      수 += 1;
    }
  }
  return 수 === 0 ? 0 : 합 / 수 / 255;
}

export async function 화면밝기(driver: AppDriver): Promise<number> {
  return PNG평균밝기(Buffer.from(await driver.takeScreenshot(), 'base64'));
}

export async function 어두운화면될때까지(driver: AppDriver, 어둡게: boolean, 시간 = 10_000): Promise<boolean> {
  return 될때까지(driver, async () => ((await 화면밝기(driver)) < 0.5) === 어둡게, 시간);
}

export async function 열람주의글앞글자(누구: { 아이디: string; 암호: string }, 사용자명: string): Promise<string> {
  const 글들 = await 사람최근글(누구, 사용자명);
  const 찾음 = 글들.find((g) => (g.spoiler_text ?? '') !== '' && (g.content ?? '') !== '');
  if (찾음 === undefined) throw new Error(`${사용자명} 의 최근 글 40건에 내용 경고 글이 없다`);
  const 본문 = (찾음.content ?? '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
  return 본문.slice(0, 12);
}

export async function 글푸터숫자들(driver: AppDriver): Promise<string[]> {
  const 모두: string[] = [];
  for (const 이름 of ['reply', 'boost', 'favorite']) {
    모두.push(...(await 글자들(driver, `id=${꾸러미}:id/${이름}`)).filter((글) => 글.trim() !== ''));
  }
  return 모두;
}

export async function 홈업데이트아이콘보이나(driver: AppDriver, 시간 = 3_000): Promise<boolean> {
  return 뜰때까지(driver, `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().descriptionContains("업데이트"))`, 시간);
}

export async function 토큰계정응답코드(아이디: string, 암호: string): Promise<number> {
  const { token } = await 토큰받기(아이디, 암호);
  const res = await fetch(new URL('/api/v1/accounts/verify_credentials', `https://${서버}`), {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
  });
  await res.text();
  return res.status;
}

export async function 확인창취소누르기(driver: AppDriver): Promise<void> {
  if (!(await 뜰때까지(driver, 'id=android:id/button2', 5_000))) throw new Error('확인 팝업 [취소](button2) 버튼이 안 보인다');
  await driver.$('id=android:id/button2').click();
  await 사라질때까지(driver, 'id=android:id/button2', 10_000);
}

export async function 웹화면주소읽기(driver: AppDriver, 앞부분: string, 시간 = 20_000): Promise<string> {
  await 크롬첫화면넘기기(driver, 5_000);
  return 웹뷰에서(driver, async () => {
    let 주소 = '';
    await 될때까지(
      driver,
      async () => {
        주소 = await driver.getUrl();
        return 주소.startsWith(앞부분);
      },
      시간,
    );
    return 주소;
  });
}

export async function 웹창들주소찾기(driver: AppDriver, 앞부분: string, 시간 = 20_000): Promise<string> {
  await 크롬첫화면넘기기(driver, 5_000);
  return 웹뷰에서(driver, async () => {
    let 읽은것: string[] = [];
    let 찾음 = '';
    await 될때까지(
      driver,
      async () => {
        읽은것 = [];
        for (const 창 of await driver.getWindowHandles()) {
          await driver.switchToWindow(창);
          const 주소 = await driver.getUrl();
          읽은것.push(주소);
          if (주소.startsWith(앞부분)) {
            찾음 = 주소;
            return true;
          }
        }
        return false;
      },
      시간,
    );
    return 찾음 !== '' ? 찾음 : 읽은것.join(' · ');
  });
}

export async function 미디어글주소(누구: { 아이디: string; 암호: string }, 사용자명: string, 종류: '영상' | '설명 없는 사진'): Promise<string> {
  const 맞나 = (첨부들: 첨부[]): boolean =>
    종류 === '영상'
      ? 첨부들.some((하나) => 하나.type === 'video')
      : 첨부들.length > 0 && 첨부들.every((하나) => 하나.type === 'image' && (하나.description ?? '') === '');
  const 찾음 = (await 사람최근글(누구, 사용자명)).find((g) => 맞나(g.media_attachments ?? []) && typeof g.url === 'string');
  if (찾음 === undefined || typeof 찾음.url !== 'string') throw new Error(`${사용자명} 의 최근 글 40건에 ${종류} 글이 없다`);
  return 찾음.url;
}
