import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API } from './helpers/api.helper.js';
import { 계정응답고치기 } from './helpers/mock.helper.js';
import { 관계읽기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-016',
  name: '이동한 계정 프로필 진입 시 "님은 자신의 새 계정이 다음과 같다고 표시했습니다:" 문구가 노출되고 팔로우 버튼이 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태', '일반 회원이 팔로우하지 않는 계정', '이동한 계정 응답 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 이동한 계정 응답 모킹', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await verify('일반 회원이 팔로우하지 않는 계정이다', (await 관계읽기(page, 'cafe_moon')).following, false, { blocker: true });
      const 새계정 = await API(page, 'GET', '/api/v1/accounts/lookup?acct=hana_photo');
      풀기 = await 계정응답고치기(page, 'cafe_moon', { moved: 새계정 });
      await verify('이동한 계정 응답 모킹이 걸린다', 풀기 !== undefined, true, { blocker: true });
    });

    await test.step('이동한 계정 프로필 진입', async () => {
      await 화면.관계까지열기('cafe_moon');
      const 문구 = await verify('"님은 자신의 새 계정이 다음과 같다고 표시했습니다:" 문구가 노출된다', await 나타났나(화면.문구('님은 자신의 새 계정이 다음과 같다고 표시했습니다:')), true);
      const 버튼 = await verify('이동한 계정의 팔로우 버튼이 노출되지 않는다', await 화면.팔로우버튼들.first().isVisible(), false);
      await verify('"님은 자신의 새 계정이 다음과 같다고 표시했습니다:" 문구가 노출되고 팔로우 버튼이 노출되지 않는다', 문구 && 버튼, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
