import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-008',
  name: '[새 공지] 창 제목 "[QA] 저장" · 내용 입력 후 [저장] 선택 시 "공지를 저장했습니다" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-008 저장 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('공지 화면 [새 공지] 창 진입', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await verify('[새 공지] 창이 노출된다', await 화면.창.제목이('새 공지').isVisible(), true, { blocker: true });
  });
  await test.step('제목 "[QA] 저장" · 내용 입력 후 [저장] 선택', async () => {
    await 화면.입력({ 제목, 내용: '저장 확인용' });
    await 화면.저장누르기();
    const 떴다 = await 화면.알림.글('공지를 저장했습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"공지를 저장했습니다" 문구가 토스트로 노출된다', 떴다, true);
  });
});
