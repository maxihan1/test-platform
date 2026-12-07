import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-041',
  name: '그 계정 상세 화면 진입 시 "이 계정의 데이터는 복구할 수 없도록 삭제되었습니다." 로 시작하는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 데이터를 삭제한 정지 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('데이터를 삭제한 정지 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'suspend');
      await 상세.열기(계정.번호);
      await 확인창답하기(page, true);
      await 상세.조치누르기('데이터 삭제');
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세 화면 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 상세.열기(번호);
      const 떴다 = await 상세.다시열며기다리기(상세.삭제안내, 10_000);
      await verify('"이 계정의 데이터는 복구할 수 없도록 삭제되었습니다." 로 시작하는 안내가 노출된다', 떴다, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호).catch(() => undefined);
  }
});
