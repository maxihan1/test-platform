import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 운영자기록, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-017',
  name: '유저 · 제재 화면 [정지 해제] 창 [확인]을 빠르게 두 번 선택 시 운영자 작업 기록에 RELEASE 줄이 1건 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 적용 중'],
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
  const 해제사유 = `[QA] BRO-FN-SANCTION-017 ${표시}`;
  await test.step('qa_player2 계정 정지 등록 후 유저 · 제재 화면 진입', async () => {
    await 제재걸기(page, await 계정번호(page, 'qa_player2'), 'SUSPEND', `${해제사유} 정지`);
    await 화면.열기({ q: 'qa_player2' });
    await verify('[정지 해제] 버튼이 있는 qa_player2 줄이 표시된다', await 화면.줄버튼('qa_player2', '정지 해제').isVisible(), true, { blocker: true });
  });
  await test.step('[정지 해제] 창 [확인]을 빠르게 두 번 선택', async () => {
    await 화면.창열기(화면.줄버튼('qa_player2', '정지 해제'), '정지 해제');
    await 화면.해제사유넣기(해제사유);
    await 화면.창버튼두번누르기('확인');
    const 기록 = await 운영자기록(page, { area: 'SANCTION', q: 해제사유, size: 50 });
    await verify('운영자 작업 기록에 RELEASE 줄이 1건 표시된다', 기록.items.filter((줄) => 줄.action === 'RELEASE' && 줄.detail === 해제사유).length, 1);
  });
});
