import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 표시로공지정리 } from './helpers/ops-prep.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-021',
  name: '[새 공지] 창 제목 입력 · 내용에 공백 3자 입력 후 [저장] 선택 시 "공지 내용을 1~1,000자로 입력하세요" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 표시 = `[QA] BRO-FN-NOTICE-021 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 표시로공지정리(page, 표시);
  });
  await test.step('공지 화면 [새 공지] 창 진입', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await verify('[새 공지] 창이 노출된다', await 화면.창.제목이('새 공지').isVisible(), true, { blocker: true });
  });
  await test.step('제목 입력 · 내용에 공백 3자 입력 후 [저장] 선택', async () => {
    await 화면.입력({ 내용: '   ', 제목: 표시 });
    await 화면.저장누르기();
    const 떴다 = await 화면.알림.글('공지 내용을 1~1,000자로 입력하세요').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"공지 내용을 1~1,000자로 입력하세요" 문구가 토스트로 노출된다', 떴다, true);
  });
});
