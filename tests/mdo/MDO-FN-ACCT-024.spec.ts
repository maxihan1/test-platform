import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-024',
  name: '계정 상세 [참고사항] 입력칸에 2,000자 입력 시 입력칸에 2,000자가 모두 들어간다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 상세 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
    글자수: z.number().int().min(1).max(5000).describe('넣을 글자 수 — 2,000 이하').default(2000),
  }),
  expected: z.object({
    한도: z.number().describe('참고사항 최대 글자 수').default(2000),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });

  });

  await test.step('[참고사항] 입력칸에 2,000자 입력', async () => {
    await 상세.참고사항쓰기('가'.repeat(params.글자수));
    await verify('입력칸에 2,000자가 모두 들어간다', await 상세.참고사항글자수(), Math.min(params.글자수, expected.한도));
  });
});
