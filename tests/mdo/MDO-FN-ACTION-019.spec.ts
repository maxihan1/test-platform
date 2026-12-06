import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 팔로우추천화면계정 } from './pages/follow-recommendations-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-019',
  name: '[팔로우 추천] 관리 화면에서 그 계정 검색 시 제한된 계정이 팔로우 추천 목록에 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 제한된 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추천 = new 팔로우추천화면계정(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('제한된 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'silence');
      await 추천.열기();
      await verify('팔로우 추천 화면 제목이 노출된다', await 추천.틀.제목.isVisible(), true, { blocker: true });
    });

    await test.step('[팔로우 추천] 관리 화면에서 그 계정 검색', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await verify('제한된 계정이 팔로우 추천 목록에 표시되지 않는다', await 추천.표.줄(`@${아이디}`).count(), 0);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
