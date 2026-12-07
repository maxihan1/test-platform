import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-INVITE-008',
  name: '[초대 링크 생성하기] 선택 후 뒤로 가기 시 신규 초대가 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  techniques: ['오류 추정'],
  precondition: ['Owner 계정 로그인 상태 · 초대 화면 · 사용 횟수 제한 [1회] 선택'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);
  let 전: string[] = [];
  let 새것: string[] = [];

  try {
    await test.step('초대 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('[초대 링크 생성하기] 버튼이 노출된다', await 화면.생성버튼.isVisible(), true, { blocker: true });
      await 화면.횟수선택('1회');
      전 = await 화면.초대주소들();
    });

    await test.step('[초대 링크 생성하기] 선택 후 뒤로 가기', async () => {
      await 화면.생성후뒤로가기();
      await 화면.열기();
      새것 = (await 화면.초대주소들()).filter((주소) => !전.includes(주소));
      await verify('신규 초대가 두 번 처리되지 않고 1건만 남는다', 새것.length, 1);
    });
  } finally {
    for (const 주소 of 새것) await 화면.비활성화(주소).catch(() => undefined);
  }
});
