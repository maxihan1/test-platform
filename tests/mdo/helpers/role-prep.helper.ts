import type { Page } from '@playwright/test';

import { 한국어로보기 } from './page-setup.helper.js';
import { 공지사항화면 } from '../pages/announcements-nav-perm.page.js';
import { 역할추가화면 } from '../pages/role-new.page.js';
import { 역할목록화면 } from '../pages/roles.page.js';

export async function 역할만들기(page: Page, 이름: string, 우선순위?: number): Promise<void> {
  const 추가 = new 역할추가화면(page);
  await 추가.열기();
  await 추가.채우기(이름, 우선순위);
  await 추가.저장();
  const 목록 = new 역할목록화면(page);
  if ((await 목록.역할링크(이름).count()) === 0) throw new Error(`역할 ${이름} 을 못 만들었다`);
}

export async function 역할지우기(page: Page, 이름: string): Promise<void> {
  const 목록 = new 역할목록화면(page);
  await 목록.열기();
  while ((await 목록.역할링크(이름).count()) > 0) {
    await 목록.역할링크(이름).first().click();
    await 목록.틀.본문.getByRole('heading', { name: `${이름} 역할 수정`, exact: true }).waitFor();
    page.once('dialog', (창) => {
      void 창.accept();
    });
    await Promise.all([page.waitForURL((u) => u.pathname === 역할목록화면.주소), 목록.틀.본문.getByRole('link', { name: '삭제', exact: true }).click()]);
    await 목록.틀.제목.waitFor();
  }
}

export async function 공지지우기(page: Page, 글: string): Promise<void> {
  const 목록 = new 공지사항화면(page);
  await 목록.열기();
  while ((await 목록.공지(글).count()) > 0) await 목록.공지삭제(글);
}

export async function 대시보드500걸기(page: Page): Promise<() => Promise<void>> {
  const 주소 = '**/admin/dashboard';
  await page.context().route(주소, async (경로) => {
    if (경로.request().resourceType() !== 'document') {
      await 경로.fallback();
      return;
    }
    const 원본 = await 경로.fetch({ url: new URL('/500.html', 경로.request().url()).toString() });
    await 경로.fulfill({ status: 500, response: 원본 });
  });
  return async () => {
    await page.context().unroute(주소);
  };
}

export async function 비로그인으로(page: Page): Promise<void> {
  await 한국어로보기(page);
  await page.context().clearCookies();
}
