import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-013',
  name: '유저 · 제재 화면 [qa_player2 정지] 창을 연 사이 API 로 qa_player2 정지 등록 후 창의 [정지] 선택 시 "같은 종류의 제재가 이미 걸려 있습니다. 먼저 해제하세요" 문구가 토스트로 노출된다',
  platforms: ['desktop'],
  precondition: ['[qa_player2 정지] 창 열림'],
  techniques: ['동등 분할'],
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
  await test.step('창을 연 사이 API 로 qa_player2 정지 등록 후 창의 [정지] 선택', async () => {
    await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'SUSPEND', '[QA] BRO-FN-SANCTION-013 먼저 등록');
    await 화면.사유넣기('[QA] BRO-FN-SANCTION-013 창');
    await 화면.창버튼누르기('정지');
    await verify('"같은 종류의 제재가 이미 걸려 있습니다. 먼저 해제하세요" 문구가 토스트로 노출된다', await 화면.보일때까지(화면.알림.글('같은 종류의 제재가 이미 걸려 있습니다. 먼저 해제하세요')), true);
  });
});
