import type { Dialog, Page } from '@playwright/test';

import { 관리토큰받기 } from './admin-api.helper.js';
import { 한국어로보기 } from './page-setup.helper.js';
import { 로컬계정만들기, type 만든계정 } from './signup.helper.js';

export async function 이메일확인하기(page: Page, 번호: string): Promise<void> {
  await page.goto(`/admin/accounts/${번호}`);
  const 확인 = page.getByRole('main').getByRole('link', { name: '신원 확인', exact: true });
  await 확인.waitFor();
  await Promise.all([page.waitForEvent('load'), 확인.click()]);
  await page.goto(`/admin/accounts/${번호}`);
  await page.getByRole('main').getByRole('cell', { name: '확인됨', exact: true }).waitFor({ timeout: 10_000 });
}

export async function 확인된계정만들기(page: Page): Promise<만든계정> {
  const 계정 = await 로컬계정만들기(page);
  await 이메일확인하기(page, 계정.번호);
  return 계정;
}

export async function 확인된승인대기계정만들기(page: Page, 가입이유?: string): Promise<만든계정> {
  const 확인 = async (계정: 만든계정): Promise<void> => 이메일확인하기(page, 계정.번호);
  return 로컬계정만들기(page, 가입이유 === undefined ? { 승인대기: true, 승인대기중에: 확인 } : { 승인대기: true, 가입이유, 승인대기중에: 확인 });
}

export async function 새창열기(page: Page): Promise<Page> {
  const 브라우저 = page.context().browser();
  if (브라우저 === null) throw new Error('새 창을 열 브라우저가 없다');
  const 서버 = page.url().startsWith('http') ? new URL(page.url()).origin : undefined;
  const 창묶음 = await 브라우저.newContext(서버 === undefined ? {} : { baseURL: 서버 });
  const 창 = await 창묶음.newPage();
  await 한국어로보기(창);
  return 창;
}

export async function 새창로그인(page: Page, 이메일: string, 암호: string): Promise<Page> {
  const 창 = await 새창열기(page);
  await 창.goto('/auth/sign_in');
  await 창.getByRole('textbox', { name: '이메일 주소', exact: true }).fill(이메일);
  await 창.getByRole('textbox', { name: '암호', exact: true }).fill(암호);
  await Promise.all([창.waitForEvent('load'), 창.getByRole('button', { name: '로그인', exact: true }).click()]);
  if (new URL(창.url()).pathname.startsWith('/auth/sign_in')) throw new Error('새 창 로그인이 안 됐다');
  return 창;
}

export async function 확인창글받기(page: Page, 수락: boolean): Promise<{ 글: () => string }> {
  let 받은글 = '';
  page.once('dialog', (창: Dialog) => {
    받은글 = 창.message();
    void (수락 ? 창.accept() : 창.dismiss());
  });
  return { 글: () => 받은글 };
}

export async function 프로필꾸미기(사용자창: Page, 설정: { 항목수?: number; 아바타?: boolean; 헤더?: boolean }): Promise<void> {
  const 토큰 = await 관리토큰받기(사용자창);
  const 그림 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGNIaDiAFTEMLQkAiyBoAQBOwZIAAAAASUVORK5CYII=', 'base64');
  const 칸: Record<string, string | { name: string; mimeType: string; buffer: Buffer }> = {};
  for (let i = 0; i < (설정.항목수 ?? 0); i += 1) {
    칸[`fields_attributes[${i}][name]`] = `항목${i + 1}`;
    칸[`fields_attributes[${i}][value]`] = `값${i + 1}`;
  }
  if (설정.아바타 === true) 칸.avatar = { name: 'avatar.png', mimeType: 'image/png', buffer: 그림 };
  if (설정.헤더 === true) 칸.header = { name: 'header.png', mimeType: 'image/png', buffer: 그림 };
  const 응답 = await 사용자창.request.patch('/api/v1/accounts/update_credentials', { headers: { Authorization: `Bearer ${토큰}` }, multipart: 칸 });
  if (!응답.ok()) throw new Error(`프로필 꾸미기 실패 — ${응답.status()} ${(await 응답.text()).slice(0, 200)}`);
}
