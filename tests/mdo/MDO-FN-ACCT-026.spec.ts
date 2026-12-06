import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, 고유이름, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-026',
  name: '그 계정 상세 화면 진입 시 가입 이유 말풍선과 "가입하려는 이유" 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 가입 이유 있는 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;
  const 이유 = `자동 테스트 가입 이유 ${고유이름('r')}`;
  try {
    await test.step('가입 이유 있는 승인 대기 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true, 가입이유: 이유 });
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세 화면 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 상세.열기(번호);
      const 말풍선 = await verify('가입 이유 말풍선이 노출된다', await 상세.참고사항(이유).isVisible(), true);
      const 표시 = await verify('"가입하려는 이유" 가 노출된다', await 상세.가입이유표시.isVisible(), true);
      await verify('가입 이유 말풍선과 "가입하려는 이유" 가 노출된다', 말풍선 && 표시, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
