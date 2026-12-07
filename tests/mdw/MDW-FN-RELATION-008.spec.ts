import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-008',
  name: 'promo_lee 프로필 진입 시 "이 프로필 또는 서버는 mastodon.maxihan.com의 중재자에 의해 숨겨졌습니다."와 [그래도 프로필 보기]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('promo_lee 계정이 있다', (await 계정번호(page, 'promo_lee')).length > 0, true, { blocker: true });
  });

  await test.step('promo_lee 프로필 진입', async () => {
    await 화면.열어보기('promo_lee');
    const 문구 = await verify('"이 프로필 또는 서버는 mastodon.maxihan.com의 중재자에 의해 숨겨졌습니다."가 노출된다', await 나타났나(화면.문구('이 프로필 또는 서버는 mastodon.maxihan.com의 중재자에 의해 숨겨졌습니다.')), true);
    const 버튼 = await verify('[그래도 프로필 보기]가 노출된다', await 화면.그래도보기.isVisible(), true);
    await verify('"이 프로필 또는 서버는 mastodon.maxihan.com의 중재자에 의해 숨겨졌습니다."와 [그래도 프로필 보기]가 노출된다', 문구 && 버튼, true);
  });
});
