import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 확인창글받기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 경고프리셋화면계정 } from './pages/warning-presets-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-003',
  name: '경고 프리셋 [삭제] 선택 후 브라우저 확인 창 취소 시 "확실합니까?" 확인 창이 노출되고 취소 뒤 프리셋이 목록에 그대로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 경고 프리셋 1건 생성'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    확인문구: z.string().describe('확인 창 문구').default('확실합니까?'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 경고프리셋화면계정(page);
  const 제목 = 고유이름('mdopreset');

  try {
    await test.step('경고 프리셋 1건 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.만들기(제목, '자동 테스트 경고 프리셋');
      await verify('만든 경고 프리셋이 목록에 표시된다', await 화면.프리셋(제목).isVisible(), true, { blocker: true });
    });

    await test.step('경고 프리셋 [삭제] 선택 후 브라우저 확인 창 취소', async () => {
      const 창 = await 확인창글받기(page, false);
      await 화면.삭제누르기(제목);
      await 화면.틀.제목.waitFor();
      const 창떴다 = await verify('"확실합니까?" 확인 창이 노출된다', 창.글(), expected.확인문구);
      const 남음 = await verify('취소 뒤 프리셋이 목록에 그대로 표시된다', await 화면.프리셋(제목).isVisible(), true);
      await verify('"확실합니까?" 확인 창이 노출되고 취소 뒤 프리셋이 목록에 그대로 표시된다', 창떴다 && 남음, true);
    });
  } finally {
    await 화면.지우기(제목);
  }
});
