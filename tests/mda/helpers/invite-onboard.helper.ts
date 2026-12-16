import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 앱다시켜기, 클립보드쓰기, 클립보드읽기 } from '@platform/kit/parts';

import { 팔로우목록화면 } from '../pages/follow-list.page.js';
import { 프로필화면 } from '../pages/profile.page.js';
import { 시작화면 } from '../pages/start.page.js';
import { 꾸러미, 앱id } from './app.helper.js';
import { type 계정, 팔로우하기 } from './mastodon-api.helper.js';
import { 앱다시켜홈으로 } from './signup.helper.js';
import { 시작화면열기 } from './start.helper.js';

export async function 초대링크복사해시작화면맞추기(driver: AppDriver, 링크: string, 시간 = 30_000): Promise<string> {
  const 시작 = new 시작화면(driver);
  if ((await 시작.떴나(3_000)) && (await 클립보드읽기(driver)) === 링크) return 시작.기본서버버튼읽기();
  await 시작화면열기(driver);
  await 클립보드쓰기(driver, 링크);
  await 앱다시켜기(driver, 꾸러미);
  if (!(await 시작.떴나(시간))) throw new Error(`클립보드에 "${링크}" 를 넣고 앱을 다시 켠 뒤 ${String(시간)}ms 안에 시작 화면이 안 떴다`);
  return 시작.기본서버버튼읽기(시간);
}

export async function 앱메인화면떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 될때까지(driver, async () => (await driver.getCurrentPackage()) === 꾸러미 && (await driver.getCurrentActivity()).endsWith('.MainActivity'), 시간);
}

export async function 추천줄읽기(driver: AppDriver, 시간 = 15_000): Promise<{ 계정: string[]; 버튼: string[] }> {
  if (!(await 뜰때까지(driver, 앱id('username'), 시간))) return { 계정: [], 버튼: [] };
  return { 계정: await 글자들(driver, 앱id('username')), 버튼: await 글자들(driver, 앱id('button')) };
}

export async function 팔로잉모두풀기(driver: AppDriver, 누구: 계정, 최대 = 15): Promise<number> {
  await 앱다시켜홈으로(driver);
  const 프로필 = new 프로필화면(driver);
  await 프로필.내프로필열기();
  await 프로필.팔로잉누르기();
  const 목록 = new 팔로우목록화면(driver);
  const 모은것 = new Set<string>();
  if (await 목록.떴나(8_000)) {
    for (let 번 = 0; 번 < 최대; 번 += 1) {
      const 전 = 모은것.size;
      for (const 글 of await 목록.계정이름들()) 모은것.add(글.replace(/^@/, '').split('@')[0] ?? 글);
      if (번 > 0 && 모은것.size === 전) break;
      await 목록.목록위로밀기();
    }
  }
  for (const 이름 of 모은것) if (이름 !== '') await 팔로우하기(누구, 이름, false);
  await 앱다시켜홈으로(driver);
  return 모은것.size;
}
