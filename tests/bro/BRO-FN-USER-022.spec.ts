import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-022',
  name: '유저 · 제재 화면 qa_player2 줄 [정지] 등록 시 표 줄에 [정지 해제] 버튼이 노출되고 상세 패널 제재 이력에 정지 줄이 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 상세 패널 열림 · 정지 없음'],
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
  const 표시 = Date.now().toString(36);
  const 사유 = `[QA] BRO-FN-USER-022 ${표시}`;
  await test.step('qa_player2 상세 패널 진입', async () => {
    await 화면.열기({ q: 'qa_player2', id: await 계정번호(page, 'qa_player2') });
    await verify('qa_player2 상세 패널이 표시된다', await 화면.상세아이디(), 'qa_player2', { blocker: true });
    await verify('qa_player2 줄에 [정지] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지').isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 줄 [정지] 등록', async () => {
    await 화면.창열기(화면.줄버튼('qa_player2', '정지'), 'qa_player2 정지');
    await 화면.사유넣기(사유);
    await 화면.창버튼누르고다시그려질때까지('정지');
    const 버튼 = await verify('표 줄에 [정지 해제] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지 해제').isVisible(), true);
    const 이력 = await verify('상세 패널 제재 이력에 정지 줄이 표시된다', await 화면.이력칸글(사유, '종류'), '정지');
    await verify('표 줄에 [정지 해제] 버튼이 노출되고 상세 패널 제재 이력에 정지 줄이 표시된다', 버튼 && 이력, true);
  });
});
