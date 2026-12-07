import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 개인메모창 } from './pages/note.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-025',
  name: '개인 메모 저장 실패 응답 상태에서 메모 저장 시 서버가 보낸 오류 문장이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 메모 = new 개인메모창(page);
  const 서버오류 = '메모를 저장하지 못했습니다';
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 hana_photo 개인 메모 창 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 메모.프로필에서열기('hana_photo');
      await verify('개인 메모 입력칸이 노출된다', await 메모.메모칸.isVisible(), true, { blocker: true });
    });

    await test.step('개인 메모 저장 실패 응답 상태에서 메모 저장', async () => {
      풀기 = await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'POST' && /\/api\/v1\/accounts\/\d+\/note$/.test(주소.pathname), { 상태: 422, json: { error: 서버오류 } });
      await 메모.메모입력('MDW-FN-ERROR-025 저장 실패 메모');
      await 메모.저장선택();
      const 떴다 = await 메모.문구(서버오류).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('서버가 보낸 오류 문장이 노출된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
