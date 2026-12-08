import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-023',
  name: '[새 공지] 창 보이기 시작 비움 · 제목 · 내용 입력 후 [저장] 선택 시 그 공지 [기간] 시작이 저장한 시각(분까지)으로 표시된다',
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
  const 제목 = `[QA] BRO-FN-NOTICE-023 시작 비움 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('공지 화면 [새 공지] 창 진입', async () => {
    await 화면.열기();
    await 화면.새공지열기();
    await verify('[새 공지] 창 보이기 시작 칸이 비어 표시된다', await 화면.시작칸.inputValue(), '', { blocker: true });
  });
  await test.step('보이기 시작 비움 · 제목 · 내용 입력 후 [저장] 선택', async () => {
    await 화면.입력({ 제목, 내용: '시작 비움 확인용' });
    const 전 = await 화면.브라우저시각();
    await 화면.저장누르기();
    await 화면.알림.글('공지를 저장했습니다').waitFor({ timeout: 10_000 });
    const 후 = await 화면.브라우저시각();
    await 화면.줄나올때까지(제목);
    const 시작 = (await 화면.칸글(제목, '기간')).split(' ~')[0] ?? '';
    await verify('그 공지 [기간] 시작이 저장한 시각(분까지)으로 표시된다', 시작, 시작 === 후 ? 후 : 전);
  });
});
