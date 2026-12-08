import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 글자채우기, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-050',
  name: '지급 · 회수 화면 우편 본문 칸에 500자 입력 후 저장 시 지급 성공 토스트가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    본문글자수: z.number().int().describe('우편 본문 글자 수 — 0~500').default(500),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-050');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('우편 본문 칸에 500자 입력 후 저장', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }], 제목, 사유: '[QA] 본문 길이 경계', 본문: 글자채우기('[QA] 본문 ', params.본문글자수) });
    await 화면.폼보내기();
    await verify('지급 성공 토스트가 노출된다', /^지급 #\d+ 우편을 \d+명에게 보냈습니다$/.test(await 화면.토스트글()), true);
  });
});
