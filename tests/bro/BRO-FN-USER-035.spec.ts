import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 적용중제재수 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기, 제재풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-035',
  name: '유저 · 제재 화면 qa_player2 상세 패널 진입 시 "적용 중" 줄에만 [해제] 버튼이 노출된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 정지 적용 중 · 해제된 이력 있음'],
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
  const 사유 = `[QA] BRO-FN-USER-035 ${표시}`;
  let 계정 = 0;
  await test.step('qa_player2 계정 정지 해제 이력 등록 후 다시 정지 등록', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    const 번호 = await 제재걸기(page, 계정, 'SUSPEND', `${사유} 해제됨`);
    await 제재풀기(page, 번호, `${사유} 해제`);
    await 제재걸기(page, 계정, 'SUSPEND', `${사유} 적용`);
    await verify('qa_player2 정지 적용 중 제재가 1건 표시된다', await 적용중제재수(page, 계정, 'SUSPEND'), 1, { blocker: true });
  });
  await test.step('qa_player2 상세 패널 진입', async () => {
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    const 적용 = await verify('"적용 중" 줄에 [해제] 버튼이 노출된다', await 화면.이력해제버튼(`${사유} 적용`).isVisible(), true);
    const 해제 = await verify('해제된 줄에 [해제] 버튼이 노출되지 않는다', await 화면.이력해제버튼(`${사유} 해제됨`).isVisible(), false);
    await verify('"적용 중" 줄에만 [해제] 버튼이 노출된다', 적용 && 해제, true);
  });
});
