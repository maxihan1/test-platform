import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-036',
  name: '게임 공개 주소 꺼진 [QA] 공지 1건 GET /api/serverstatus 요청 시 응답 공지 목록에 그 공지가 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['꺼진 [QA] 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, request, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-036 꺼짐 ${await 기기표시(page)}`;
  const 대조제목 = `[QA] BRO-FN-NOTICE-036 대조 켜짐 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
    await 제목으로공지정리(page, 대조제목);
  });
  let 번호 = 0;
  let 대조번호 = 0;
  await test.step('꺼진 [QA] 공지 1건 등록', async () => {
    번호 = await 공지만들기(page, { title: 제목, body: '꺼진 공지 확인용', enabled: false });
    대조번호 = await 공지만들기(page, { title: 대조제목, body: '반영 확인용 켜진 공지' });
  });
  await test.step('GET /api/serverstatus 요청', async () => {
    let 목록: { id: number }[] = [];
    let 코드 = 0;
    const 끝 = Date.now() + 10_000;
    for (;;) {
      const 응답 = await request.get('https://bossroom-api.maxihan.com/api/serverstatus');
      코드 = 응답.status();
      목록 = 코드 === 200 ? ((await 응답.json()) as { notices: { id: number }[] }).notices : [];
      if ((코드 === 200 && 목록.some((n) => n.id === 대조번호)) || Date.now() > 끝) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    await verify('응답 코드가 200 으로 표시된다', 코드, 200, { blocker: true });
    await verify('같이 만든 켜진 공지가 응답에 반영된다', 목록.some((n) => n.id === 대조번호), true, { blocker: true });
    await verify('응답 공지 목록에 그 공지가 표시되지 않는다', 목록.some((n) => n.id === 번호), false);
  });
});
