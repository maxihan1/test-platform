import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-023',
  name: '유저 · 제재 화면 qa_player2 상세 패널에서 새로 고침 시 qa_player2 상세 패널이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 상세 패널 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('qa_player2 상세 패널 진입', async () => {
    await 화면.열기({ q: 'qa_player2', id: await 계정번호(page, 'qa_player2') });
    await verify('qa_player2 상세 패널이 표시된다', await 화면.상세아이디(), 'qa_player2', { blocker: true });
  });
  await test.step('새로 고침', async () => {
    await 화면.다시불러오기();
    await verify('qa_player2 상세 패널이 노출된다', await 화면.상세아이디(), 'qa_player2');
  });
});
