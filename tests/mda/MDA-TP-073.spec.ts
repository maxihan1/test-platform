import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록에글자보일때까지, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 마지막수정보이나 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 부스트시트 } from './pages/boost-sheet.page.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_STATE_006 = defineCase({
  tcId: 'MDA-FN-STATE-006',
  name: '[프로필] 화면 내 공개 글의 [부스트] 시트에서 [부스트] 선택 시 내 글의 [부스트] 버튼이 선택 상태로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원의 공개 글 1건', '일반 회원 로그인 상태; 일반 회원이 부스트한 내 공개 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_STATE_003 = defineCase({
  tcId: 'MDA-FN-STATE-003',
  name: '[글 상세] 화면 내 공개 글 [추가 옵션] 메뉴의 [수정]으로 본문 "QA 수정" 저장 시 수정한 글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원의 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

const FN_STATE_004 = defineCase({
  tcId: 'MDA-FN-STATE-004',
  name: '[프로필] 화면 수정한 내 글 [추가 옵션] 메뉴의 [삭제] 후 확인 창의 [삭제] 선택 시 삭제한 글이 [프로필] 목록에 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 수정한 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-073',
  name: '내 글을 부스트했다 풀고 수정한 뒤 지운다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_STATE_006, FN_STATE_003, FN_STATE_004],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 시트 = new 부스트시트(driver);
  const 상세 = new 글상세화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 처음글 = 'QA MDA-TP-073 내 글';
  const 고친글 = 'QA 수정 QA MDA-TP-073';

  const 내프로필에서 = async (글자: string): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    return 목록에글자보일때까지(driver, 글자, () => 프로필.당겨새로고침());
  };

  await test.cleanup('일반 회원이 올린 QA MDA-TP-073 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-073');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 처음글);
    await 홈에들어가기(driver);
  });

  await test.case(FN_STATE_006, async () => {
    await test.step('내 공개 글의 [부스트] 시트에서 [부스트] 선택', async () => {
      await verify('[프로필] 화면이 노출된다', await 내프로필에서(처음글), true, { blocker: true });
      await 홈.버튼누르기(처음글, '부스트');
      await 시트.항목누르기('부스트');
      await verify('내 글의 [부스트] 버튼이 선택 상태로 변경된다', await 홈.버튼선택됐나(처음글, '부스트'), true);
    });
    await test.step('내 공개 글의 [부스트] 시트에서 [부스트 실행 취소] 선택', async () => {
      await 홈.버튼누르기(처음글, '부스트');
      await 시트.항목누르기('부스트 실행 취소');
      await verify('내 글의 [부스트] 버튼이 선택 해제 상태로 변경된다', await 홈.버튼선택됐나(처음글, '부스트'), false);
    });
  });

  await test.case(FN_STATE_003, async () => {
    await test.step('내 공개 글 [추가 옵션] 메뉴의 [수정]으로 본문 "QA 수정" 저장', async () => {
      await 내프로필에서(처음글);
      await 홈.본문누르기(처음글);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.수정열기(처음글);
      await 글쓰기.본문비우기();
      await 글쓰기.본문넣기(고친글);
      await 글쓰기.게시누르기();
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await verify('수정한 글 상세에 수정 기록이 표시된다', await 마지막수정보이나(driver), true);
      await 내프로필에서(고친글);
      await verify('수정한 글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다', /\S+에 수정함/.test(await 홈.머리글읽기(고친글, '계정')), true);
    });
  });

  await test.case(FN_STATE_004, async () => {
    await test.step('수정한 내 글 [추가 옵션] 메뉴의 [삭제] 후 확인 창의 [삭제] 선택', async () => {
      await verify('[프로필] 화면이 노출된다', await 내프로필에서(고친글), true, { blocker: true });
      await 홈.추가옵션누르기(고친글);
      await 메뉴.항목누르기('삭제');
      if (await 메뉴.확인창떴나(5_000)) await 메뉴.확인창확인누르기();
      await verify('삭제한 글이 [프로필] 목록에 표시되지 않는다', await 목록에글자보일때까지(driver, 고친글, () => 프로필.당겨새로고침(), 8_000), false);
    });
  });
});
