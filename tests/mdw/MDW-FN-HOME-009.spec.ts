import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 개인정보와도달화면 } from './pages/privacy-reach.page.js';
import { 시작하기화면 } from './pages/start.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-009',
  name: '시작하기 [프로필 설정]에서 [완료] 선택 시 [개인정보와 도달]의 "나를 발견하기 기능에서 추천"과 "공개 게시물을 검색 결과에 포함시키기"가 켜짐으로 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 시작 = new 시작하기화면(page);
  const 개인정보 = new 개인정보와도달화면(page);

  await test.step('신규 가입 계정으로 로그인 후 시작하기 [프로필 설정] 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 시작.프로필설정열기();
    await verify('[완료] 버튼이 노출된다', await 시작.완료.isVisible(), true, { blocker: true });
  });

  await test.step('시작하기 [프로필 설정]에서 [완료] 선택', async () => {
    await 시작.완료.click();
    await 홈.제목.waitFor();
    await 개인정보.열기();
    const 추천 = await verify('"나를 발견하기 기능에서 추천"이 켜짐으로 표시된다', await 개인정보.항목('나를 발견하기 기능에서 추천').isChecked(), true);
    const 검색 = await verify('"공개 게시물을 검색 결과에 포함시키기"가 켜짐으로 표시된다', await 개인정보.항목('공개 게시물을 검색 결과에 포함시키기').isChecked(), true);
    await verify('[개인정보와 도달]의 "나를 발견하기 기능에서 추천"과 "공개 게시물을 검색 결과에 포함시키기"가 켜짐으로 표시된다', 추천 && 검색, true);
  });
});
