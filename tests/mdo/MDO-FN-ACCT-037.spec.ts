import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창로그인, 프로필꾸미기, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-037',
  name: '그 계정 상세에서 [아바타 삭제] 선택 · 확인 창 수락 시 "성공적으로 <아이디>의 아바타 이미지를 삭제하였습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 아바타를 올린 신규 로컬 계정'],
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
    await test.step('아바타를 올린 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      const 창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      try {
        await 프로필꾸미기(창, { 아바타: true });
      } finally {
        await 창.context().close();
      }
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세에서 [아바타 삭제] 선택 · 확인 창 수락', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 확인창답하기(page, true);
      await 상세.조치누르기('아바타 삭제');
      await verify('"성공적으로 <아이디>의 아바타 이미지를 삭제하였습니다" 알림이 노출된다', await 상세.틀.알림.글(`성공적으로 ${아이디}의 아바타 이미지를 삭제하였습니다`).isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
