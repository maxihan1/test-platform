import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-020',
  name: '웹 앱 없는 경로 주소 진입 시 "요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    경로: z.string().startsWith('/deck/').describe('웹 앱에 없는 경로 — /deck/ 아래 없는 주소').default('/deck/tc-no-such-page'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 오류 = new 오류화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('웹 앱 없는 경로 주소 진입', async () => {
    await 오류.웹앱열기(params.경로);
    const 떴다 = await 오류.문구('요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"요청하신 페이지를 찾을 수 없습니다. 주소창에 적힌 URL이 확실히 맞나요?" 문구가 노출된다', 떴다, true);
  });
});
