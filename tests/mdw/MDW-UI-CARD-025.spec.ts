import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 필터만들기, 필터지우기 } from './helpers/settings-data.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-025',
  name: '그 필터가 "만료된 필터!"로 노출된다',
  precondition: ['만료된 필터가 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 필터이름 = 'MDW-UI-CARD-025 필터';

  try {
    await test.step('일반 회원 로그인 후 필터 준비', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 필터지우기(page, 필터이름);
      await 필터만들기(page, 필터이름, { 동작: 'warn', 문맥: ['home', 'notifications', 'public', 'thread', 'account'], 만료초: 1 });
      await 화면.프로필열기('hana_photo');
      const 카드 = 화면.글들.글('대체 텍스트를 깜빡한 사진');
      await 카드.끌어오기();
      await verify('필터할 글이 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
    });

    await test.step('글 [이 게시물을 필터] 선택', async () => {
      const 카드 = 화면.글들.글('대체 텍스트를 깜빡한 사진');
      await 화면.필터창열기(카드);
      await 화면.필터창검색(필터이름);
      await verify('그 필터가 "만료된 필터!"로 노출된다', await 화면.필터항목문구(필터이름, '만료된 필터!').isVisible(), true);
    });
  } finally {
    await 필터지우기(page, 필터이름);
  }
});
