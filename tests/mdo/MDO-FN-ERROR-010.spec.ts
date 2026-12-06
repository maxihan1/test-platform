import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 서버규칙화면 } from './pages/rules-nav-perm.page.js';
import { 서버규칙추가화면 } from './pages/rules-new-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ERROR-010',
  name: '보안 토큰을 바꾼 폼으로 [규칙 추가] 선택 시 422 "보안 검증에 실패했습니다. 쿠키를 차단했나요?" 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 추가 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('보안 검증 실패 응답 코드').default(422),
    문구: z.string().describe('보안 검증 실패 문구').default('보안 검증에 실패했습니다. 쿠키를 차단했나요?'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버규칙추가화면(page);
  const 목록 = new 서버규칙화면(page);
  const 글 = 고유이름('rule');

  try {
    await test.step('서버 규칙 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('서버 규칙 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '규칙 추가', { blocker: true });
    });

    await test.step('보안 토큰을 바꾼 폼으로 [규칙 추가] 선택', async () => {
      const 상태 = await 화면.토큰바꿔추가(글);
      const 코드 = await verify('보안 검증 실패 응답 코드가 422 로 표시된다', 상태, expected.응답코드);
      const 문구 = await verify('"보안 검증에 실패했습니다. 쿠키를 차단했나요?" 문구가 노출된다', await 화면.오류.문구(expected.문구).isVisible(), true);
      await verify('422 "보안 검증에 실패했습니다. 쿠키를 차단했나요?" 화면이 노출된다', 코드 && 문구, true);
    });
  } finally {
    await 목록.열기();
    if ((await 목록.규칙(글).count()) > 0) await 목록.규칙지우기(글);
  }
});
