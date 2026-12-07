import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트만들기, 리스트지우기 } from './helpers/list-data.helper.js';
import { 리스트화면 } from './pages/list.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-005',
  name: '"리스트를 삭제할까요?" 확인 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);
  const 머리 = 'MDW-UI-LIST-005';
  let 번호 = '';

  try {
    await test.step('일반 회원 로그인 후 리스트 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 리스트지우기(page, 머리);
      번호 = await 리스트만들기(page, 머리);
      await 리스트.열기(번호);
      await verify('리스트 화면이 노출된다', await 리스트.제목.isVisible(), true, { blocker: true });
    });

    await test.step('리스트 [리스트 삭제] 선택', async () => {
      await 리스트.삭제창열기();
      await verify('"리스트를 삭제할까요?" 확인 창이 노출된다', await 리스트.뜬창.글('리스트를 삭제할까요?').isVisible(), true);
    });
  } finally {
    await 리스트지우기(page, 머리);
  }
});
