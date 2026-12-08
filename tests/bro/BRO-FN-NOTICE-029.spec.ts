import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-029',
  name: '공지 지우기 확인 창 [지우기] 선택 시 "공지를 지웠습니다" 문구가 토스트로 노출되고 그 공지가 표에 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 공지 지우기 확인 창 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-029 지우기 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('[QA] 공지 1건 등록', async () => {
    await 공지만들기(page, { title: 제목, body: '지우기 확인용' });
  });
  await test.step('공지 화면 그 공지 [지우기] 버튼 선택', async () => {
    await 화면.열기();
    await 화면.지우기열기(제목);
    await verify('[QA] 공지 지우기 확인 창이 노출된다', await 화면.창.버튼('지우기').isVisible(), true, { blocker: true });
  });
  await test.step('확인 창 [지우기] 선택', async () => {
    await 화면.창.버튼('지우기').click();
    const 떴다 = await verify('"공지를 지웠습니다" 문구가 토스트로 노출된다', await 화면.알림.글('공지를 지웠습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
    const 사라짐 = await verify('그 공지가 표에 표시되지 않는다', await 화면.줄(제목).waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false), true);
    await verify('"공지를 지웠습니다" 문구가 토스트로 노출되고 그 공지가 표에 표시되지 않는다', 떴다 && 사라짐, true);
  });
});
