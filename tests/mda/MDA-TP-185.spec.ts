import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 목록에글자포함보이나 } from './helpers/compose.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 홈떠난사이새글받고돌아오기 } from './helpers/timeline.helper.js';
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

  await test.cleanup('두 번째 사용자를 팔로우한 채 두 번째 사용자가 올린 글 삭제(팔로우를 해제하면 삭제한 글이 홈 목록에 빈 줄로 남는다)', async () => {
    await 팔로우하기(회원, 둘째이름);
    await 내글비우기(둘째, 'QA MDA-TP-185');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_021, async () => {
    await test.step('두 번째 사용자 팔로우 후 [둘러보기] 화면에 있는 동안 새 글 21건이 게시된 뒤 하단 [홈] 탭 선택', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 홈떠난사이새글받고돌아오기(
        driver,
        회원,
        async () => {
          for (let 번호 = 1; 번호 <= 21; 번호 += 1) await 글올리기(둘째, `QA 빈틈 ${String(번호)}번 QA MDA-TP-185`);
        },
        'QA 빈틈 21번',
      );
      await verify('홈 위쪽에 [새 게시물] 버튼이 노출된다', await 홈.새게시물버튼보이나(20_000), true, { blocker: true });
    });
    await test.step('새로고침으로 생긴 빈틈 줄 선택', async () => {
      await verify('홈 목록에 새로고침으로 생긴 빈틈 줄이 노출된다', await 홈.빈틈줄굴려찾기(), true, { blocker: true });
      await 홈.빈틈줄누르기();
      await verify('빈틈 구간의 글이 홈 목록에 표시된다', await 목록에글자포함보이나(driver, 'QA 빈틈 1번 QA MDA-TP-185', 15_000), true);
    });
  });
});
