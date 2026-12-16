import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 제재기다려걸기 } from './helpers/ops-prep.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-008',
  name: '기록 화면 운영자 작업 검색 칸에 "QA 기록 검색" 입력 시 그 제재 줄이 표시된다',
  platforms: ['desktop'],
  precondition: ['내용이 "QA 기록 검색"인 제재 기록 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 사유 = `QA 기록 검색 BRO-FN-LOG-008 ${await 기기표시(page)}`;
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  await test.step('내용이 "QA 기록 검색"인 제재 기록 1건 등록', async () => {
    await 제재기다려걸기(page, await 계정번호(page, 'qa_player2'), 'CHAT_MUTE', 사유);
  });
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('운영자 작업 검색 칸에 "QA 기록 검색" 입력', async () => {
    await 화면.검색('QA 기록 검색');
    await verify('그 제재 줄이 표시된다', (await 화면.표읽기()).some((r) => r['메뉴'] === '제재' && (r['내용'] ?? '').startsWith(사유)), true);
  });
});
