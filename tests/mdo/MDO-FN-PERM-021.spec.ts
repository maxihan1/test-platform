import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { type 만든계정, 로컬계정만들기 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-021',
  name: '그 계정 상세에서 [허가] 선택 · 확인 창 수락 시 "성공적으로 <아이디>의 가입 신청서를 승인했습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · 케이스가 만든 승인 대기 계정'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    알림문구: z.string().describe('승인 알림 문구 — <아이디> 자리에 계정 아이디').default('성공적으로 <아이디>의 가입 신청서를 승인했습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true });
    });

    await test.step('그 계정 상세에서 [허가] 선택 · 확인 창 수락', async () => {
      const 번호 = 계정?.번호 ?? '';
      const 아이디 = 계정?.아이디 ?? '';
      await 로그인하기(page, params.modId, params.modPassword);
      await 상세.열기(번호);
      await 상세.그려질때까지(아이디);
      await verify('그 계정 상세 화면 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 아이디, { blocker: true });
      await 확인창답하기(page, true);
      await 상세.누르기('허가');
      await verify('"성공적으로 <아이디>의 가입 신청서를 승인했습니다" 알림이 노출된다', await 상세.틀.알림.글(expected.알림문구.replace('<아이디>', 아이디)).isVisible(), true);
    });
  } finally {
    if (계정 !== undefined) {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 계정지우기(page, 계정.번호);
    }
  }
});
