import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-011',
  name: '정보 표에 [역할] · [이메일] · [이메일 상태] · [보안] · [인터페이스 언어] · [가입 날짜] · [최근 활동] 줄이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
    const 결과1 = await verify('정보 표에 [역할] 줄이 노출된다', await 상세.정보줄('역할').isVisible(), true);
    const 결과2 = await verify('정보 표에 [이메일] 줄이 노출된다', await 상세.정보줄('이메일').isVisible(), true);
    const 결과3 = await verify('정보 표에 [이메일 상태] 줄이 노출된다', await 상세.정보줄('이메일 상태').isVisible(), true);
    const 결과4 = await verify('정보 표에 [보안] 줄이 노출된다', await 상세.정보줄('보안').isVisible(), true);
    const 결과5 = await verify('정보 표에 [인터페이스 언어] 줄이 노출된다', await 상세.정보줄('인터페이스 언어').isVisible(), true);
    const 결과6 = await verify('정보 표에 [가입 날짜] 줄이 노출된다', await 상세.정보줄('가입 날짜').isVisible(), true);
    const 결과7 = await verify('정보 표에 [최근 활동] 줄이 노출된다', await 상세.정보줄('최근 활동').isVisible(), true);
    await verify('정보 표에 [역할] · [이메일] · [이메일 상태] · [보안] · [인터페이스 언어] · [가입 날짜] · [최근 활동] 줄이 노출된다', 결과1 && 결과2 && 결과3 && 결과4 && 결과5 && 결과6 && 결과7, true);
  });
});
