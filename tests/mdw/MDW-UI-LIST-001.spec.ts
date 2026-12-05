import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트번호찾기 } from './helpers/list-data.helper.js';
import { 리스트목록화면 } from './pages/lists.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-001',
  name: '머리말 "리스트"와 ⊕ 버튼, 리스트 "개발 소식"의 "명" 수가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 리스트목록화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('리스트 "개발 소식"이 있다', (await 리스트번호찾기(page, '개발 소식')).length > 0, true, { blocker: true });
  });

  await test.step('[리스트] 화면 진입', async () => {
    await 목록.열기();
    const 제목 = await verify('머리말 "리스트"가 노출된다', await 목록.제목.isVisible(), true);
    const 버튼 = await verify('⊕ 버튼이 노출된다', await 목록.만들기.isVisible(), true);
    const 수 = await verify('리스트 "개발 소식"의 "명" 수가 노출된다', await 목록.구성원수('개발 소식').isVisible(), true);
    await verify('머리말 "리스트"와 ⊕ 버튼, 리스트 "개발 소식"의 "명" 수가 노출된다', 제목 && 버튼 && 수, true);
  });
});
