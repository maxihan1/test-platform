import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-015',
  name: '기록 화면 켜진 [QA] 공지 등록 후 진입 시 맨 위 공지 줄이 작업 "CREATE" · 대상 "공지 #<번호>" · 내용 "<제목> · 켜짐"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-LOG-015 등록 기록 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('기록 화면 [총 N건]이 노출된다', await 화면.총건수.isVisible(), true, { blocker: true });
  });
  await test.step('켜진 [QA] 공지 등록 후 기록 화면 진입', async () => {
    const 번호 = await 공지만들기(page, { title: 제목, body: '기록 확인용', enabled: true });
    await 화면.조건열기({ q: 제목 });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 공지 줄 메뉴가 "공지"로 표시된다', 맨위['메뉴'] ?? '', '공지');
    const 작업 = await verify('맨 위 공지 줄 작업이 "CREATE"로 표시된다', 맨위['작업'] ?? '', 'CREATE');
    const 대상 = await verify('맨 위 공지 줄 대상이 "공지 #<번호>"로 표시된다', 맨위['대상'] ?? '', `공지 #${String(번호)}`);
    const 내용 = await verify('맨 위 공지 줄 내용이 "<제목> · 켜짐"로 표시된다', 맨위['내용'] ?? '', `${제목} · 켜짐`);
    await verify('맨 위 공지 줄이 작업 "CREATE" · 대상 "공지 #<번호>" · 내용 "<제목> · 켜짐"으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
