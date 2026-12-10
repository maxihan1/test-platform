import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 먼저뜨는것, 보이나, 사라질때까지, 앱다시켜기, 움직이는화면에서, 웹뷰에서 } from '@platform/kit/parts';

import { 하단탭 } from '../components/tabbar.component.js';
import { 계정설정화면 } from '../pages/account-settings.page.js';
import { 홈피드꾸미기화면 } from '../pages/onboarding-follow.page.js';
import { 프로필설정화면 } from '../pages/onboarding-profile.page.js';
import { 프라이버시설정화면 } from '../pages/privacy-settings.page.js';
import { 설정화면 } from '../pages/settings.page.js';
import { 계정전환시트 } from '../pages/account-switcher.page.js';
import { 홈화면 } from '../pages/home.page.js';
import { 개인정보화면 } from '../pages/privacy-policy.page.js';
import { 서버고르기화면 } from '../pages/server-pick.page.js';
import { 서버규칙화면 } from '../pages/server-rules.page.js';
import { 계정만들기화면, type 가입칸 } from '../pages/signup.page.js';
import { 시작화면 } from '../pages/start.page.js';
import { 꾸러미, 서버 as 대상서버, 앱id } from './app.helper.js';
import { 시작화면열기, 홈에들어가기 } from './start.helper.js';
import { 설정줄누르기, 제목줄글자 } from './system.helper.js';

export type 가입단계 = '시작' | '서버 고르기' | '서버 규칙' | '당신의 개인정보' | '계정 만들기';

const 가입차례: 가입단계[] = ['시작', '서버 고르기', '서버 규칙', '당신의 개인정보', '계정 만들기'];

export async function 가입단계읽기(driver: AppDriver, 시간 = 8_000): Promise<가입단계 | undefined> {
  let 찾은것: 가입단계 | undefined;
  await 움직이는화면에서(driver, async () =>
    될때까지(
      driver,
      async () => {
        if (await 보이나(driver, 계정만들기화면.사용자명칸)) 찾은것 = '계정 만들기';
        else if (await 보이나(driver, 서버고르기화면.초대버튼)) 찾은것 = '서버 고르기';
        else if (await 보이나(driver, 시작화면.다른서버버튼)) 찾은것 = '시작';
        else if ((await 보이나(driver, 개인정보화면.동의버튼)) && (await 보이나(driver, 개인정보화면.링크부제))) 찾은것 = '당신의 개인정보';
        else if ((await 보이나(driver, 서버규칙화면.동의버튼)) && (await 보이나(driver, 서버규칙화면.비동의버튼))) 찾은것 = '서버 규칙';
        else 찾은것 = undefined;
        return 찾은것 !== undefined;
      },
      시간,
    ),
  );
  return 찾은것;
}

export async function 가입단계열기(driver: AppDriver, 목표: 가입단계, 초대링크: string, 시간 = 20_000): Promise<void> {
  const 읽은것 = await 가입단계읽기(driver);
  let 지금: 가입단계 = 읽은것 ?? '시작';
  if (읽은것 === undefined || 가입차례.indexOf(읽은것) > 가입차례.indexOf(목표)) {
    await 시작화면열기(driver);
    지금 = '시작';
  }
  while (지금 !== 목표) {
    if (지금 === '시작') await new 시작화면(driver).다른서버고르기열기(시간);
    else if (지금 === '서버 고르기') await new 서버고르기화면(driver).초대링크로규칙열기(초대링크, 시간);
    else if (지금 === '서버 규칙') await new 서버규칙화면(driver).동의해서개인정보열기(시간);
    else if (지금 === '당신의 개인정보') await new 개인정보화면(driver).동의해서가입열기(시간);
    const 다음: 가입단계 | undefined = 가입차례[가입차례.indexOf(지금) + 1];
    if (다음 === undefined) throw new Error(`가입 단계 [${지금}] 다음이 없다`);
    지금 = 다음;
  }
}

