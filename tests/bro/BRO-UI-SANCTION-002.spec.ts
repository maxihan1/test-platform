import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-SANCTION-002',
  name: '[qa_player2 채팅 금지] 창에 안내 "채팅 금지는 게임 서버가 읽어 채팅을 막습니다."와 [닫기] · [채팅 금지] 버튼이 노출된다',
  platforms: ['desktop'],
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
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  await test.step('유저 · 제재 화면 진입', async () => {
    await 화면.열기({ q: 'qa_player2' });
    await verify('qa_player2 검색 결과 줄이 노출된다', await 화면.줄('qa_player2').isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 줄 [채팅 금지] 버튼 선택', async () => {
    await 화면.누르기(화면.줄버튼('qa_player2', '채팅 금지'));
    const 창 = await verify('[qa_player2 채팅 금지] 창이 노출된다', await 화면.보일때까지(화면.제재창('qa_player2 채팅 금지')), true);
    const 안내 = await verify('[qa_player2 채팅 금지] 창 안내 글이 노출된다', await 화면.창안내('채팅 금지는 게임 서버가 읽어 채팅을 막습니다.').isVisible(), true);
    const 닫기 = await verify('[닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    const 실행 = await verify('[채팅 금지] 버튼이 노출된다', await 화면.창.버튼('채팅 금지').isVisible(), true);
    await verify('[qa_player2 채팅 금지] 창에 안내 "채팅 금지는 게임 서버가 읽어 채팅을 막습니다."와 [닫기] · [채팅 금지] 버튼이 노출된다', 창 && 안내 && 닫기 && 실행, true);
  });
});
