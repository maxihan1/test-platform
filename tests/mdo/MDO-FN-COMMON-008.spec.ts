import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 도메인차단만들기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 서버상세화면계정 } from './pages/instance-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-008',
  name: '[중재 참고사항]에 2,000자 입력 시 입력칸에 2,000자가 모두 들어간다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 도메인 차단의 서버 상세'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).max(5000).describe('넣을 글자 수 — 2,000 이하').default(2000),
  }),
  expected: z.object({
    한도: z.number().describe('중재 참고사항 최대 글자 수').default(2000),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버상세화면계정(page);
  const 도메인 = `${고유이름('mdoblock')}.example`;
  let 차단번호: string | undefined;

  try {
    await test.step('도메인 차단 생성 후 서버 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 도메인차단만들기(page, 도메인);
      await 화면.열기(도메인);
      await verify('[중재 참고사항] 입력칸이 노출된다', await 화면.참고사항칸.isVisible(), true, { blocker: true });
    });

    await test.step('[중재 참고사항]에 2,000자 입력', async () => {
      await 화면.참고사항쓰기('가'.repeat(params.글자수));
      await verify('입력칸에 2,000자가 모두 들어간다', await 화면.참고사항글자수(), Math.min(params.글자수, expected.한도));
    });
  } finally {
    if (차단번호 !== undefined) await 도메인차단지우기(page, 차단번호);
  }
});
