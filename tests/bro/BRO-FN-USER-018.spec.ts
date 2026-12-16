import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정상세 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-018',
  name: '유저 · 제재 검색 칸에 qa_player2 캐릭터 이름 일부 입력 시 qa_player2 계정이 한 줄로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 캐릭터 이름 확인'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 일부 = '';
  await test.step('qa_player2 캐릭터 이름 조회 후 유저 · 제재 화면 진입', async () => {
    const 이름 = (await 계정상세(page, await 계정번호(page, 'qa_player2'))).characters[0]?.name ?? '';
    await verify('qa_player2 캐릭터 이름이 2자 이상으로 표시된다', 이름.length >= 2, true, { blocker: true });
    일부 = 이름.slice(1);
    await 화면.열기();
    await verify('유저 표가 노출된다', await 화면.유저표.isVisible(), true, { blocker: true });
  });
  await test.step('유저 · 제재 검색 칸에 qa_player2 캐릭터 이름 일부 입력', async () => {
    await 화면.검색(일부);
    await verify('qa_player2 계정이 한 줄로 표시된다', await 화면.줄('qa_player2').count(), 1);
  });
});
