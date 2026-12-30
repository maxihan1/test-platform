import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈떠난사이새글받고돌아오기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_HOME_013 = defineCase({
  tcId: 'MDA-FN-HOME-013',
  name: '[홈] 화면 홈 위쪽 [새 게시물] 버튼 선택 시 "QA 홈 새 글" 이 홈 목록 맨 위에 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; [새 게시물] 버튼 노출 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-184',
  name: '홈 위쪽 [새 게시물] 버튼을 눌러 남의 새 글을 맨 위로 불러온다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_013],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 홈 = new 홈화면(driver);
  const 맨위글 = async (): Promise<string> => (await 홈.보이는본문들())[0] ?? '';

  await test.cleanup('두 번째 사용자를 팔로우한 채 두 번째 사용자가 올린 글 삭제(팔로우를 해제하면 삭제한 글이 홈 목록에 빈 줄로 남는다)', async () => {
    await 팔로우하기(회원, 둘째이름);
    await 내글비우기(둘째, 'QA MDA-TP-184');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_013, async () => {
    await test.step('홈 목록을 몇 칸 내리고 [둘러보기] 화면에 있는 동안 두 번째 사용자 새 글이 게시된 뒤 하단 [홈] 탭으로 돌아오기', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 홈떠난사이새글받고돌아오기(
        driver,
        회원,
        async () => {
          await 글올리기(둘째, 'QA 홈 새 글 QA MDA-TP-184');
        },
        'QA 홈 새 글 QA MDA-TP-184',
      );
    });
    await test.step('홈 위쪽 [새 게시물] 버튼 선택', async () => {
      await verify('홈 위쪽 [새 게시물] 버튼이 노출된다', await 홈.새게시물버튼보이나(20_000), true, { blocker: true });
      await 홈.새게시물버튼누르기();
      await verify('"QA 홈 새 글" 이 홈 목록 맨 위에 표시된다', await 될때까지(driver, async () => (await 맨위글()).includes('QA 홈 새 글'), 15_000), true);
    });
  });
});
