import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내보내기화면 } from './pages/export.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-IMPORT-003',
  name: '표에 "게시물" · "팔로우" · "리스트" · "필터" 행과 [CSV] · [JSON] 다운로드가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 내보내기화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('/settings/export 진입', async () => {
    await 화면.열기();
    const 게시물 = await verify('"게시물" 행이 노출된다', await 화면.행('게시물').isVisible(), true);
    const 팔로우 = await verify('"팔로우" 행이 노출된다', await 화면.행('팔로우').isVisible(), true);
    const 리스트 = await verify('"리스트" 행이 노출된다', await 화면.행('리스트').isVisible(), true);
    const 필터 = await verify('"필터" 행이 노출된다', await 화면.행('필터').isVisible(), true);
    const csv = await verify('[CSV] 다운로드가 노출된다', await 화면.링크('CSV').isVisible(), true);
    const json = await verify('[JSON] 다운로드가 노출된다', await 화면.링크('JSON').isVisible(), true);
    await verify('표에 "게시물" · "팔로우" · "리스트" · "필터" 행과 [CSV] · [JSON] 다운로드가 노출된다', 게시물 && 팔로우 && 리스트 && 필터 && csv && json, true);
  });
});
