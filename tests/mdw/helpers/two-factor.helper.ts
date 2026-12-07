import type { Page } from '@playwright/test';

import { 이단계인증화면 } from '../pages/two-factor.page.js';

export async function 일회용코드(비밀: string, 칸이동 = 0): Promise<string> {
  const 글자표 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let 비트 = '';
  for (const 글자 of 비밀.replace(/\s|=/g, '').toUpperCase()) 비트 += 글자표.indexOf(글자).toString(2).padStart(5, '0');
  const 열쇠 = Uint8Array.from((비트.match(/.{8}/g) ?? []).map((조각) => parseInt(조각, 2)));
  const 시각 = new Uint8Array(8);
  new DataView(시각.buffer).setBigUint64(0, BigInt(Math.floor(Date.now() / 30000) + 칸이동));
  const 키 = await globalThis.crypto.subtle.importKey('raw', 열쇠, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const 값 = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', 키, 시각));
  const 자리 = (값[19] ?? 0) & 15;
  const 수 = new DataView(값.buffer).getUint32(자리) & 0x7fffffff;
  return String(수 % 1_000_000).padStart(6, '0');
}

async function 보안확인(창: Page, 암호: string): Promise<void> {
  const 확인칸 = 창.getByRole('textbox', { name: '계속하려면 암호를 확인하세요' });
  if (await 확인칸.isVisible()) {
    await 확인칸.fill(암호);
    await 창.getByRole('button', { name: '계속' }).click();
    await 창.waitForLoadState('load');
  }
}

export async function 이단계인증켜기(창: Page, 암호: string | undefined): Promise<{ 비밀: string; 복구코드: string[] }> {
  if (!암호) throw new Error('2단계 인증을 켤 계정 암호가 비었다');
  await 창.goto('/settings/otp_authentication');
  const 설정 = 창.getByRole('main').getByRole('link', { name: '설정' });
  const 켜짐 = 창.getByRole('main').getByRole('link', { name: '비활성화' });
  await 설정.or(켜짐).first().waitFor();
  if (await 켜짐.isVisible()) await 이단계인증끄기(창, 암호);
  await 설정.click();
  const 코드칸 = 창.getByRole('textbox', { name: '이중 인증 코드' });
  await 코드칸.or(창.getByRole('textbox', { name: '계속하려면 암호를 확인하세요' })).first().waitFor();
  await 보안확인(창, 암호);
  await 코드칸.waitFor();
  const 비밀 = /((?:[A-Z2-7]{4} ){5,}[A-Z2-7]{1,4})/.exec(await 창.getByRole('main').innerText())?.[1];
  if (!비밀) throw new Error('2단계 인증 화면에서 비밀 코드를 못 읽었다');
  await 코드칸.fill(await 일회용코드(비밀));
  await 창.getByRole('button', { name: '활성화' }).click();
  const 목록 = 창.getByRole('main').getByRole('listitem');
  await 목록.first().waitFor();
  const 복구코드 = (await 목록.allInnerTexts()).map((글) => 글.trim());
  return { 비밀, 복구코드 };
}

export async function 이단계인증끄기(창: Page, 암호: string | undefined): Promise<void> {
  if (!암호) throw new Error('2단계 인증을 끌 계정 암호가 비었다');
  const 화면 = new 이단계인증화면(창);
  await 화면.방법화면열기();
  await 화면.보안확인(암호);
  await 화면.비활성화.or(화면.설정).first().waitFor();
  if (!(await 화면.비활성화.isVisible())) return;
  await 화면.비활성화누르기(암호);
}
