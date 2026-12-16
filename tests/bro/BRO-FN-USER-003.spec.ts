import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 적용중제재수 } from './helpers/ops-query.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-003',
  name: '유저 · 제재 검색 칸에 "qa_player1" 입력 시 qa_player1 줄 상태 칩이 "정상"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player1 계정 제재 없음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('유저 · 제재 화면 진입', async () => {
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
    const 계정 = await 계정번호(page, 'qa_player1');
    const 제재수 = (await 적용중제재수(page, 계정, 'SUSPEND')) + (await 적용중제재수(page, 계정, 'CHAT_MUTE'));
    await verify('qa_player1 계정에 적용 중 제재가 없다', 제재수, 0, { blocker: true });
  });
  await test.step('유저 · 제재 검색 칸에 "qa_player1" 입력', async () => {
    await 화면.검색('qa_player1');
    await verify('qa_player1 줄 상태 칩이 "정상"으로 표시된다', await 화면.유저칸글('qa_player1', '상태'), '정상');
  });
});