export async function 기본서버눌러창글모으기(driver: AppDriver, 시간 = 15_000): Promise<string[]> {
  await new 시작화면(driver).기본서버버튼누르기();
  const 모은글: string[] = [];
  await 움직이는화면에서(driver, async () =>
    될때까지(
      driver,
      async () => {
        if (await 보이나(driver, 서버규칙화면.제목줄틀)) return true;
        if (await 보이나(driver, 시작화면.다른서버버튼)) return false;
        const 창끝 = await 보이나(driver, 서버고르기화면.초대창다음);
        for (const 글 of await 글자들(driver, 시작화면.시트글들)) if (!모은글.includes(글)) 모은글.push(글);
        return 창끝;
      },
      시간,
    ),
  );
  return 모은글;
}

export async function 창확인버튼읽기(driver: AppDriver, 시간 = 10_000): Promise<string> {
  if (!(await 될때까지(driver, async () => 보이나(driver, 서버고르기화면.초대창다음), 시간))) return '';
  return driver.$(서버고르기화면.초대창다음).getText();
}

export async function 확인창보이나(driver: AppDriver, 시간 = 3_000): Promise<boolean> {
  return 움직이는화면에서(driver, async () => 될때까지(driver, async () => 보이나(driver, 서버고르기화면.초대창다음), 시간));
}

export async function 가입칸비었나(driver: AppDriver, 칸: 가입칸): Promise<boolean> {
  const 주소 = new 계정만들기화면(driver).칸주소(칸);
  if (!(await 보이나(driver, 주소))) throw new Error(`[계정 만들기] 화면 [${칸}] 입력칸이 안 보인다`);
  const 요소 = driver.$(주소);
  const 글 = await 요소.getText();
  if (글 === '') return true;
  return 글 === (await 요소.getAttribute('hint'));
}

export async function 키보드내리기(driver: AppDriver): Promise<void> {
  if (await driver.isKeyboardShown()) await driver.hideKeyboard();
}

const 서버창틀 = 'id=android:id/parentPanel';
const 서버창글주소 = 'android=new UiSelector().resourceId("android:id/parentPanel").childSelector(new UiSelector().className("android.widget.TextView"))';
const 서버창안내글 = 'id=android:id/message';

export async function 서버고르기맞추기(driver: AppDriver, 경로: '로그인' | '가입'): Promise<void> {
  const 서버 = new 서버고르기화면(driver);
  const 떴다 = await 움직이는화면에서(driver, async () => (경로 === '로그인' ? 서버.로그인경로떴나(3_000) : 서버.가입경로떴나(3_000)));
  if (떴다) return;
  await 시작화면열기(driver);
  const 시작 = new 시작화면(driver);
  if (경로 === '로그인') await 시작.로그인열기();
  else await 시작.다른서버고르기열기();
}

export async function 로그인서버고르고다음(driver: AppDriver, 서버주소: string): Promise<void> {
  const 서버 = new 서버고르기화면(driver);
  await 서버.서버칸적기(서버주소);
  if (!(await 될때까지(driver, async () => (await 서버.서버이름들()).includes(서버주소), 15_000))) throw new Error(`서버 목록에 "${서버주소}" 카드가 15초 안에 안 보인다`);
  await 서버.서버카드누르기(서버주소);
  if (!(await 될때까지(driver, async () => 서버.다음켜졌나(), 10_000))) throw new Error(`"${서버주소}" 카드를 누른 뒤 [다음] 버튼이 켜지지 않는다`);
  await 서버.다음누르기();
}

const 크롬첫화면닫기 = 'id=com.android.chrome:id/signin_fre_dismiss_button';
const 크롬주소줄 = 'id=com.android.chrome:id/url_bar';
const 크롬공유버튼 = 'android=new UiSelector().resourceId("com.android.chrome:id/toolbar").childSelector(new UiSelector().descriptionContains("공유"))';

export async function 크롬첫화면넘기기(driver: AppDriver, 시간 = 8_000): Promise<boolean> {
  if (!(await 뜰때까지(driver, 크롬첫화면닫기, 시간))) return false;
  await driver.$(크롬첫화면닫기).click();
  return true;
}

