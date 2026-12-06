import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-030',
  name: '그 계정 상세에서 [허가] 선택 · 확인 창 수락 시 승인 대기 목록으로 이동하고 "성공적으로 <아이디>의 가입 신청서를 승인했습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 승인 대기 계정'],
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
    await test.step('승인 대기 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true });
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세에서 [허가] 선택 · 확인 창 수락', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      await 확인창답하기(page, true);
      await 상세.조치누르기('허가');
      const 이동 = await verify('승인 대기 목록으로 이동한다', new URL(page.url()).searchParams.get('status'), 'pending');
      const 알림 = await verify('허가 뒤 "성공적으로 <아이디>의 가입 신청서를 승인했습니다" 알림이 노출된다', await 상세.틀.알림.글(`성공적으로 ${아이디}의 가입 신청서를 승인했습니다`).isVisible(), true);
      await verify('승인 대기 목록으로 이동하고 "성공적으로 <아이디>의 가입 신청서를 승인했습니다" 알림이 노출된다', 이동 && 알림, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
