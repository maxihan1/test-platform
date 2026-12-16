import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-003',
  name: '공지 화면 꺼진 [QA] 공지 [켜기] 스위치 켜기 시 "공지를 켰습니다" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['꺼진 [QA] 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-003 스위치 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('꺼진 [QA] 공지 1건 등록', async () => {
    await 공지만들기(page, { title: 제목, body: '켜기 스위치 확인용', enabled: false });
  });
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    await verify('[QA] 공지 [켜기] 스위치가 꺼진 상태로 표시된다', await 화면.켜기스위치(제목).isChecked(), false, { blocker: true });
  });
  await test.step('그 공지 [켜기] 스위치 켜기', async () => {
    await 화면.켜기스위치(제목).click();
    const 떴다 = await 화면.알림.글('공지를 켰습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"공지를 켰습니다" 문구가 토스트로 노출된다', 떴다, true);
  });
});
