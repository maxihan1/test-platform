import type { AppDriver } from '@platform/kit/app';
import { 두번누르기, 뜰때까지, 먼저뜨는것, 글자들, 될때까지, 토스트글 } from '@platform/kit/parts';

import { 계정설정화면 } from '../pages/account-settings.page.js';
import { 글쓰기화면 } from '../pages/compose.page.js';
import { 홈화면 } from '../pages/home.page.js';
import { 게시기본값화면 } from '../pages/post-defaults.page.js';
import { 글상세화면 } from '../pages/status-detail.page.js';
import { 공개범위시트 } from '../pages/visibility-sheet.page.js';
import { 꾸러미, 누르기, 목록안글자포함 } from './app.helper.js';
import { 게시뒤글쓰기닫힐때까지, 계정설정열기, 글주소로상세열기, 내글편집열기, 새게시물새로열기, 홈첫화면으로 } from './compose.helper.js';
import { 설정값고르기 } from './profile.helper.js';
import { 제목줄글자 } from './system.helper.js';

const 사진선택기사진 = (순서: number): string =>
  `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().descriptionContains("촬영한 사진").instance(${String(순서)}))`;
const 사진선택기완료 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().text("완료"))';
const 스낵바글 = `id=${꾸러미}:id/snackbar_text`;
const 시스템토스트 = '//android.widget.Toast';
const 마지막수정 = 목록안글자포함('마지막 수정');
const 수정내역제목 = 제목줄글자('수정 내역');

export async function 사진선택기에서새사진여러장고르기(driver: AppDriver, 장수: number, 시간 = 20_000): Promise<void> {
  for (const 순서 of Array.from({ length: 장수 }, (_, 번) => 번)) {
    if (!(await 뜰때까지(driver, 사진선택기사진(순서), 시간))) throw new Error(`사진 선택기에 ${String(순서 + 1)}번째 사진이 안 보인다`);
    await driver.$(사진선택기사진(순서)).click();
  }
  await 누르기(driver, 사진선택기완료, 시간);
  if (!(await 될때까지(driver, async () => (await driver.getCurrentPackage()).includes(꾸러미), 시간))) {
    throw new Error('사진 선택기에서 [완료]를 누른 뒤 앱으로 돌아오지 않았다');
  }
}

export async function 알림글읽기(driver: AppDriver, 시간 = 15_000): Promise<string> {
  const 뜬것 = await 먼저뜨는것(driver, { 스낵바: 스낵바글, 토스트: 시스템토스트 }, 시간);
  if (뜬것 === '스낵바') return 토스트글(driver, 스낵바글, 5_000);
  if (뜬것 === '토스트') return 토스트글(driver, 시스템토스트, 5_000);
  return '';
}

export async function 마지막수정보이나(driver: AppDriver, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, 마지막수정, 시간);
}

export async function 마지막수정누르기(driver: AppDriver): Promise<void> {
  await 누르기(driver, 마지막수정);
}

export async function 수정내역떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 뜰때까지(driver, 수정내역제목, 시간);
}

export async function 수정내역요약보이나(driver: AppDriver, 요약: string, 시간 = 10_000): Promise<boolean> {
  if (!(await 수정내역떴나(driver))) return false;
  return 뜰때까지(driver, 목록안글자포함(요약), 시간);
}

export async function 수정내역글수(driver: AppDriver, 글자: string): Promise<number> {
  if (!(await 수정내역떴나(driver))) return 0;
  if (!(await 뜰때까지(driver, 목록안글자포함(글자), 10_000))) return 0;
  return (await 글자들(driver, 목록안글자포함(글자))).length;
}

export async function 내글고쳐저장(driver: AppDriver, 글자: string, 고치기: (글쓰기: 글쓰기화면) => Promise<void>): Promise<void> {
  const 글쓰기 = new 글쓰기화면(driver);
  await 내글편집열기(driver, 글자);
  if (!(await 글쓰기.떴나())) throw new Error(`"${글자}" 글의 [게시물 편집] 화면이 안 떴다`);
  await 고치기(글쓰기);
  await 글쓰기.게시누르기();
  await 게시뒤글쓰기닫힐때까지(driver);
}

export async function 시트저장두번누르기(driver: AppDriver): Promise<void> {
  if (!(await 뜰때까지(driver, 공개범위시트.저장버튼, 10_000))) throw new Error('시트 [저장] 버튼이 안 보인다');
  await 두번누르기(await driver.$(공개범위시트.저장버튼).getElement());
}

export async function 게시기본값열기(driver: AppDriver): Promise<void> {
  if (await new 게시기본값화면(driver).떴나(2_000)) return;
  await 홈첫화면으로(driver);
  await 계정설정열기(driver);
  await new 계정설정화면(driver).게시기본값열기();
}

export async function 게시기본값되돌리기(driver: AppDriver): Promise<void> {
  await 게시기본값열기(driver);
  await 설정값고르기(driver, '게시 범위', '공개');
  await 설정값고르기(driver, '인용 가능한 사용자', '모든 사용자');
  await 홈첫화면으로(driver);
}

export async function 화면글자보이나(driver: AppDriver, 글자: string, 시간 = 10_000): Promise<boolean> {
  return 뜰때까지(driver, `android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().textContains(${JSON.stringify(글자)}))`, 시간);
}

export async function 홈탭거쳐새게시물열기(driver: AppDriver): Promise<void> {
  await new 홈화면(driver).뒤로가며첫화면으로();
  await 새게시물새로열기(driver);
}

export async function 주소로글고쳐저장(driver: AppDriver, 주소: string, 글자: string, 고치기: (글쓰기: 글쓰기화면) => Promise<void>): Promise<void> {
  const 글쓰기 = new 글쓰기화면(driver);
  await 글주소로상세열기(driver, 주소);
  await new 글상세화면(driver).수정열기(글자);
  await 고치기(글쓰기);
  await 글쓰기.게시누르기();
  await 게시뒤글쓰기닫힐때까지(driver);
}
