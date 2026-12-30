import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 새창열기 } from './helpers/account-prep.helper.js';
import { 저장된리모트계정 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-050',
  name: '리모트 계정 상세 화면 진입 시 연합 관리 권한 없는 Moderator 에게 [프로필 업데이트] 버튼이 노출되지 않는다',
  platforms: ['desktop'],
  precondition: ['Moderator 계정 로그인 상태', '리모트 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 계정: { 번호: string; 도메인: string } | undefined;

  await test.step('Owner 에게 [프로필 업데이트]가 보이는 리모트 계정 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    계정 = await 저장된리모트계정(page);
    const 주인상세 = new 계정상세화면(page);
    await 주인상세.열기(계정.번호);
    await verify('Owner 에게 [프로필 업데이트] 버튼이 노출된다', await 주인상세.조치('프로필 업데이트').isVisible(), true, { blocker: true });
  });

  await test.step('리모트 계정 상세 화면 진입', async () => {
    if (계정 === undefined) throw new Error('리모트 계정이 없다');
    const 창 = await 새창열기(page);
    try {
      await 로그인하기(창, params.modId, params.modPassword);
      const 상세 = new 계정상세화면(창);
      await 상세.열기(계정.번호);
      await verify('[수신함 URL] 줄이 노출된다', await 상세.정보줄('수신함 URL').isVisible(), true, { blocker: true });
      await verify('연합 관리 권한 없는 Moderator 에게 [프로필 업데이트] 버튼이 노출되지 않는다', await 상세.조치('프로필 업데이트').isVisible(), false);
    } finally {
      await 창.context().close();
    }
  });
});
