import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 공지지우기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-016',
  name: '기록 화면 [QA] 제목 공지 지우기 후 진입 시 맨 위 공지 줄이 작업 "DELETE" · 대상 "공지 #<번호>" · 내용 "<제목>"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['[QA] 제목 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-LOG-016 지우기 기록 ${await 기기표시(page)}`;
  let 번호 = 0;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('[QA] 제목 공지 1건 등록', async () => {
    번호 = await 공지만들기(page, { title: 제목, body: '지우기 기록 확인용' });
  });
  await test.step('기록 화면 진입', async () => {
    await 화면.조건열기({ q: 제목 });
    await verify('[QA] 공지 등록 줄이 표시된다', (await 화면.열글('대상')).includes(`공지 #${String(번호)}`), true, { blocker: true });
  });
  await test.step('그 공지 지우기 후 기록 화면 진입', async () => {
    await 공지지우기(page, 번호);
    await 화면.조건열기({ q: 제목 });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 공지 줄 메뉴가 "공지"로 표시된다', 맨위['메뉴'] ?? '', '공지');
    const 작업 = await verify('맨 위 공지 줄 작업이 "DELETE"로 표시된다', 맨위['작업'] ?? '', 'DELETE');
    const 대상 = await verify('맨 위 공지 줄 대상이 "공지 #<번호>"로 표시된다', 맨위['대상'] ?? '', `공지 #${String(번호)}`);
    const 내용 = await verify('맨 위 공지 줄 내용이 "<제목>"로 표시된다', 맨위['내용'] ?? '', 제목);
    await verify('맨 위 공지 줄이 작업 "DELETE" · 대상 "공지 #<번호>" · 내용 "<제목>"으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
