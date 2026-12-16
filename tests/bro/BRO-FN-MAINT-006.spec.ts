import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 요청모으기 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-006',
  name: '점검 화면 허용 계정에 "a" 입력 후 [저장] 선택 시 "허용 계정에는 숫자 번호만 쉼표로 적으세요" 문구가 토스트로 노출되고 확인 창이 노출되지 않는다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    허용계정글: z.string().describe('허용 계정 칸에 넣을 글 — 숫자 · 쉼표 말고 다른 글자가 든 글').default('a'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('점검 화면 진입', async () => {
    await 화면.열기();
    await verify('저장 전 현재 상태 칩이 "운영 중"으로 표시된다', await 화면.상태칩글(), '운영 중', { blocker: true });
  });
  await test.step('허용 계정에 "a" 입력 후 [저장] 선택', async () => {
    await 화면.허용계정입력(params.허용계정글);
    const 저장요청 = 요청모으기(page, 'PUT', /^\/api\/ops\/maintenance$/);
    await 화면.저장누르기();
    const 토스트 = await verify('"허용 계정에는 숫자 번호만 쉼표로 적으세요" 문구가 토스트로 노출된다', await 화면.토스트뜨나('허용 계정에는 숫자 번호만 쉼표로 적으세요'), true);
    const 창없음 = await verify('확인 창이 노출되지 않는다', await 화면.창이떠있나(), false);
    await verify('서버에 점검 저장 요청을 보내지 않는다', 저장요청.수(), 0);
    await verify('"허용 계정에는 숫자 번호만 쉼표로 적으세요" 문구가 토스트로 노출되고 확인 창이 노출되지 않는다', 토스트 && 창없음, true);
  });
});
