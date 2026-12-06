import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 이메일확인하기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 가입설정화면계정 } from './pages/settings-registrations-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PENDING-006',
  name: '그 계정 토큰으로 API 요청 시 응답 코드 403 과 "Your login is currently pending approval" 이 반환된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['케이스가 만든 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('승인 대기 계정 API 응답 코드').default(403),
    오류문구: z.string().describe('승인 대기 계정 API 오류 문구').default('Your login is currently pending approval'),
  }),
});

test(spec, async ({ page, params, expected, request }) => {
  const 설정 = new 가입설정화면계정(page);
  const 아이디 = 고유이름('mdo');
  let 토큰 = '';

  try {
    await test.step('API 로 가입한 승인 대기 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 설정.바꾸기('가입하려면 승인이 필요함', false);
      try {
        const 앱 = (await (await page.request.post('/api/v1/apps', { form: { client_name: 'mdo-test-pending', redirect_uris: 'urn:ietf:wg:oauth:2.0:oob', scopes: 'read write' } })).json()) as { client_id: string; client_secret: string };
        const 앱토큰 = (await (await page.request.post('/oauth/token', { form: { grant_type: 'client_credentials', client_id: 앱.client_id, client_secret: 앱.client_secret, scope: 'read write' } })).json()) as { access_token: string };
        const 가입 = await page.request.post('/api/v1/accounts', {
          headers: { Authorization: `Bearer ${앱토큰.access_token}` },
          form: { username: 아이디, email: `${아이디}@maxihan.com`, password: `Mdo-${아이디}-9!`, agreement: 'true', locale: 'ko', reason: '자동 테스트 가입 이유' },
        });
        토큰 = ((await 가입.json()) as { access_token?: string }).access_token ?? '';
        await 이메일확인하기(page, await 계정번호찾기(page, 아이디));
      } finally {
        await 설정.바꾸기('누구나 가입 할 수 있음', false);
      }
      await verify('승인 대기 계정 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('그 계정 토큰으로 API 요청', async () => {
      const 응답 = await request.get('/api/v1/accounts/verify_credentials', { headers: { Authorization: `Bearer ${토큰}` } });
      const 몸 = await 응답.text();
      const 코드 = await verify('응답 코드 403 이 반환된다', 응답.status(), expected.응답코드);
      const 문구 = await verify('"Your login is currently pending approval" 이 반환된다', 몸.includes(expected.오류문구), true);
      await verify('응답 코드 403 과 "Your login is currently pending approval" 이 반환된다', 코드 && 문구, true);
    });
  } finally {
    await 설정.바꾸기('누구나 가입 할 수 있음', false);
    const 번호 = await 계정번호찾기(page, 아이디).catch(() => null);
    if (번호 !== null) await 계정지우기(page, 번호);
  }
});
