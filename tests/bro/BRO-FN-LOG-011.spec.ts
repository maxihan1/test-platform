import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 제재기다려걸기 } from './helpers/ops-prep.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-011',
  name: '기록 화면 qa_player2 사유 "QA 정지 기록"으로 1일 정지 후 진입 시 맨 위 제재 줄이 작업 "SUSPEND" · 대상 "qa_player2 (#<번호>)" · 내용 "QA 정지 기록 · 끝 <UTC 시각>"으로 표시된다',
  platforms: ['desktop'],
  precondition: ['qa_player2 정지 없음'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 사유 = `QA 정지 기록 BRO-FN-LOG-011 ${await 기기표시(page)}`;
  let 계정 = 0;
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  await test.step('qa_player2 계정 확인', async () => {
    계정 = await 계정번호(page, 'qa_player2');
    await verify('qa_player2 계정 번호가 표시된다', 계정 > 0, true, { blocker: true });
  });
  await test.step('사유 "QA 정지 기록"으로 1일 정지 후 기록 화면 진입', async () => {
    const 끝 = new Date(Date.now() + 86_400_000);
    await 제재기다려걸기(page, 계정, 'SUSPEND', 사유, 끝.toISOString());
    await 화면.조건열기({ q: 사유 });
    const 끝글 = 끝.toISOString().slice(0, 16).replace('T', ' ');
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 제재 줄 메뉴가 "제재"로 표시된다', 맨위['메뉴'] ?? '', '제재');
    const 작업 = await verify('맨 위 제재 줄 작업이 "SUSPEND"로 표시된다', 맨위['작업'] ?? '', 'SUSPEND');
    const 대상 = await verify('맨 위 제재 줄 대상이 "qa_player2 (#<번호>)"로 표시된다', 맨위['대상'] ?? '', `qa_player2 (#${String(계정)})`);
    const 내용 = await verify('맨 위 제재 줄 내용이 "QA 정지 기록 · 끝 <UTC 시각>"로 표시된다', (맨위['내용'] ?? '').slice(0, `${사유} · 끝 ${끝글}`.length), `${사유} · 끝 ${끝글}`);
    await verify('맨 위 제재 줄이 작업 "SUSPEND" · 대상 "qa_player2 (#<번호>)" · 내용 "QA 정지 기록 · 끝 <UTC 시각>"으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