export async function 앱안브라우저주소줄읽기(driver: AppDriver, 시간 = 20_000): Promise<string> {
  await 크롬첫화면넘기기(driver, 3_000);
  if (!(await 뜰때까지(driver, 크롬주소줄, 시간))) return '';
  return driver.$(크롬주소줄).getText();
}

export async function 앱안브라우저공유버튼보이나(driver: AppDriver, 시간 = 3_000): Promise<boolean> {
  return 뜰때까지(driver, 크롬공유버튼, 시간);
}

export async function 앱안브라우저떴나(driver: AppDriver, 시간 = 20_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()).includes('chrome'), 시간);
}

export async function 서버창글들(driver: AppDriver, 시간 = 20_000): Promise<string[]> {
  if (!(await 뜰때까지(driver, 서버창글주소, 시간))) return [];
  return 글자들(driver, 서버창글주소);
}

export async function 서버안내창보이나(driver: AppDriver, 시간 = 3_000): Promise<boolean> {
  return 움직이는화면에서(driver, async () => 뜰때까지(driver, 서버창안내글, 시간));
}

export async function 서버창확인누르기(driver: AppDriver): Promise<void> {
  if (!(await 뜰때까지(driver, 서버고르기화면.초대창다음, 10_000))) throw new Error('창의 확인 버튼이 10초 안에 안 보인다');
  await driver.$(서버고르기화면.초대창다음).click();
}

export async function 서버창닫혔나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 움직이는화면에서(driver, async () => {
    if (!(await 보이나(driver, 서버창틀))) return true;
    return 사라질때까지(driver, 서버창틀, 시간);
  });
}

const 첫안내홈탭 = '~홈 타임라인';

export async function 앱다시켜홈으로(driver: AppDriver): Promise<void> {
  await 앱다시켜기(driver, 꾸러미);
  await 홈에들어가기(driver);
}

export async function 첫사용안내열기(driver: AppDriver, 시간 = 20_000): Promise<void> {
  const 꾸미기 = new 홈피드꾸미기화면(driver);
  if (await 꾸미기.떴나(2_000)) return;
  if (await new 프로필설정화면(driver).떴나(2_000)) {
    await driver.back();
    if (await 꾸미기.떴나(5_000)) return;
  }
  if (!(await 보이나(driver, 첫안내홈탭))) await 앱다시켜홈으로(driver);
  await new 설정화면(driver).홈에서열기();
  await 설정줄누르기(driver, 'Debug settings');
  if (!(await 뜰때까지(driver, 제목줄글자('Debug settings'), 10_000))) throw new Error('[Debug settings] 화면이 10초 안에 안 떴다');
  await 설정줄누르기(driver, 'Test email confirmation flow');
  if (!(await 꾸미기.떴나(시간))) throw new Error(`[Test email confirmation flow]를 누른 뒤 ${String(시간)}ms 안에 [내게 맞는 홈 피드 꾸미기] 화면이 안 떴다`);
}

export async function 첫사용프로필설정열기(driver: AppDriver, 시간 = 15_000): Promise<void> {
  if (await new 프로필설정화면(driver).떴나(2_000)) return;
  await 첫사용안내열기(driver);
  await new 홈피드꾸미기화면(driver).다음눌러프로필설정열기(시간);
}

export async function 앱닫혔나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()) !== 꾸러미, 시간);
}

export async function 진행창글읽기(driver: AppDriver, 시간 = 5_000): Promise<string> {
  let 글 = '';
  await 움직이는화면에서(
    driver,
    async () =>
      될때까지(
        driver,
        async () => {
          const 칸 = driver.$(서버창안내글);
          글 = (await 칸.isExisting()) ? await 칸.getText() : '';
          return 글 !== '';
        },
        시간,
      ),
    0,
  );
  return 글;
}

export async function 누르고진행창글읽기(driver: AppDriver, 누르기: () => Promise<void>, 시간 = 5_000): Promise<string> {
  let 글 = '';
  await 움직이는화면에서(
    driver,
    async () => {
      await 누르기();
      await 될때까지(
        driver,
        async () => {
          글 = (await 글자들(driver, 서버창안내글).catch((): string[] => [])).find((하나) => 하나 !== '') ?? '';
          return 글 !== '';
        },
        시간,
      );
    },
    0,
  );
  return 글;
}

