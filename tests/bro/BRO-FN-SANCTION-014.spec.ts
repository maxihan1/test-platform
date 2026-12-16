import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 계정번호, 제재모두풀기 } from './helpers/ops-api.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-014',
  name: '유저 · 제재 화면 제재 등록 응답을 404 "유저를 찾을 수 없습니다"로 모킹 후 [정지] 선택 시 "유저를 찾을 수 없습니다" 문구가 토스트로 노출된다',
  platforms: ['desktop'],
  precondition: ['[qa_player2 정지] 창 열림', '제재 등록 응답 404 모킹'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('qa_player2 제재 해제', async () => {
    await 제재모두풀기(page, await 계정번호(page, 'qa_player2'));
  });
  await test.step('qa_player2 줄 [정지] 버튼 선택', async () => {
    await 화면.열기({ q: 'qa_player2' });
    await 화면.창열기(화면.줄버튼('qa_player2', '정지'), 'qa_player2 정지');
    await verify('[qa_player2 정지] 창이 노출된다', await 화면.제재창('qa_player2 정지').isVisible(), true, { blocker: true });
  });
  await test.step('제재 등록 응답을 404 "유저를 찾을 수 없습니다"로 모킹 후 [정지] 선택', async () => {
    const 주소 = '**/api/ops/users/*/sanctions';
    await page.context().route(주소, (요청) => 요청.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ code: 'NOT_FOUND', message: '유저를 찾을 수 없습니다' }) }));
    try {
      await 화면.사유넣기('[QA] BRO-FN-SANCTION-014 모킹');
      await 화면.창버튼누르기('정지');
      await verify('"유저를 찾을 수 없습니다" 문구가 토스트로 노출된다', await 화면.보일때까지(화면.알림.글('유저를 찾을 수 없습니다')), true);
    } finally {
      await page.context().unroute(주소);
    }
  });
});
