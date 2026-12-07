import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';
import { 유행게시물화면 } from './pages/trends-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TREND-005',
  name: '유행하는 게시물 화면 진입 시 [유행하는 게시물] 화면이 열린다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 발견하기 [유행 활성화] 끈 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    화면제목: z.string().describe('화면 제목').default('유행하는 게시물'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 발견 = new 서버설정발견하기화면(page);
  const 화면 = new 유행게시물화면(page);
  let 원래유행: boolean | undefined;

  try {
    await test.step('발견하기 [유행 활성화] 끄기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 발견.열기();
      원래유행 = await 발견.유행활성화체크.isChecked();
      await 발견.유행켜고끄기(false);
      await 발견.열기();
      await verify('[유행 활성화] 가 꺼진다', await 발견.유행활성화체크.isChecked(), false, { blocker: true });
    });

    await test.step('유행하는 게시물 화면 진입', async () => {
      await 화면.열기();
      await verify('[유행하는 게시물] 화면이 열린다', (await 화면.틀.제목.textContent())?.trim() ?? '', expected.화면제목);
    });
  } finally {
    if (원래유행 !== undefined) await 발견.유행켜고끄기(원래유행 === false ? true : 원래유행);
  }
});
