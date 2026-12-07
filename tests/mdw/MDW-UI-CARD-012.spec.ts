import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공유기능흉내 } from './helpers/mock.helper.js';
import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-012',
  name: '[자세히] 메뉴에 [공유] 항목이 노출된다',
  precondition: ['공유를 지원하는 브라우저', '브라우저 공유 기능 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 카드 = 화면.글들.글('대체 텍스트를 깜빡한 사진');

  await test.step('일반 회원 로그인 후 hana_photo 프로필 화면 진입', async () => {
    await 공유기능흉내(page);
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
    await 화면.프로필열기('hana_photo');
    await 카드.끌어오기();
    await verify('hana_photo 글이 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
  });

  await test.step('공개 글 [자세히] 메뉴 선택', async () => {
    await 화면.카드메뉴열기(카드);
    await verify('[자세히] 메뉴에 [공유] 항목이 노출된다', await 화면.정확한메뉴항목('공유').isVisible(), true);
  });
});
