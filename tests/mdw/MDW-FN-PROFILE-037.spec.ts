import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 화면으로로그인 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-037',
  name: '다른 계정 [팔로우] 선택 시 "당신은 7500명의 사람을 넘어서 팔로우 할 수 없습니다" 문구가 노출된다',
  precondition: ['7,500명을 팔로우한 계정'],
  held: '보류 — 팔로우 7,500명을 채운 계정이 없다',
  params: z.object({
    limitId: z.string().describe('7,500명을 팔로우한 계정 아이디').optional().meta({ secret: true }),
    limitPassword: z.string().describe('7,500명을 팔로우한 계정 비밀번호').optional().meta({ secret: true }),
    대상: z.string().describe('팔로우할 다른 계정 사용자명 — 아직 팔로우하지 않은 계정'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('7,500명을 팔로우한 계정으로 로그인 후 다른 계정 프로필 진입', async () => {
    await 화면으로로그인(page, params.limitId, params.limitPassword);
    await 화면.관계까지열기(params.대상);
    await verify('[팔로우] 버튼이 노출된다', await 화면.팔로우.isVisible(), true, { blocker: true });
  });

  await test.step('다른 계정 [팔로우] 선택', async () => {
    await 화면.관계버튼누르기(화면.팔로우);
    await verify('"당신은 7500명의 사람을 넘어서 팔로우 할 수 없습니다" 문구가 노출된다', await 나타났나(화면.문구('당신은 7500명의 사람을 넘어서 팔로우 할 수 없습니다')), true);
  });
});