export async function 홈한번만떴나(driver: AppDriver, 시간 = 30_000): Promise<boolean> {
  if (!(await 뜰때까지(driver, 첫안내홈탭, 시간))) return false;
  await driver.back();
  return 앱닫혔나(driver);
}

export async function 프라이버시설정열기(driver: AppDriver, 아이디: string): Promise<프라이버시설정화면> {
  if (!(await 보이나(driver, 첫안내홈탭))) await 앱다시켜홈으로(driver);
  await new 하단탭(driver).누르기('홈');
  await new 설정화면(driver).홈에서열기();
  await new 설정화면(driver).계정줄누르기(아이디);
  await new 계정설정화면(driver).프라이버시열기();
  return new 프라이버시설정화면(driver);
}

export async function 발견설정켜두기(driver: AppDriver, 아이디: string): Promise<void> {
  await 앱다시켜홈으로(driver);
  const 화면 = await 프라이버시설정열기(driver, 아이디);
  for (const 제목 of ['탐색 알고리즘에서 프로필과 게시물 우선 노출', '공개 게시물을 검색 결과에 포함시키기']) {
    if (!(await 화면.스위치켜졌나(제목))) await 화면.스위치누르기(제목);
  }
  await driver.back();
}

const 가입칸차례: 가입칸[] = ['이름', '사용자명', '이메일', '암호', '암호 확인'];
const 수신함제목 = 제목줄글자('수신함 확인하기');

export function 가입이름만들기(길이 = 0): string {
  const 기본 = `tc_signup${String(Date.now())}`;
  if (길이 <= 기본.length) return 기본;
  return 기본 + '0'.repeat(길이 - 기본.length);
}

export function 가입값만들기(사용자명: string = 가입이름만들기()): Record<가입칸, string> {
  const 암호 = 'Tcsignup2026!';
  return { 이름: 'QA 가입', 사용자명, 이메일: `${사용자명}@${대상서버}`, 암호, '암호 확인': 암호 };
}

export function 긴이메일만들기(길이: number): string {
  const 앞 = 'a'.repeat(64);
  const 고정 = `${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.`;
  const 남은 = 길이 - 앞.length - 1 - 고정.length - '.com'.length;
  if (남은 < 1 || 남은 > 63) throw new Error(`${String(길이)}자 이메일은 만들 수 없다`);
  return `${앞}@${고정}${'e'.repeat(남은)}.com`;
}

export async function 가입양식새로열기(driver: AppDriver, 초대링크: string, 시간 = 20_000): Promise<void> {
  if (!(await 움직이는화면에서(driver, async () => 보이나(driver, 시작화면.다른서버버튼)))) await 시작화면열기(driver);
  await 가입단계열기(driver, '계정 만들기', 초대링크, 시간);
}

export async function 가입칸오류읽기(driver: AppDriver, 칸: 가입칸, 시간 = 20_000): Promise<string> {
  const 화면 = new 계정만들기화면(driver);
  let 글 = '';
  await 될때까지(
    driver,
    async () => {
      글 = (await 화면.칸오류글들(칸)).join(' ').replace(/\s+/g, ' ').trim();
      return 글 !== '';
    },
    시간,
  );
  return 글;
}

export async function 수신함떴나(driver: AppDriver, 시간 = 30_000): Promise<boolean> {
  return 뜰때까지(driver, 수신함제목, 시간);
}

export async function 가입결과기다리기(driver: AppDriver, 시간 = 30_000): Promise<'수신함' | '오류' | ''> {
  const 화면 = new 계정만들기화면(driver);
  let 결과: '수신함' | '오류' | '' = '';
  await 될때까지(
    driver,
    async () => {
      if (await 보이나(driver, 수신함제목)) 결과 = '수신함';
      else {
        for (const 칸 of 가입칸차례) if ((await 보이나(driver, 화면.칸주소(칸))) && (await 화면.칸오류글들(칸)).length > 0) 결과 = '오류';
      }
      return 결과 !== '';
    },
    시간,
  );
  return 결과;
}

