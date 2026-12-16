import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-034',
  name: '게임 공개 주소 GET /api/serverstatus 요청 시 응답 공지 목록에서 시작이 늦은 공지가 먼저 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['켜짐 · 시작이 다른 [QA] 공지 2건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, request, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 기기 = await 기기표시(page);
  const 이른 = `[QA] BRO-FN-NOTICE-034 이른 시작 ${기기}`;
  const 늦은 = `[QA] BRO-FN-NOTICE-034 늦은 시작 ${기기}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 이른);
    await 제목으로공지정리(page, 늦은);
  });
  await test.step('켜짐 · 시작이 다른 [QA] 공지 2건 등록', async () => {
    await 공지만들기(page, { title: 늦은, body: '순서 확인용', enabled: true, startsAt: new Date(Date.now() - 3_600_000).toISOString() });
    await 공지만들기(page, { title: 이른, body: '순서 확인용', enabled: true, startsAt: new Date(Date.now() - 7_200_000).toISOString() });
  });
  await test.step('GET /api/serverstatus 요청', async () => {
    let 내것: string[] = [];
    const 마감 = Date.now() + 10_000;
    do {
      const 응답 = await request.get('https://bossroom-api.maxihan.com/api/serverstatus');
      내것 = ((await 응답.json()) as { notices: { title: string }[] }).notices.map((n) => n.title).filter((t) => t === 이른 || t === 늦은);
      if (내것.length < 2) await new Promise((r) => setTimeout(r, 500));
    } while (내것.length < 2 && Date.now() < 마감);
    await verify('응답 공지 목록에 [QA] 공지 2건이 표시된다', 내것.length, 2, { blocker: true });
    await verify('응답 공지 목록에서 시작이 늦은 공지가 먼저 표시된다', 내것.join(', '), `${늦은}, ${이른}`);
  });
});
