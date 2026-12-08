import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-033',
  name: '유저 · 제재 화면 qa_player2 정지 후 상세 패널 진입 시 제재 이력 정지 줄 상태 칩이 "적용 중"으로 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 정지 없음'],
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
  const 사유 = `[QA] BRO-FN-USER-033 ${표시}`;
  let 계정 = 0;
  await test.step('유저 · 제재 화면 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 화면.열기({ q: 'qa_player2' });
    await verify('qa_player2 줄에 [정지] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지').isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 정지 후 상세 패널 진입', async () => {
    await 제재걸기(page, 계정, 'SUSPEND', 사유);
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    await verify('제재 이력 정지 줄 상태 칩이 "적용 중"으로 표시된다', await 화면.이력칸글(사유, '상태'), '적용 중');
  });
});
