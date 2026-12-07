import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-034',
  name: '[조치 취하기] 선택 후 뒤로 가기 시 경고 처벌 기록이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정의 조치 취하기 화면 · 유형 [경고 보내기] · 이메일 알림 체크 해제'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    처벌수: z.number().describe('생긴 경고 처벌 기록 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  const 조치 = new 조치화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 조치 취하기 화면 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 조치.열기(계정.번호, 'none');
      await 조치.유형고르기('경고 보내기');
      await 조치.알림끄기();
      await verify('[경고 보내기]가 선택된 채 노출된다', await 조치.유형('경고 보내기').isChecked(), true, { blocker: true });
    });

    await test.step('[조치 취하기] 선택 후 뒤로 가기', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 조치.제출후뒤로가기();
      await 상세.열기(번호);
      await verify('경고 처벌 기록이 두 번 처리되지 않고 1건만 남는다', await 상세.처벌카드들.count(), expected.처벌수);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
