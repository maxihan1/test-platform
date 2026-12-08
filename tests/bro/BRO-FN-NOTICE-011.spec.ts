import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시, 요청모으기 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-011',
  name: '[새 공지] 창 [저장]을 0.3초 안에 두 번 선택 시 공지 표에 "[QA] 두 번" 공지가 1건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[새 공지] 창 열림 · 제목 "[QA] 두 번"'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    줄수: z.number().describe('공지 표의 같은 제목 공지 줄 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-011 두 번 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('공지 화면 [새 공지] 창 진입 후 제목 입력', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await 화면.입력({ 제목, 내용: '두 번 누르기 확인용' });
    await verify('[새 공지] 창 제목 칸에 [QA] 제목이 표시된다', await 화면.제목칸.inputValue(), 제목, { blocker: true });
  });
  await test.step('[저장]을 0.3초 안에 두 번 선택', async () => {
    const 저장요청 = 요청모으기(page, 'POST', /^\/api\/ops\/notices$/);
    await 화면.저장두번누르기();
    await 화면.알림.글('공지를 저장했습니다').first().waitFor({ timeout: 10_000 });
    await 저장요청.끝날때까지();
    await 화면.열기();
    await verify('공지 표에 "[QA] 두 번" 공지가 1건 표시된다', await 화면.줄(제목).count(), expected.줄수);
  });
});
