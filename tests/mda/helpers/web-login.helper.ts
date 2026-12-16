import type { AppDriver } from '@platform/kit/app';
import { 권한창답하기, 뜰때까지, 먼저뜨는것, 보이나, 사라질때까지, 웹뷰에서 } from '@platform/kit/parts';

import { 계정줄, 사용자명, 서버, 앱id } from './app.helper.js';
import type { 계정 } from './mastodon-api.helper.js';
import { 로그인서버고르고다음, 서버고르기맞추기, 설정에서로그아웃하기, 크롬첫화면넘기기 } from './signup.helper.js';
import { 홈에들어가기 } from './start.helper.js';
import { 계정전환시트 } from '../pages/account-switcher.page.js';
import { 프로필화면 } from '../pages/profile.page.js';
import { 시작화면 } from '../pages/start.page.js';

const 웹이메일칸 = 'aria/이메일 주소';
const 웹암호칸 = 'aria/암호';
const 웹로그인버튼 = 'aria/로그인';
const 웹승인버튼 = 'aria/승인';
const 웹로그아웃링크 = 'aria/로그아웃';

const 화면이메일칸 = 'android=new UiSelector().packageName("com.android.chrome").resourceId("user_email")';
const 화면암호칸 = 'android=new UiSelector().packageName("com.android.chrome").resourceId("user_password")';
const 화면버튼 = (글자: string) => `android=new UiSelector().packageName("com.android.chrome").className("android.widget.Button").text(${JSON.stringify(글자)})`;

function 웹뷰없음(err: unknown): boolean {
  return err instanceof Error && err.message.includes('웹뷰 맥락이');
}

async function 웹뷰나화면(driver: AppDriver, 웹: () => Promise<void>, 화면: () => Promise<void>): Promise<void> {
  try {
    await 웹뷰에서(driver, 웹);
  } catch (err) {
    if (!웹뷰없음(err)) throw err;
    await 화면();
  }
}

async function 화면으로로그인넣기(driver: AppDriver, 누구: 계정): Promise<void> {
  const 뜬것 = await 먼저뜨는것(driver, { 이메일: 화면이메일칸, 승인: 화면버튼('승인') }, 20_000);
  if (뜬것 === '승인') return;
  if (뜬것 === undefined) throw new Error('Chrome 화면에 웹 로그인 입력칸도 승인 버튼도 20초 안에 안 보인다');
  await driver.$(화면이메일칸).setValue(누구.아이디);
  if (!(await 뜰때까지(driver, 화면암호칸, 5_000))) throw new Error('Chrome 화면에 웹 로그인 암호 입력칸이 5초 안에 안 보인다');
  await driver.$(화면암호칸).setValue(누구.암호);
  if (!(await 뜰때까지(driver, 화면버튼('로그인'), 5_000))) throw new Error('Chrome 화면에 웹 로그인 [로그인] 버튼이 5초 안에 안 보인다');
  await driver.$(화면버튼('로그인')).click();
}

async function 화면승인버튼기다리기(driver: AppDriver): Promise<void> {
  if (!(await 뜰때까지(driver, 화면버튼('승인'), 20_000))) throw new Error('웹 로그인 뒤 Chrome 화면에 [승인] 버튼이 20초 안에 안 보인다');
}

export async function 웹로그인넣기(driver: AppDriver, 누구: 계정): Promise<void> {
  await 크롬첫화면넘기기(driver);
  await 웹뷰나화면(driver, async () => {
    const 이메일 = driver.$(웹이메일칸);
    const 승인 = driver.$(웹승인버튼);
    await driver.waitUntil(async () => (await 이메일.isDisplayed()) || (await 승인.isDisplayed()), { timeout: 20_000, timeoutMsg: '앱 안 브라우저에 웹 로그인 화면도 승인 화면도 20초 안에 안 보인다' });
    if (await 승인.isDisplayed()) {
      if (await driver.$(`aria/@${사용자명(누구.아이디)}@${서버}`).isDisplayed()) return;
      await driver.$(웹로그아웃링크).click();
      await 이메일.waitForDisplayed({ timeout: 20_000, timeoutMsg: '웹 로그아웃 뒤 이메일 입력칸이 20초 안에 안 보인다' });
    }
    await 이메일.setValue(누구.아이디);
    await driver.$(웹암호칸).setValue(누구.암호);
    await driver.$(웹로그인버튼).click();
  }, () => 화면으로로그인넣기(driver, 누구));
}

export async function 웹승인화면까지로그인(driver: AppDriver, 누구: 계정): Promise<void> {
  await 웹로그인넣기(driver, 누구);
  await 웹뷰나화면(driver, async () => {
    await driver.$(웹승인버튼).waitForDisplayed({ timeout: 20_000, timeoutMsg: '웹 로그인 뒤 승인 화면 [승인] 버튼이 20초 안에 안 보인다' });
  }, () => 화면승인버튼기다리기(driver));
}

export async function 웹화면글읽기(driver: AppDriver): Promise<string> {
  return 웹뷰에서(driver, async () => driver.$('body').getText());
}

