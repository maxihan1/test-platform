import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-010',
  name: '[공개범위와 반응] 창에서 [팔로워] 선택 시 인용 정책 선택이 비활성화되고 "마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('[공개범위와 반응] 창에서 [팔로워] 선택', async () => {
    await 화면.공개범위창열기();
    await 화면.공개범위고르기('팔로워');
    const 막힘 = await verify('[인용할 수 있는 사람] 선택 상자가 비활성화된다', await 화면.인용정책선택.isDisabled(), true);
    const 안내 = await verify('"마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다." 문구가 노출된다', await 화면.창문구('마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다.').isVisible(), true);
    await verify('인용 정책 선택이 비활성화되고 "마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다." 문구가 노출된다', 막힘 && 안내, true);
  });
});
