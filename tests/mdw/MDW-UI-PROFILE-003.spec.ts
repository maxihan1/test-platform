import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-003',
  name: '표시 이름과 "@hana_photo@mastodon.maxihan.com" · [?] · [핸들 복사]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('hana_photo');
    await verify('hana_photo 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 화면 진입', async () => {

    const 이름 = await verify('표시 이름이 노출된다', await 화면.이름.isVisible(), true);
    const 핸들 = await verify('"@hana_photo@mastodon.maxihan.com" 핸들이 노출된다', await 화면.문구('@hana_photo@mastodon.maxihan.com').isVisible(), true);
    const 물음 = await verify('[?] 버튼이 노출된다', await 화면.핸들.isVisible(), true);
    const 복사 = await verify('[핸들 복사] 버튼이 노출된다', await 화면.핸들복사.isVisible(), true);
    await verify('표시 이름과 "@hana_photo@mastodon.maxihan.com" · [?] · [핸들 복사]가 노출된다', 이름 && 핸들 && 물음 && 복사, true);
  });
});
