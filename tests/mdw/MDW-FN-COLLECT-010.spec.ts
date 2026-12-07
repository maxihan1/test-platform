import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 컬렉션지우기 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COLLECT-010',
  name: '컬렉션 이름 입력 후 [컬렉션 만들기] 선택 시 "새 컬렉션을 공유하세요!" 창이 노출된다',
  precondition: ['컬렉션 만들기 2/2 단계'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 만들기 = new 컬렉션만들기화면(page);
  const 머리 = 'MDW-FN-COLLECT-010';

  try {
    await test.step('일반 회원 로그인 후 컬렉션 만들기 2/2 단계 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 컬렉션지우기(page, 머리);
    await 만들기.열기();
    await 만들기.계정추가('hana_photo', 'hana_photo');
    await 만들기.다음단계로();
    await verify('컬렉션 만들기 2/2 단계 화면이 노출된다', await 만들기.이름칸.isVisible(), true, { blocker: true });
    });

    await test.step('이름 입력 후 [컬렉션 만들기] 선택', async () => {
      await 만들기.칸채우기(만들기.이름칸, 머리);
      await 만들기.만들기누르기();
      await verify('"새 컬렉션을 공유하세요!" 창이 노출된다', await 나타났나(만들기.문구('새 컬렉션을 공유하세요!')), true);
    });
  } finally {
    await 컬렉션지우기(page, 머리);
  }
});
