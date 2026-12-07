import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-005',
  name: '사진 3장 글에 이미지 격자가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 카드 = 화면.글들.글('오늘 아침 한강 산책길');

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
  });

  await test.step('hana_photo 프로필 화면 진입', async () => {
    await 화면.프로필열기('hana_photo');
    await 카드.끌어오기();
    await verify('사진 3장 글에 이미지 격자가 노출된다', await 화면.카드버튼들(카드, 'ALT').count(), 3);
  });
});
