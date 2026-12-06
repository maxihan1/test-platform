import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';
import type { Page } from '@playwright/test';

import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 정보페이지화면 } from './pages/about-settings.page.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-010',
  name: '랜딩 페이지 [유행중] · [유행 활성화] 끔 상태의 비로그인 창에서 "/" 진입 시 정보 페이지 "/about" 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 랜딩 페이지 [유행중] · [유행 활성화] 끔'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    도착주소: z.string().describe('도착 화면 주소').default('/about'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 브랜딩 = new 서버설정브랜딩화면(page);
  const 발견 = new 서버설정발견하기화면(page);
  let 원래랜딩: string | undefined;
  let 원래유행: boolean | undefined;
  let 새쪽: Page | undefined;

  try {
    await test.step('랜딩 페이지 [유행중] 과 [유행 활성화] 끔 설정', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 브랜딩.열기();
      원래랜딩 = await 브랜딩.고른랜딩();
      await 발견.열기();
      원래유행 = await 발견.유행활성화체크.isChecked();
      await 브랜딩.랜딩바꾸기('유행중');
      await 발견.유행켜고끄기(false);
      await 브랜딩.열기();
      await verify('랜딩 페이지가 [유행중] 으로 노출된다', await 브랜딩.고른랜딩(), '유행중', { blocker: true });
      await 발견.열기();
      await verify('[유행 활성화] 가 꺼진다', await 발견.유행활성화체크.isChecked(), false, { blocker: true });
    });

    await test.step('비로그인 창에서 "/" 진입', async () => {
      새쪽 = await 새창열기(page);
      await new 정보페이지화면(새쪽).첫화면열기();
      await verify('정보 페이지 "/about" 이 노출된다', new URL(새쪽.url()).pathname, expected.도착주소);
    });
  } finally {
    await 새쪽?.context().close();
    if (원래유행 !== undefined) await 발견.유행켜고끄기(원래유행 === false ? true : 원래유행);
    if (원래랜딩 !== undefined && 원래랜딩 !== '유행중') await 브랜딩.랜딩바꾸기(원래랜딩);
  }
});
