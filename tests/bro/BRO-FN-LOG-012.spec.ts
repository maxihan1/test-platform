import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 제재기다려걸기 } from './helpers/ops-prep.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기, 제재목록, 제재풀기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-012',
  name: '기록 화면 qa_player2 정지를 해제 사유 "QA 해제 기록"으로 해제 후 진입 시 맨 위 제재 줄이 작업 "RELEASE" · 대상 "#<번호> SUSPEND" · 내용 "QA 해제 기록"으로 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 계정 정지 적용 중'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 기기 = await 기기표시(page);
  const 해제사유 = `QA 해제 기록 BRO-FN-LOG-012 ${기기}`;
  let 계정 = 0;
  let 제재번호 = 0;
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  await test.step('qa_player2 계정 정지', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    제재번호 = await 제재기다려걸기(page, 계정, 'SUSPEND', `[QA] BRO-FN-LOG-012 해제 준비 ${기기}`);
  });
  await test.step('qa_player2 계정 정지 적용 확인', async () => {
    const 그제재 = (await 제재목록(page, 계정)).find((s) => s.id === 제재번호);
    await verify('qa_player2 계정 정지가 적용 중으로 표시된다', 그제재 !== undefined && 그제재.releasedAt === null, true, { blocker: true });
  });
  await test.step('해제 사유 "QA 해제 기록"으로 해제 후 기록 화면 진입', async () => {
    await 제재풀기(page, 제재번호, 해제사유);
    await 화면.조건열기({ q: 해제사유 });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 제재 줄 메뉴가 "제재"로 표시된다', 맨위['메뉴'] ?? '', '제재');
    const 작업 = await verify('맨 위 제재 줄 작업이 "RELEASE"로 표시된다', 맨위['작업'] ?? '', 'RELEASE');
    const 대상 = await verify('맨 위 제재 줄 대상이 "#<번호> SUSPEND"로 표시된다', 맨위['대상'] ?? '', `#${String(계정)} SUSPEND`);
    const 내용 = await verify('맨 위 제재 줄 내용이 "QA 해제 기록"로 표시된다', 맨위['내용'] ?? '', 해제사유);
    await verify('맨 위 제재 줄이 작업 "RELEASE" · 대상 "#<번호> SUSPEND" · 내용 "QA 해제 기록"으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
