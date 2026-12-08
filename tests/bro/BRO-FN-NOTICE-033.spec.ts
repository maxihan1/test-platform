import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';

interface 공개공지 { id: number; title: string; body: string; startsAt?: string | null; endsAt?: string | null }

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-033',
  name: '게임 공개 주소 GET /api/serverstatus 요청 시 응답 공지 목록에 그 공지가 id · title · body · startsAt · endsAt 와 함께 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['켜짐 · 기간 안 [QA] 공지 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, request, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-NOTICE-033 공개 ${await 기기표시(page)}`;
  const 내용 = '공개 주소 확인용';
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  let 번호 = 0;
  await test.step('켜짐 · 기간 안 [QA] 공지 1건 등록', async () => {
    번호 = await 공지만들기(page, { title: 제목, body: 내용, enabled: true });
  });
  await test.step('GET /api/serverstatus 요청', async () => {
    let 그공지: 공개공지 | undefined;
    const 마감 = Date.now() + 10_000;
    do {
      const 응답 = await request.get('https://bossroom-api.maxihan.com/api/serverstatus');
      그공지 = ((await 응답.json()) as { notices: 공개공지[] }).notices.find((n) => n.id === 번호);
      if (그공지 === undefined) await new Promise((r) => setTimeout(r, 500));
    } while (그공지 === undefined && Date.now() < 마감);
    const 있음 = await verify('응답 공지 목록에 그 공지가 표시된다', 그공지 !== undefined, true, { blocker: true });
    const 아이디 = await verify('그 공지 id 가 표시된다', 그공지?.id, 번호);
    const 제목칸 = await verify('그 공지 title 이 표시된다', 그공지?.title, 제목);
    const 내용칸 = await verify('그 공지 body 가 표시된다', 그공지?.body, 내용);
    const 시작칸 = await verify('그 공지 startsAt 이 표시된다', typeof 그공지?.startsAt, 'string');
    const 끝칸 = await verify('그 공지 endsAt 칸이 표시된다', 그공지 !== undefined && 'endsAt' in 그공지, true);
    await verify('응답 공지 목록에 그 공지가 id · title · body · startsAt · endsAt 와 함께 표시된다', 있음 && 아이디 && 제목칸 && 내용칸 && 시작칸 && 끝칸, true);
  });
});
