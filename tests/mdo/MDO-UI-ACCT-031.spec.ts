import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정관계화면 } from './pages/account-relationships.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-031',
  name: '도구 줄에 [정지] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 팔로워 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('팔로워가 있는 로컬 계정 아이디').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정관계화면(page);

  await test.step('qa_user2 팔로워 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.팔로워열기(await 계정번호찾기(page, params.대상아이디));
    await verify('[팔로워] 필터 링크가 노출된다', await 화면.필터('팔로워').isVisible(), true, { blocker: true });
    await verify('도구 줄에 [정지] 버튼이 노출된다', await 화면.표.버튼('정지').isVisible(), true);
  });
});
