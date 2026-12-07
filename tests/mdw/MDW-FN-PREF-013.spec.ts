import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 영어글찾기 } from './helpers/post-find.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-013',
  name: '[홈] 진입 시 [홈]에 minjun_dev 영어 글이 표시된다',
  precondition: ['언어 필터링에 한국어만 체크하고 minjun_dev 를 팔로우한 신규 가입 계정'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('언어 필터링에 한국어만 체크', async () => {
    await 설정.열기('기타');
    await 설정.언어만남기기(['한국어']);
    await 설정.저장하기();
    await verify('언어 필터링에 한국어가 체크된다', await 설정.켜짐(설정.확인칸('한국어')), true, { blocker: true });
  });

  await test.step('minjun_dev 팔로우', async () => {
    await 웹.프로필열기('minjun_dev');
    await 웹.팔로우누르기();
    await verify('minjun_dev 팔로우가 된다', await 웹.버튼(/^(언팔로우|팔로잉|팔로우 취소)/).waitFor({ timeout: 10_000 }).then(() => true, () => false), true, { blocker: true });
  });

  await test.step('[홈] 진입', async () => {
    const 영어글 = await 영어글찾기(page, 'minjun_dev');
    await verify('[홈]에 minjun_dev 영어 글이 표시된다', await 웹.홈에서글기다리기(영어글.내용.slice(0, 40), 5), true);
  });
});
