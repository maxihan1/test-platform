import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-TAG-001',
  name: '"참여자"와 "게시물" 수가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('#카페 해시태그 화면 진입', async () => {
    await 화면.열기('카페');
    await 화면.머리그려질때까지('카페');
    const 참여자있음 = await 화면.통계('참여자').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 참여자 = await verify('"참여자" 수가 노출된다', 참여자있음, true);
    const 게시물 = await verify('"게시물" 수가 노출된다', await 화면.통계('게시물').isVisible(), true);
    await verify('"참여자"와 "게시물" 수가 노출된다', 참여자 && 게시물, true);
  });
});
