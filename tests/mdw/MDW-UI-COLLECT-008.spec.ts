import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 컬렉션만들기, 컬렉션지우기 } from './helpers/list-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-008',
  name: '"이 작업은 되돌릴 수 없습니다." 확인 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);
  const 머리 = 'MDW-UI-COLLECT-008';

  try {
    await test.step('일반 회원 로그인 후 내 컬렉션 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 컬렉션지우기(page, 머리);
      const 번호 = await 컬렉션만들기(page, 머리, ['hana_photo']);
      await 컬렉션.열기(`/collections/${번호}`);
      await verify('내 컬렉션 화면이 노출된다', await 컬렉션.이름.isVisible(), true, { blocker: true });
    });

    await test.step('내 컬렉션 [컬렉션 지우기] 선택', async () => {
      await 컬렉션.지우기창열기();
      await verify('"이 작업은 되돌릴 수 없습니다." 확인 창이 노출된다', await 컬렉션.뜬창.글('이 작업은 되돌릴 수 없습니다.').isVisible(), true);
    });
  } finally {
    await 컬렉션지우기(page, 머리);
  }
});
