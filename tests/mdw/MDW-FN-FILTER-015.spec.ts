import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 표식 } from './helpers/api.helper.js';
import type { Page } from '@playwright/test';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-015',
  name: '두 번째 사용자 필터 편집 주소 진입 시 두 번째 사용자 필터 내용이 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);
  const 제목 = 표식('MDW-FN-FILTER-015 남의 필터');
  let 창: Page | undefined;
  let 주소 = '';

  try {
    await test.step('두 번째 사용자 필터 만들기', async () => {
      창 = await 다른계정새창(page, params.user2Id, params.user2Password);
      await new 필터편집화면(창).만들기({ 제목, 키워드: 'tcother', 컨텍스트: ['홈 & 리스트'] });
      const 남목록 = new 필터목록화면(창);
      await 남목록.열기();
      주소 = await 남목록.필터주소(제목);
      await verify('두 번째 사용자 필터가 만들어진다', 주소.includes('/filters/'), true, { blocker: true });
    });

    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 웹.홈열기();
      await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 필터 편집 주소 진입', async () => {
      await 편집.주소로열고그려질때까지(주소);
      await verify('두 번째 사용자 필터 내용이 노출되지 않는다', (await 편집.제목값()) === 제목, false);
    });
  } finally {
    if (창) {
      const 남목록 = new 필터목록화면(창);
      await 남목록.열기();
      if (await 남목록.필터(제목).isVisible()) await 남목록.필터삭제(제목);
      await 창.context().close();
    }
  }
});
