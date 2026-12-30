import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 빈틈줄보이나 } from './helpers/onboarding.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 목록에글자보일때까지, 홈떠난사이새글받고돌아오기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기, 홈목록에들었나 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 둘러보기화면 } from './pages/explore.page.js';
import { 홈화면 } from './pages/home.page.js';

const FN_HOME_019 = defineCase({
  tcId: 'MDA-FN-HOME-019',
  name: '[홈] 화면 [홈] 화면에 머문 채 두 번째 사용자가 새 글 게시 후 10초 대기 시 홈 목록 맨 위 글이 바뀌지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 일반 회원이 두 번째 사용자 팔로우'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_HOME_012 = defineCase({
  tcId: 'MDA-FN-HOME-012',
  name: '[홈] 화면 [둘러보기] 화면에서 하단 [홈] 탭 선택 시 홈 위쪽에 [새 게시물] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [둘러보기] 화면; 두 번째 사용자가 새 글 "QA 홈 새 글" 1건 게시'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_020 = defineCase({
  tcId: 'MDA-FN-HOME-020',
  name: '[홈] 화면 [홈] 화면 아래로 당겨서 새로고침 시 "QA 새로고침 글" 이 홈 목록 맨 위에 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 두 번째 사용자가 새 글 "QA 새로고침 글" 1건 게시'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_022 = defineCase({
  tcId: 'MDA-FN-HOME-022',
  name: '[홈] 화면 두 번째 사용자 새 글 19건 게시 후 홈 새로고침 시 홈 목록에 빈틈 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 일반 회원이 두 번째 사용자 팔로우'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_023 = defineCase({
  tcId: 'MDA-FN-HOME-023',
  name: '[홈] 화면 두 번째 사용자 새 글 20건 게시 후 [둘러보기] 탭에 갔다가 [홈] 탭 선택 시 홈 목록에 빈틈 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 일반 회원이 두 번째 사용자 팔로우'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_024 = defineCase({
  tcId: 'MDA-FN-HOME-024',
  name: '[홈] 화면 새로고침 후 "스포일러" 글 위치까지 스크롤 시 "스포일러" 가 든 글에 "스포일러" 필터가 적용되어 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 시드 필터 "스포일러"; 두 번째 사용자가 "스포일러" 가 든 글 1건 게시'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-107',
  name: '홈에서 남의 새 글이 들어오는 때와 새로고침 · 필터 · 읽음 위치를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_019, FN_HOME_012, FN_HOME_020, FN_HOME_022, FN_HOME_023, FN_HOME_024],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 홈 = new 홈화면(driver);
  const 맨위글 = async (): Promise<string> => (await 홈.보이는본문들())[0] ?? '';

  await test.cleanup('두 번째 사용자를 팔로우한 채 두 번째 사용자가 올린 글 삭제(팔로우를 해제하면 삭제한 글이 홈 목록에 빈 줄로 남는다)', async () => {
    await 팔로우하기(회원, 둘째이름);
    await 내글비우기(둘째, 'QA MDA-TP-107');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_HOME_019, async () => {
    let 처음맨위 = '';
    await test.step('두 번째 사용자 팔로우 후 [홈] 화면 새로고침', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 홈.당겨서새로고침();
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      처음맨위 = await 맨위글();
      await verify('홈 목록 맨 위 글이 노출된다', 처음맨위 !== '', true, { blocker: true });
    });
    await test.step('[홈] 화면에 머문 채 두 번째 사용자가 새 글 게시 후 10초 대기', async () => {
      await 글올리기(둘째, 'QA 대기 글 QA MDA-TP-107');
      const 버튼떴나 = await 홈.새게시물버튼보이나(10_000);
      await verify('홈 목록 맨 위 글이 바뀌지 않는다', await 맨위글(), 처음맨위);
      await verify('[새 게시물] 버튼이 노출되지 않는다', 버튼떴나, false);
    });
  });

  await test.case(FN_HOME_012, async () => {
    await test.step('홈 목록을 몇 칸 내리고 [둘러보기] 화면 진입', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
    });
    await test.step('[둘러보기] 화면에 있는 동안 두 번째 사용자 새 글이 게시된 뒤 하단 [홈] 탭 선택', async () => {
      await 홈떠난사이새글받고돌아오기(
        driver,
        회원,
        async () => {
          await verify('[둘러보기] 화면이 노출된다', await new 둘러보기화면(driver).떴나(), true, { blocker: true });
          await 글올리기(둘째, 'QA 홈 새 글 QA MDA-TP-107');
        },
        'QA 홈 새 글 QA MDA-TP-107',
      );
      await verify('홈 위쪽에 [새 게시물] 버튼이 노출된다', await 홈.새게시물버튼보이나(20_000), true);
      await 홈.맨위로굴리기(6);
    });
  });

  await test.case(FN_HOME_020, async () => {
    await test.step('두 번째 사용자 새 글 "QA 새로고침 글" 게시', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 글올리기(둘째, 'QA 새로고침 글 QA MDA-TP-107');
      await verify('서버의 일반 회원 홈 목록에 "QA 새로고침 글" 이 들어 있다', await 될때까지(driver, () => 홈목록에들었나(회원, 'QA 새로고침 글 QA MDA-TP-107'), 30_000), true, { blocker: true });
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
    });
    await test.step('[홈] 화면 아래로 당겨서 새로고침', async () => {
      await 홈.당겨서새로고침();
      await verify('"QA 새로고침 글" 이 홈 목록 맨 위에 표시된다', await 될때까지(driver, async () => (await 맨위글()).includes('QA 새로고침 글'), 15_000), true);
    });
  });

  await test.case(FN_HOME_022, async () => {
    await test.step('일반 회원이 두 번째 사용자 팔로우 후 [홈] 화면 열기', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 홈.당겨서새로고침();
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
    });
    await test.step('두 번째 사용자 새 글 19건 게시 후 홈 새로고침', async () => {
      for (let 번호 = 1; 번호 <= 19; 번호 += 1) await 글올리기(둘째, `QA 빈틈 열아홉 ${String(번호)} QA MDA-TP-107`);
      await 홈.당겨서새로고침();
      await verify('홈 목록에 빈틈 줄이 노출되지 않는다', await 빈틈줄보이나(driver, 10_000), false);
    });
  });

  await test.case(FN_HOME_023, async () => {
    await test.step('[홈] 화면 새로고침', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 홈피드로돌아가기(driver);
      await 홈.당겨서새로고침();
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
    });
    await test.step('두 번째 사용자 새 글 20건 게시 후 [둘러보기] 탭에 갔다가 [홈] 탭 선택', async () => {
      await 홈떠난사이새글받고돌아오기(
        driver,
        회원,
        async () => {
          for (let 번호 = 1; 번호 <= 20; 번호 += 1) await 글올리기(둘째, `QA 빈틈 스물 ${String(번호)} QA MDA-TP-107`);
        },
        'QA 빈틈 스물 20 ',
      );
      await verify('홈 위쪽에 [새 게시물] 버튼이 노출된다', await 홈.새게시물버튼보이나(20_000), true, { blocker: true });
      await verify('홈 목록에 빈틈 줄이 노출된다', await 홈.빈틈줄굴려찾기(), true);
    });
  });

  await test.case(FN_HOME_024, async () => {
    await test.step('두 번째 사용자가 "스포일러" 가 든 글 1건 게시', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 글올리기(둘째, 'QA 스포일러 결말 이야기 QA MDA-TP-107');
    });
    await test.step('[홈] 화면 새로고침 후 "스포일러" 글 위치까지 스크롤', async () => {
      await 홈피드로돌아가기(driver);
      await 홈.당겨서새로고침();
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('"스포일러" 가 든 글에 "스포일러" 필터가 적용되어 표시된다', await 목록에글자보일때까지(driver, '필터와 일치함', () => 홈.당겨서새로고침()), true);
    });
  });
});
