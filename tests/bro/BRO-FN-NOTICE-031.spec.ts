import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 공지지우기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-031',
  name: '공지 고치기 창 API 로 그 공지 삭제 후 [저장] 선택 시 "공지를 찾을 수 없습니다" 문구가 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 공지 고치기 창 열림'],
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
  const 제목 = `[QA] BRO-FN-NOTICE-031 없는 공지 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  let 번호 = 0;
  await test.step('[QA] 공지 1건 등록', async () => {
    번호 = await 공지만들기(page, { title: 제목, body: '없는 공지 확인용' });
  });
  await test.step('공지 화면 그 공지 [고치기] 버튼 선택', async () => {
    await 화면.열기();
    await 화면.고치기열기(제목);
    await verify('[QA] 공지 고치기 창이 노출된다', await 화면.창.제목이(`공지 #${String(번호)} 고치기`).isVisible(), true, { blocker: true });
  });
  await test.step('API 로 그 공지 삭제 후 창의 [저장] 선택', async () => {
    await 공지지우기(page, 번호);
    await 화면.저장누르기();
    const 떴다 = await 화면.알림.글('공지를 찾을 수 없습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"공지를 찾을 수 없습니다" 문구가 토스트로 노출된다', 떴다, true);
  });
});
