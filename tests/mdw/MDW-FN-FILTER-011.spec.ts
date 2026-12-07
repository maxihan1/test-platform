import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 글올리기, 글지우기, 표식, type 올린글 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 이서버피드열기 } from './helpers/feed.helper.js';
import type { Page } from '@playwright/test';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-011',
  name: '내용 경고에 "tcfilter"를 넣은 글이 있는 [실시간 피드] 진입 시 그 글이 표시되지 않는다',
  precondition: ['키워드 "tcfilter" 숨기기 필터가 있는 신규 가입 계정'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 편집 = new 필터편집화면(page);
  const 목록 = new 필터목록화면(page);
  const 고유 = 표식('MDW-FN-FILTER-011');
  let 창: Page | undefined;
  let 글: 올린글 | undefined;

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
    });

    await test.step('키워드 "tcfilter" 숨기기 필터 만들기', async () => {
      await 편집.만들기({ 제목: 'MDW-FN-FILTER-011 숨기기', 키워드: 'tcfilter', 컨텍스트: ['퍼블릭 타임라인'], 동작: '완전히 숨기기', 전체매칭: true });
      await verify('키워드 "tcfilter" 숨기기 필터가 만들어진다', await 목록.필터('MDW-FN-FILTER-011 숨기기').isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 글 게시', async () => {
      창 = await 다른계정새창(page, params.user2Id, params.user2Password);
      글 = await 글올리기(창, 고유, { 내용경고: 'tcfilter' });
      await verify('두 번째 사용자 글이 게시된다', 글.id.length > 0, true, { blocker: true });
    });

    await test.step('내용 경고에 "tcfilter"를 넣은 글이 있는 [실시간 피드] 진입', async () => {
      await 이서버피드열기(page);
      await verify('그 글이 표시되지 않는다', await 웹.글들.글(고유).상자.isVisible(), false);
    });
  } finally {
    if (창) {
      if (글) await 글지우기(창, 글.id);
      await 창.context().close();
    }
  }
});
