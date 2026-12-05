import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';
import { 확인링크화면 } from './pages/confirmation.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EMAIL-003',
  name: '확인 링크 다시 보내기 화면에 없는 이메일 입력 후 제출 시 로그인 화면으로 이동하고 "이메일 주소가 저희 데이터베이스에 있는 경우, 몇 분 내에" 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 확인링크화면(page);
  const 로그인 = new 로그인화면(page);

  await test.step('확인 링크 다시 보내기 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[확인 링크 다시 보내기] 버튼이 노출된다', await 화면.다시보내기.isVisible(), true, { blocker: true });
  });

  await test.step('확인 링크 다시 보내기 화면에 없는 이메일 입력 후 제출', async () => {
    await 화면.다시보내기요청(`${가입이름()}@maxihan.com`);
    const 이동 = await verify('[로그인] 화면이 노출된다', 로그인.경로(), '/auth/sign_in');
    const 문구 = await verify('"이메일 주소가 저희 데이터베이스에 있는 경우, 몇 분 내에" 문구가 노출된다', await 로그인.문구('이메일 주소가 저희 데이터베이스에 있는 경우, 몇 분 내에').isVisible(), true);
    await verify('로그인 화면으로 이동하고 "이메일 주소가 저희 데이터베이스에 있는 경우, 몇 분 내에" 문구가 노출된다', 이동 && 문구, true);
  });
});
