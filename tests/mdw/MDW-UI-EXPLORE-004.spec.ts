import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-004',
  name: '탭 [게시물] · [해시태그] · [사람들] · [소식]이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행중화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('[유행 중] 화면 진입', async () => {
    await 화면.비어도열기();
    const 게시물 = await verify('[게시물] 탭이 노출된다', await 화면.탭('게시물').isVisible(), true);
    const 해시태그 = await verify('[해시태그] 탭이 노출된다', await 화면.탭('해시태그').isVisible(), true);
    const 사람들 = await verify('[사람들] 탭이 노출된다', await 화면.탭('사람들').isVisible(), true);
    const 소식 = await verify('[소식] 탭이 노출된다', await 화면.탭('소식').isVisible(), true);
    await verify('탭 [게시물] · [해시태그] · [사람들] · [소식]이 노출된다', 게시물 && 해시태그 && 사람들 && 소식, true);
  });
});
