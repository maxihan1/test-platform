import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SIGNUP-001',
  name: '[가입] 화면 [암호] · [암호 다시 입력]에 7자 입력 후 [등록하기] 선택 시 가입되지 않고 암호 칸 아래 오류가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    암호길이: z.number().int().describe('암호 글자 수 — 1~7자').default(7),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);
  const 이름 = 가입이름();
  const 암호 = 'Tc1!'.padEnd(params.암호길이, 'x');

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[가입] 화면이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('[암호] · [암호 다시 입력]에 7자 입력 후 [등록하기] 선택', async () => {
    const 요청없음 = await 화면.기다렸다등록하고요청없었나({ 사용자명: 이름, 이메일: `${이름}@maxihan.com`, 암호: 암호, 암호확인: 암호, 동의: true });
    const 안됨 = await verify('가입되지 않는다', 요청없음, true);
    const 오류 = await verify('암호 칸 아래 오류가 노출된다', await 화면.칸아래오류있음(화면.암호), true);
    await verify('가입되지 않고 암호 칸 아래 오류가 노출된다', 안됨 && 오류, true);
  });
});
