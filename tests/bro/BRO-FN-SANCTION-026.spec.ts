import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-026',
  name: '유저 · 제재 화면 [정지 해제] 창 해제 사유 칸에 공백 3자 입력 후 [확인] 선택 시 "해제 사유를 1~200자로 입력하세요" 문구가 토스트로 노출된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 적용 중'],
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
  await test.step('qa_player2 계정 정지 등록 후 유저 · 제재 화면 진입', async () => {
    await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'SUSPEND', '[QA] BRO-FN-SANCTION-026 정지');
    await 화면.열기({ q: 'qa_player2' });
    await verify('[정지 해제] 버튼이 있는 qa_player2 줄이 표시된다', await 화면.줄버튼('qa_player2', '정지 해제').isVisible(), true, { blocker: true });
  });
  await test.step('[정지 해제] 창 해제 사유 칸에 공백 3자 입력 후 [확인] 선택', async () => {
    await 화면.창열기(화면.줄버튼('qa_player2', '정지 해제'), '정지 해제');
    await 화면.해제사유넣기('   ');
    await 화면.창버튼누르기('확인');
    await verify('"해제 사유를 1~200자로 입력하세요" 문구가 토스트로 노출된다', await 화면.보일때까지(화면.알림.글('해제 사유를 1~200자로 입력하세요')), true);
  });
});
