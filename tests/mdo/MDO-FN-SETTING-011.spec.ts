import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';
import type { Page } from '@playwright/test';

import { 새창열기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 정보페이지화면 } from './pages/about-settings.page.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-011',
  name: '랜딩 페이지 [로컬 실시간 피드] · 로컬 실시간 피드 접근 [로그인한 사용자들만] 상태의 비로그인 창에서 "/" 진입 시 정보 페이지 "/about" 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 랜딩 페이지 [로컬 실시간 피드] · 로컬 실시간 피드 접근 [로그인한 사용자들만]'],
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
  let 원래접근: string | undefined;
  let 새쪽: Page | undefined;

  try {
    await test.step('랜딩 페이지 [로컬 실시간 피드] 와 로컬 실시간 피드 접근 [로그인한 사용자들만] 설정', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 브랜딩.열기();
      원래랜딩 = await 브랜딩.고른랜딩();
      await 발견.열기();
      원래접근 = await 발견.고른로컬피드접근();
      await 브랜딩.랜딩바꾸기('로컬 실시간 피드');
      await 발견.로컬피드접근바꾸기('로그인한 사용자들만');
      await 브랜딩.열기();
      await verify('랜딩 페이지가 [로컬 실시간 피드] 로 노출된다', await 브랜딩.고른랜딩(), '로컬 실시간 피드', { blocker: true });
      await 발견.열기();
      await verify('로컬 실시간 피드 접근이 [로그인한 사용자들만] 으로 노출된다', await 발견.고른로컬피드접근(), '로그인한 사용자들만', { blocker: true });
    });

    await test.step('비로그인 창에서 "/" 진입', async () => {
      새쪽 = await 새창열기(page);
      await new 정보페이지화면(새쪽).첫화면열기();
      await verify('정보 페이지 "/about" 이 노출된다', new URL(새쪽.url()).pathname, expected.도착주소);
    });
  } finally {
    await 새쪽?.context().close();
    if (원래접근 !== undefined) await 발견.로컬피드접근바꾸기(원래접근 === '로그인한 사용자들만' ? '모두' : 원래접근);
    if (원래랜딩 !== undefined) await 브랜딩.랜딩바꾸기(원래랜딩 === '로컬 실시간 피드' ? '유행중' : 원래랜딩);
  }
});
