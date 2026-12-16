import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자포함, 사용자명 } from './helpers/app.helper.js';
import { 빈틈줄보이나 } from './helpers/onboarding.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 목록에글자보일때까지 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_HOME_021 = defineCase({
  tcId: 'MDA-FN-HOME-021',
  name: '[홈] 화면 새로고침으로 생긴 빈틈 줄 선택 시 빈틈 구간의 글이 홈 목록에 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 새로고침으로 생긴 빈틈 줄 1개'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-185',
  name: '홈 새로고침으로 생긴 빈틈 줄을 눌러 사이의 글을 불러온다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_021],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 홈 = new 홈화면(driver);

  await test.cleanup('두 번째 사용자가 올린 글 삭제 · 두 번째 사용자 팔로우 해제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-185');
    await 팔로우하기(회원, 둘째이름, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_021, async () => {
    await test.step('두 번째 사용자 팔로우 후 새 글 20건 게시하고 홈 새로고침', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 홈.당겨서새로고침();
      for (let 번호 = 1; 번호 <= 20; 번호 += 1) await 글올리기(둘째, `QA 빈틈 스물 ${String(번호)} QA MDA-TP-185`);
      await 홈.당겨서새로고침();
      await 뜰때까지(driver, 목록안글자포함('QA 빈틈 스물 20 '), 20_000);
    });
    await test.step('새로고침으로 생긴 빈틈 줄 선택', async () => {
      await verify('홈 목록에 새로고침으로 생긴 빈틈 줄이 노출된다', (await 홈.빈틈줄찾기('아래', 10)) || (await 빈틈줄보이나(driver, 10_000)), true, { blocker: true });
      await 홈.빈틈줄누르기();
      await verify('빈틈 구간의 글이 홈 목록에 표시된다', await 목록에글자보일때까지(driver, 'QA 빈틈 스물 1 QA MDA-TP-185', () => 홈.아래로굴리기()), true);
    });
  });
});
