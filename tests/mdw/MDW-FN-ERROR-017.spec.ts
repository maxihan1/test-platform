import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 오류화면 } from './pages/error.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-017',
  name: '서버 503 오류 화면 진입 시 "이 페이지는 임시적인 서버 문제로 인해 제공 될 수 없습니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 서버 오류 화면을 띄울 경로가 자료에 없다',
  params: z.object({
    오류화면경로: z.string().describe('서버 503 오류를 내는 화면 경로'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 오류화면(page);

  await test.step('서버 503 오류 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기(params.오류화면경로);
    await verify('"이 페이지는 임시적인 서버 문제로 인해 제공 될 수 없습니다." 문구가 노출된다', await 화면.문구('이 페이지는 임시적인 서버 문제로 인해 제공 될 수 없습니다.').isVisible(), true);
  });
});
