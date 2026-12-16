import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-002',
  name: '유저 · 제재 화면 [qa_player2 정지] 창 [정지]를 빠르게 두 번 선택 시 상세 패널 제재 이력에 적용 중 정지 줄이 1건 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 없음'],
  techniques: ['오류 추정'],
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
  const 사유 = `[QA] BRO-FN-SANCTION-002 ${표시}`;
  let 계정 = 0;
  await test.step('유저 · 제재 화면 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 화면.열기({ q: 'qa_player2' });
    await verify('qa_player2 줄에 [정지] 버튼이 노출된다', await 화면.줄버튼('qa_player2', '정지').isVisible(), true, { blocker: true });
  });
  await test.step('[qa_player2 정지] 창 [정지]를 빠르게 두 번 선택', async () => {
    await 화면.창열기(화면.줄버튼('qa_player2', '정지'), 'qa_player2 정지');
    await 화면.사유넣기(사유);
    await 화면.창버튼두번누르기('정지');
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    await verify('상세 패널 제재 이력에 적용 중 정지 줄이 1건 표시된다', await 화면.적용중이력줄(사유).count(), 1);
  });
});
