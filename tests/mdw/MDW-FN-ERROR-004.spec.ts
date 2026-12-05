import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름 } from './helpers/account.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-004',
  name: '가입 요청 시 "네트워크 정책에 의해 가입 시도가 차단되었습니다" 문구가 노출된다',
  precondition: ['운영툴 IP 규칙 가입 차단'],
  held: '보류 — 테스트 실행 IP 를 막으면 같은 서버의 다른 케이스가 막힌다',
  params: z.object({
    암호: z.string().min(8).describe('가입에 쓸 암호 — 8자 이상').default('Tc!explore2026'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 가입화면(page);

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[등록하기] 버튼이 노출된다', await 화면.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('가입 요청', async () => {
    const 이름 = 가입이름();
    await 화면.채우기({ 사용자명: 이름, 이메일: `${이름}@maxihan.com`, 암호: params.암호, 암호확인: params.암호, 동의: true });
    await 화면.제출할수있을때까지();
    await 화면.등록하고결과기다리기();
    await verify('"네트워크 정책에 의해 가입 시도가 차단되었습니다" 문구가 노출된다', await 화면.문구('네트워크 정책에 의해 가입 시도가 차단되었습니다').isVisible(), true);
  });
});
