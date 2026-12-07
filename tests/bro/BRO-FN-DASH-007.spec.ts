import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-DASH-007',
  name: '대시보드 켜짐 · 기간 안 [QA] 공지 1건 등록 후 진입 시 [게임에 보이는 공지] 카드 숫자가 1 늘어 표시된다',
  platforms: ['desktop'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    늘어난수: z.number().describe('공지 등록 뒤 늘어난 카드 숫자').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-DASH-007 대시보드 공지 숫자 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  let 전 = 0;
  await test.step('대시보드 진입', async () => {
    await 화면.열기();
    await verify('[게임에 보이는 공지] 카드가 노출된다', await 화면.카드('게임에 보이는 공지').isVisible(), true, { blocker: true });
    전 = await 화면.숫자읽기('게임에 보이는 공지');
  });
  await test.step('켜짐 · 기간 안 [QA] 공지 1건 등록 후 대시보드 진입', async () => {
    await 공지만들기(page, { title: 제목, body: '대시보드 숫자 확인용 공지', enabled: true });
    await 화면.열기();
    await verify('[게임에 보이는 공지] 카드 숫자가 1 늘어 표시된다', (await 화면.숫자읽기('게임에 보이는 공지')) - 전, expected.늘어난수);
  });
});
