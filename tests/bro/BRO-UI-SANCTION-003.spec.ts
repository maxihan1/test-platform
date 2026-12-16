import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-SANCTION-003',
  name: '[기간] 선택지 [1시간] · [1일] · [3일] · [7일] · [30일] · [해제할 때까지]가 노출되고 [1일]이 선택되어 있다',
  platforms: ['desktop'],
  precondition: ['[qa_player2 정지] 창 열림'],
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
  await test.step('qa_player2 줄 [정지] 버튼 선택', async () => {
    await 화면.열기({ q: 'qa_player2' });
    await 화면.창열기(화면.줄버튼('qa_player2', '정지'), 'qa_player2 정지');
    await verify('[qa_player2 정지] 창이 노출된다', await 화면.제재창('qa_player2 정지').isVisible(), true, { blocker: true });
  });
  await test.step('[기간] 선택 상자 진입', async () => {
    await 화면.기간칸진입();
    const 선택지 = await verify('[기간] 선택지 [1시간] · [1일] · [3일] · [7일] · [30일] · [해제할 때까지]가 노출된다', (await 화면.기간선택지들.allInnerTexts()).map((글) => 글.trim()).join(', '), '1시간, 1일, 3일, 7일, 30일, 해제할 때까지');
    const 고름 = await verify('[1일] 선택지가 선택 상태로 표시된다', await 화면.고른기간글(), '1일');
    await verify('[기간] 선택지 [1시간] · [1일] · [3일] · [7일] · [30일] · [해제할 때까지]가 노출되고 [1일]이 선택되어 있다', 선택지 && 고름, true);
  });
});
