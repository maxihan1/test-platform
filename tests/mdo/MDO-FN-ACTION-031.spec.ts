import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 조치화면 } from './pages/account-action.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-031',
  name: 'qa_user2 조치 취하기 화면 진입 시 [이메일로 사용자에게 알리기] 체크박스를 체크 해제할 수 있다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 조치 = new 조치화면(page);

  await test.step('qa_user2 조치 취하기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 조치.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('[조치 취하기] 버튼이 노출된다', await 조치.조치취하기.isVisible(), true, { blocker: true });
    await 조치.알림끄기();
    await verify('[이메일로 사용자에게 알리기] 체크박스를 체크 해제할 수 있다', await 조치.이메일알림.isChecked(), false);
  });
});
