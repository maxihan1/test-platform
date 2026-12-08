import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-032',
  name: '유저 · 제재 화면 qa_player1 상세 패널 진입 시 캐릭터 줄 [직업] · [위치] 칸이 비어 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 계정 = 0;
  await test.step('qa_player1 상세 패널 진입', async () => {
    계정 = await 계정번호(page, 'qa_player1');
    await 화면.열기({ id: 계정 });
    await verify('상세 패널이 노출된다', await 화면.상세제목.isVisible(), true, { blocker: true });

    const 직업 = await verify('캐릭터 줄 [직업] 칸이 비어 표시된다', await 화면.캐릭터칸글('qa_player1', '직업'), '');
    const 위치 = await verify('캐릭터 줄 [위치] 칸이 비어 표시된다', await 화면.캐릭터칸글('qa_player1', '위치'), '');
    await verify('캐릭터 줄 [직업] · [위치] 칸이 비어 표시된다', 직업 && 위치, true);
  });
});
