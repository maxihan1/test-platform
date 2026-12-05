import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-011',
  name: '"아래 코드를 복사하여 이 게시물을 사용자님의 웹사이트에 임베드하세요." 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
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
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
    await 화면.프로필열기('hana_photo');
    await 카드.끌어오기();
    await verify('hana_photo 글이 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
  });

  await test.step('이 서버 공개 글 [자세히] 메뉴 [임베드 코드 받기] 선택', async () => {
    await 화면.카드메뉴열기(카드);
    await 화면.메뉴항목선택('임베드 코드 받기');
    const 떴다 = await 화면.창문구('아래 코드를 복사하여 이 게시물을 사용자님의 웹사이트에 임베드하세요.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"아래 코드를 복사하여 이 게시물을 사용자님의 웹사이트에 임베드하세요." 창이 노출된다', 떴다, true);
  });
});
