import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';
import { 암호재설정화면 } from './pages/password.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EMAIL-004',
  name: '[암호 재설정] 화면 없는 이메일로 [암호 재설정] 버튼 선택 시 로그인 화면으로 이동하고 "비밀번호 복구 링크를 받을 수 있습니다. 이 이메일을 받지 못했다면 스팸 폴더를 확인해 주세요." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 암호재설정화면(page);
  const 로그인 = new 로그인화면(page);

  await test.step('[암호 재설정] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[암호 재설정] 버튼이 노출된다', await 화면.재설정.isVisible(), true, { blocker: true });
  });

  await test.step('없는 이메일로 [암호 재설정] 버튼 선택', async () => {
    await 화면.재설정요청(`${가입이름()}@maxihan.com`);
    const 이동 = await verify('[로그인] 화면이 노출된다', 로그인.경로(), '/auth/sign_in');
    const 문구 = await verify('"비밀번호 복구 링크를 받을 수 있습니다. 이 이메일을 받지 못했다면 스팸 폴더를 확인해 주세요." 문구가 노출된다', await 로그인.문구('비밀번호 복구 링크를 받을 수 있습니다. 이 이메일을 받지 못했다면 스팸 폴더를 확인해 주세요.').isVisible(), true);
    await verify('로그인 화면으로 이동하고 "비밀번호 복구 링크를 받을 수 있습니다. 이 이메일을 받지 못했다면 스팸 폴더를 확인해 주세요." 문구가 노출된다', 이동 && 문구, true);
  });
});
