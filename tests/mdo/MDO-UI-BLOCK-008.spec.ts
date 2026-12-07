import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-008',
  name: '[새 이메일 도메인 차단] 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 차단된 이메일 도메인 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 차단된이메일도메인화면(page);
  const 새차단 = new 새이메일도메인차단화면(page);

  await test.step('차단된 이메일 도메인 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새로 추가하기] 버튼이 노출된다', await 화면.새로추가하기.isVisible(), true, { blocker: true });
  });

  await test.step('[새로 추가하기] 선택', async () => {
    await 화면.새로추가하기누르기();
    await 새차단.그려질때까지();
    await verify('[새 이메일 도메인 차단] 화면으로 이동한다', ((await 새차단.틀.제목.textContent()) ?? '').trim(), '새 이메일 도메인 차단');
  });
});
