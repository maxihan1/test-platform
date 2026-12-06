import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-INVITE-005',
  name: '[전부 비활성화] 선택 후 확인 창 취소 시 "확실합니까?" 확인 창이 노출되고 취소 뒤 초대 목록이 그대로다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 초대 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);
  let 내초대 = '';

  try {
    await test.step('초대 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('[전부 비활성화] 버튼이 노출된다', await 화면.전부비활성화.isVisible(), true, { blocker: true });
      await 화면.생성하기();
      내초대 = await 화면.맨위초대주소();
      await verify('케이스가 만든 초대가 사용 가능한 상태로 표시된다', (await 화면.줄(내초대).isVisible()) && !(await 화면.줄칸(내초대, '만료됨').isVisible()), true, { blocker: true });
    });

    await test.step('[전부 비활성화] 선택 후 확인 창 취소', async () => {
      const 창글 = await 화면.전부비활성화취소();
      const 창 = await verify('"확실합니까?" 확인 창이 노출된다', 창글, '확실합니까?');
      await 화면.열기();
      const 그대로 = await verify('취소 뒤 초대 목록이 그대로다', (await 화면.줄(내초대).isVisible()) && !(await 화면.줄칸(내초대, '만료됨').isVisible()), true);
      await verify('"확실합니까?" 확인 창이 노출되고 취소 뒤 초대 목록이 그대로다', 창 && 그대로, true);
    });
  } finally {
    if (내초대 !== '') await 화면.비활성화(내초대);
  }
});
