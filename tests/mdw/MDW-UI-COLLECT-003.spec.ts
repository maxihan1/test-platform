import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호 } from './helpers/api.helper.js';
import { 역할로그인 } from './helpers/account-window.helper.js';
import { 컬렉션목록화면 } from './pages/collections.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-003',
  name: '제목 "qa_user1 님의 컬렉션"과 탭 [나를 추천함]이 노출된다',
  precondition: ['두 번째 사용자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 컬렉션목록화면(page);

  await test.step('두 번째 사용자 로그인', async () => {
    await 역할로그인(page, params.user2Id, params.user2Password);
    await verify('qa_user1 계정이 있다', (await 계정번호(page, 'qa_user1')).length > 0, true, { blocker: true });
  });

  await test.step('qa_user1 컬렉션 목록 화면 진입', async () => {
    await 목록.열기('qa_user1');
    const 제목 = await verify('제목 "qa_user1 님의 컬렉션"이 노출된다', await 목록.화면제목('qa_user1 님의 컬렉션').isVisible(), true);
    const 탭 = await verify('[나를 추천함] 탭이 노출된다', await 목록.탭('나를 추천함').isVisible(), true);
    await verify('제목 "qa_user1 님의 컬렉션"과 탭 [나를 추천함]이 노출된다', 제목 && 탭, true);
  });
});
