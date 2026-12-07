import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재걸기, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-021',
  name: '유저 · 제재 화면 해제 사유 "QA 해제 확인"으로 정지 해제 후 상세 패널 진입 시 제재 이력 정지 줄 상태가 "해제"로 표시되고 해제 일시 · 운영자 아이디 · "QA 해제 확인"이 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 적용 중'],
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
  const 사유 = `[QA] BRO-FN-SANCTION-021 ${표시}`;
  let 계정 = 0;
  await test.step('qa_player2 계정 정지 등록 후 유저 · 제재 화면 진입', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await 제재걸기(page, 계정, 'SUSPEND', 사유);
    await 화면.열기({ q: 'qa_player2' });
    await verify('[정지 해제] 버튼이 있는 qa_player2 줄이 표시된다', await 화면.줄버튼('qa_player2', '정지 해제').isVisible(), true, { blocker: true });
  });
  await test.step('해제 사유 "QA 해제 확인"으로 정지 해제 후 상세 패널 진입', async () => {
    await 화면.창열기(화면.줄버튼('qa_player2', '정지 해제'), '정지 해제');
    await 화면.해제사유넣기('QA 해제 확인');
    await 화면.창버튼누르기('확인');
    await 화면.열기({ q: 'qa_player2', id: 계정 });
    const 칸 = /^(\S+)\s+(.*?) · (.*?) · (.*)$/.exec(await 화면.이력칸글(사유, '상태'));
    const 상태 = await verify('제재 이력 정지 줄 상태가 "해제"로 표시된다', 칸?.[1] ?? '', '해제');
    const 일시 = await verify('해제 일시가 표시된다', /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(칸?.[2] ?? ''), true);
    const 운영자 = await verify('해제한 운영자 아이디가 표시된다', 칸?.[3] ?? '', params.loginId ?? '');
    const 해제사유 = await verify('해제 사유 "QA 해제 확인"이 표시된다', 칸?.[4] ?? '', 'QA 해제 확인');
    await verify('제재 이력 정지 줄 상태가 "해제"로 표시되고 해제 일시 · 운영자 아이디 · "QA 해제 확인"이 표시된다', 상태 && 일시 && 운영자 && 해제사유, true);
  });
});