export async function 수신함에서계정전환열기(driver: AppDriver, 시간 = 15_000): Promise<void> {
  if (!(await 뜰때까지(driver, 계정만들기화면.상위메뉴버튼, 시간))) throw new Error('[수신함 확인하기] 화면 왼쪽 위 화살표가 안 보인다');
  await driver.$(계정만들기화면.상위메뉴버튼).click();
  if (!(await new 계정전환시트(driver).떴나(시간))) throw new Error(`왼쪽 위 화살표를 누른 뒤 ${String(시간)}ms 안에 계정 전환 시트가 안 떴다`);
}

export async function 전환시트계정수(driver: AppDriver, 사용자명: string): Promise<number> {
  return (await new 계정전환시트(driver).사용자명들()).filter((글) => 글.includes(사용자명)).length;
}

export async function 가입된계정수(driver: AppDriver, 사용자명: string, 시간 = 30_000): Promise<number> {
  if (!(await 수신함떴나(driver, 시간))) return 0;
  await 수신함에서계정전환열기(driver);
  const 수 = await 전환시트계정수(driver, 사용자명);
  await driver.back();
  return 수;
}

export async function 끊김안내떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return (await 먼저뜨는것(driver, { 창: 'id=android:id/message', 토스트: '//android.widget.Toast' }, 시간)) !== undefined;
}

export async function 끊김안내닫기(driver: AppDriver): Promise<void> {
  if (await 보이나(driver, 'id=android:id/message')) await driver.back();
}

export async function 홈피드로돌아가기(driver: AppDriver, 최대 = 6): Promise<void> {
  const 홈 = new 홈화면(driver);
  for (let 번 = 0; 번 < 최대; 번 += 1) {
    if (await 보이나(driver, 홈.탭.주소('홈'))) break;
    await driver.back();
  }
  await 홈.열기();
  if ((await 홈.제목읽기()) === '홈') return;
  await 홈.드롭다운열기();
  await 홈.드롭다운항목누르기('홈');
  if (!(await 될때까지(driver, async () => (await 홈.제목읽기()) === '홈', 10_000))) throw new Error('홈 드롭다운에서 [홈]을 골랐지만 상단 제목이 "홈" 으로 안 바뀐다');
}

export async function 홈드롭다운버튼보이나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 홈화면.제목버튼, 시간);
}

export async function 탭설명읽기(driver: AppDriver, 탭: 'home' | 'search' | 'notifications' | 'profile'): Promise<string> {
  const 주소 = 앱id(`tab_${탭}`);
  if (!(await 뜰때까지(driver, 주소, 10_000))) return '';
  return (await driver.$(주소).getAttribute('content-desc')) ?? '';
}

const 로그아웃확인버튼 = 'id=android:id/button1';

export async function 설정에서로그아웃하기(driver: AppDriver, 아이디: string): Promise<void> {
  const 설정 = new 설정화면(driver);
  await 홈피드로돌아가기(driver);
  await 설정.홈에서열기();
  await 설정.계정줄누르기(아이디);
  await new 계정설정화면(driver).로그아웃누르기();
  if (!(await 뜰때까지(driver, 로그아웃확인버튼, 10_000))) throw new Error('[로그아웃] 확인 창의 [로그아웃] 버튼이 10초 안에 안 보인다');
  await driver.$(로그아웃확인버튼).click();
}

export async function 가입칸오류누르기(driver: AppDriver, 칸: 가입칸, 시간 = 10_000): Promise<void> {
  const 화면 = new 계정만들기화면(driver);
  if (!(await 될때까지(driver, async () => 화면.칸오류누르기(칸), 시간))) throw new Error(`[계정 만들기] 화면 [${칸}] 입력칸 아래 문구가 안 보인다`);
}

export async function 시스템토스트떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, '//android.widget.Toast', 시간);
}

export async function 앱안브라우저본문읽기(driver: AppDriver, 시간 = 20_000): Promise<string> {
  return 웹뷰에서(driver, async () => {
    const 본문 = driver.$('body');
    await 본문.waitForDisplayed({ timeout: 시간 });
    return 본문.getText();
  });
}