export async function 지금계정사용자명(driver: AppDriver): Promise<string> {
  const 프로필 = new 프로필화면(driver);
  await 프로필.내프로필열기();
  const 이름 = await 프로필.계정이름읽기();
  await 홈에들어가기(driver);
  return 이름;
}

export async function 더한계정있으면로그아웃(driver: AppDriver, 누구: 계정): Promise<boolean> {
  const 시트 = new 계정전환시트(driver);
  await 시트.프로필탭에서열기();
  const 있음 = (await 시트.사용자명들()).some((글) => 글.includes(계정줄(누구.아이디)));
  await driver.back();
  if (!있음) return false;
  await 설정에서로그아웃하기(driver, 누구.아이디);
  await 권한창답하기(driver, '허용', 3_000);
  await 홈에들어가기(driver);
  return true;
}

export async function 웹승인화면글보이나(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<boolean> {
  return 웹뷰에서(driver, async () => {
    const 요소 = driver.$(`aria/${글자}`);
    try {
      await 요소.waitForDisplayed({ timeout: 시간 });
      return true;
    } catch (err) {
      if (err instanceof Error && /still not displayed|wasn't found|not existing|timeout/i.test(err.message)) return false;
      throw err;
    }
  });
}

export async function 웹승인누르기(driver: AppDriver): Promise<void> {
  await 웹뷰나화면(driver, async () => {
    const 승인 = driver.$(웹승인버튼);
    await 승인.waitForDisplayed({ timeout: 10_000, timeoutMsg: '승인 화면 [승인] 버튼이 10초 안에 안 보인다' });
    await 승인.click();
  }, async () => {
    if (!(await 뜰때까지(driver, 화면버튼('승인'), 10_000))) throw new Error('Chrome 화면에 [승인] 버튼이 10초 안에 안 보인다');
    await driver.$(화면버튼('승인')).click();
  });
}

export async function 웹으로로그인하기(driver: AppDriver, 누구: 계정): Promise<void> {
  const 뜬것 = await 먼저뜨는것(driver, { 홈: '~홈 타임라인', 시작: 앱id('btn_get_started') }, 10_000);
  if (뜬것 === '홈') {
    const 프로필 = new 프로필화면(driver);
    await 프로필.내프로필열기();
    if ((await 프로필.계정이름읽기()).startsWith(`@${사용자명(누구.아이디)}@`)) {
      await 홈에들어가기(driver);
      return;
    }
  }
  await 서버고르기맞추기(driver, '로그인');
  await 로그인서버고르고다음(driver, 서버);
  await 웹승인화면까지로그인(driver, 누구);
  await 웹승인누르기(driver);
  await 권한창답하기(driver, '허용', 10_000);
  await 홈에들어가기(driver);
}

export async function 두번째계정더하기(driver: AppDriver, 누구: 계정): Promise<void> {
  const 시트 = new 계정전환시트(driver);
  await 시트.프로필탭에서열기();
  if ((await 시트.사용자명들()).some((글) => 글.includes(계정줄(누구.아이디)))) {
    await driver.back();
    return;
  }
  await 시트.계정추가누르기();
  await new 시작화면(driver).로그인열기();
  await 로그인서버고르고다음(driver, 서버);
  await 웹승인화면까지로그인(driver, 누구);
  await 웹승인누르기(driver);
  await 권한창답하기(driver, '허용', 10_000);
  if (!(await 뜰때까지(driver, 앱id('fab'), 30_000)) && !(await 보이나(driver, '~홈 타임라인'))) throw new Error('계정을 더한 뒤 30초 안에 홈이 안 떴다');
}

export async function 앱에계정있나(driver: AppDriver, 누구: 계정): Promise<boolean> {
  const 시트 = new 계정전환시트(driver);
  await 시트.프로필탭에서열기();
  const 있음 = (await 시트.사용자명들()).some((글) => 글.includes(계정줄(누구.아이디)));
  await driver.back();
  return 있음;
}

export async function 계정줄수(driver: AppDriver, 누구: 계정): Promise<number> {
  const 시트 = new 계정전환시트(driver);
  await 시트.프로필탭에서열기();
  const 수 = (await 시트.사용자명들()).filter((글) => 글.includes(계정줄(누구.아이디))).length;
  await driver.back();
  return 수;
}

export async function 계정으로전환(driver: AppDriver, 누구: 계정): Promise<void> {
  const 시트 = new 계정전환시트(driver);
  await 시트.프로필탭에서열기();
  await 시트.계정누르기(계정줄(누구.아이디));
  await 권한창답하기(driver, '허용', 3_000);
  await 사라질때까지(driver, 계정전환시트.모두로그아웃, 10_000);
  const 뜬것 = await 먼저뜨는것(driver, { 홈: 앱id('fab'), 탭: '~홈 타임라인' }, 30_000);
  if (뜬것 === '탭' && !(await 뜰때까지(driver, 앱id('fab'), 2_000))) await driver.$('~홈 타임라인').click();
  if (!(await 뜰때까지(driver, 앱id('fab'), 30_000))) throw new Error(`${계정줄(누구.아이디)} 로 전환한 뒤 30초 안에 홈이 안 떴다`);
}
