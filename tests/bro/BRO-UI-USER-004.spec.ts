import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-USER-004',
  name: '머리에 "qa_player1" · "#1 · qa_player1@maxihan.com" · 상태 칩 · [닫기]가 노출된다',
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

    const 아이디 = await verify('머리에 "qa_player1"이 노출된다', await 화면.상세아이디(), 'qa_player1');
    const 번호 = await verify('머리에 "#1 · qa_player1@maxihan.com"이 노출된다', await 화면.상세머리글('#1 · qa_player1@maxihan.com').isVisible(), true);
    const 칩 = await verify('머리에 상태 칩이 노출된다', /^(정상|정지|채팅 금지)( 채팅 금지)?$/.test(await 화면.상세상태칩글()), true);
    const 닫기 = await verify('머리에 [닫기] 버튼이 노출된다', await 화면.상세닫기.isVisible(), true);
    await verify('머리에 "qa_player1" · "#1 · qa_player1@maxihan.com" · 상태 칩 · [닫기]가 노출된다', 아이디 && 번호 && 칩 && 닫기, true);
  });
});
