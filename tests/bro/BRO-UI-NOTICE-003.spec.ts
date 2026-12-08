import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-NOTICE-003',
  name: '공지 표 열 [번호] · [제목] · [기간] · [상태] · [켜기] · [고친 시각]과 줄마다 [고치기] · [지우기] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '[QA] 제목 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    열이름: z.string().describe('공지 표 열 이름').default('번호, 제목, 기간, 상태, 켜기, 고친 시각'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-UI-NOTICE-003 표 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('[QA] 제목 공지 1건 등록', async () => {
    await 공지만들기(page, { title: 제목, body: '공지 표 열 확인용' });
  });
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    await verify('[QA] 제목 공지가 공지 표에 1건 표시된다', await 화면.줄(제목).count(), 1, { blocker: true });
    const 열 = await verify('공지 표 열이 [번호] · [제목] · [기간] · [상태] · [켜기] · [고친 시각]으로 표시된다', await 화면.열이름글(), expected.열이름);
    await verify('[QA] 공지 줄에 [고치기] · [지우기] 버튼이 노출된다', (await 화면.고치기버튼(제목).isVisible()) && (await 화면.지우기버튼(제목).isVisible()), true);
    const 고치기 = await verify('[고치기] 버튼이 없는 공지 줄이 0줄이다', await 화면.버튼빠진줄수('고치기'), 0);
    const 지우기 = await verify('[지우기] 버튼이 없는 공지 줄이 0줄이다', await 화면.버튼빠진줄수('지우기'), 0);
    await verify('공지 표 열 [번호] · [제목] · [기간] · [상태] · [켜기] · [고친 시각]과 줄마다 [고치기] · [지우기] 버튼이 노출된다', 열 && 고치기 && 지우기, true);
  });
});
