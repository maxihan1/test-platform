import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-INVITE-003',
  name: '[초대 링크 생성하기] 선택 시 목록에 링크 복사칸 · [복사] · 만든 사람 · [이용 수] · [만료] · [비활성화] 가 있는 초대가 표시된다',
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
  let 전: string[] = [];
  let 새것: string[] = [];

  try {
    await test.step('초대 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('[초대 링크 생성하기] 버튼이 노출된다', await 화면.생성버튼.isVisible(), true, { blocker: true });
      전 = await 화면.초대주소들();
    });

    await test.step('[초대 링크 생성하기] 선택', async () => {
      await 화면.생성하기();
      새것 = (await 화면.초대주소들()).filter((주소) => !전.includes(주소));
      const 주소 = 새것[0] ?? '';
      await verify('신규 초대 줄이 표시된다', 새것.length, 1, { blocker: true });
      const 복사칸 = await verify('신규 초대에 링크 복사칸이 있다', await 화면.줄복사칸(주소).isVisible(), true);
      const 복사 = await verify('신규 초대에 [복사] 버튼이 있다', await 화면.줄복사(주소).isVisible(), true);
      const 만든사람 = await verify('신규 초대에 만든 사람이 있다', (await 화면.줄만든사람(주소)) !== '', true);
      const 이용수 = await verify('[이용 수] 열이 있다', await 화면.이용수머리.isVisible(), true);
      const 만료 = await verify('[만료] 열이 있다', await 화면.만료머리.isVisible(), true);
      const 비활성화 = await verify('신규 초대에 [비활성화] 가 있다', await 화면.줄비활성화(주소).isVisible(), true);
      await verify('목록에 링크 복사칸 · [복사] · 만든 사람 · [이용 수] · [만료] · [비활성화] 가 있는 초대가 표시된다', 복사칸 && 복사 && 만든사람 && 이용수 && 만료 && 비활성화, true);
    });
  } finally {
    for (const 주소 of 새것) await 화면.비활성화(주소).catch(() => undefined);
  }
});
