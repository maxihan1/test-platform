import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-003',
  name: '그 계정 조치 취하기 주소 진입 시 "이 계정은 이미 정지되었습니다." 배너가 노출되고 [제한] · [정지] 라디오가 비활성화된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 정지된 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  const 조치 = new 조치화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('정지된 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'suspend');
      await 상세.열기(계정.번호);
      await verify('그 계정 상세에 [정지 해제] 버튼이 노출된다', await 상세.조치('정지 해제').isVisible(), true, { blocker: true });
    });

    await test.step('그 계정 조치 취하기 주소 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 조치.열기(번호);
      const 배너 = await verify('"이 계정은 이미 정지되었습니다." 배너가 노출된다', await 조치.글자('이 계정은 이미 정지되었습니다.').isVisible(), true);
      const 제한 = await verify('[제한] 라디오가 비활성화된다', await 조치.유형('제한').isDisabled(), true);
      const 정지 = await verify('[정지] 라디오가 비활성화된다', await 조치.유형('정지').isDisabled(), true);
      await verify('"이 계정은 이미 정지되었습니다." 배너가 노출되고 [제한] · [정지] 라디오가 비활성화된다', 배너 && 제한 && 정지, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
