import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 개인멘션화면 } from './pages/conversations.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-DM-001',
  name: '[대화 보기] · [읽은 상태로 표시] · [대화 삭제] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 개인멘션화면(page);
  const 대화 = '좋아요! 10시에 망원 한강공원에서 봬요';

  await test.step('일반 회원 로그인 후 [개인 멘션] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await 화면.대화기다리기(대화);
    await verify('hana_photo 와의 대화가 노출된다', await 화면.대화(대화).isVisible(), true, { blocker: true });
  });

  await test.step('[개인 멘션] 화면 대화 메뉴 선택', async () => {
    await 화면.대화메뉴열기(대화);
    const 보기 = await verify('[대화 보기] 항목이 노출된다', await 화면.메뉴항목('대화 보기').isVisible(), true);
    const 읽음 = await verify('[읽은 상태로 표시] 항목이 노출된다', await 화면.메뉴항목('읽은 상태로 표시').isVisible(), true);
    const 삭제 = await verify('[대화 삭제] 항목이 노출된다', await 화면.메뉴항목('대화 삭제').isVisible(), true);
    await verify('[대화 보기] · [읽은 상태로 표시] · [대화 삭제] 항목이 노출된다', 보기 && 읽음 && 삭제, true);
  });
});
