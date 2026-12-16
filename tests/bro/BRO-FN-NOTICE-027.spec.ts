import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시, 며칠뒤브라우저시각 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-027',
  name: '[새 공지] 창 켜기 체크 · 시작 그저께 · 끝 어제로 저장 시 그 공지 [상태]가 "끝남"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    상태: z.string().describe('공지 상태').default('끝남'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-027 상태 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('공지 화면 [새 공지] 창 진입', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await verify('[새 공지] 창이 노출된다', await 화면.창.제목이('새 공지').isVisible(), true, { blocker: true });
  });
  await test.step('켜기 체크 · 시작 그저께 · 끝 어제로 저장', async () => {
    await 화면.입력({ 제목, 내용: '상태 확인용', ...{ 켜기: true, 시작: await 며칠뒤브라우저시각(page, -2), 끝: await 며칠뒤브라우저시각(page, -1) } });
    await 화면.저장누르기();
    await 화면.알림.글('공지를 저장했습니다').waitFor({ timeout: 10_000 });
    await 화면.줄나올때까지(제목);
    await verify('그 공지 [상태]가 "끝남"으로 표시된다', await 화면.칸글(제목, '상태'), expected.상태);
  });
});
