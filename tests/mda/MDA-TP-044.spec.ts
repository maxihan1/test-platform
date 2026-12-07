import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고정글수세기, 밀며글자찾기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_CARD_023 = defineCase({
  tcId: 'MDA-FN-CARD-023',
  name: '[더보기 메뉴] 화면 다섯째 글 [추가 옵션] 메뉴의 [프로필에 고정] 항목 선택 시 "게시물이 고정되었습니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 고정 글 4건; 고정 안 한 공개 글 2건'],
  held: '보류 — 디바이스 실행 내내 Fail("게시물이 고정되었습니다." 스낵바가 노출된다) (해 본 것: 20261206100151384-글-메뉴-고정.json · 남의 글 메뉴 · 보관 뒤 메뉴 보기 1번 · 내 글 고정 2번 · 고정 해제 2번)',
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_024 = defineCase({
  tcId: 'MDA-FN-CARD-024',
  name: '[프로필] 화면 여섯째 글 [추가 옵션] 메뉴의 [프로필에 고정] 항목 선택 시 [프로필] 화면의 고정 글이 5건 표시된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; 고정 글 5건; 고정 안 한 공개 글 1건'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-044',
  name: '고정 글 4건인 계정에서 다섯째와 여섯째 글을 고정해 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [FN_CARD_024, FN_CARD_023],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 다섯째 = 'QA MDA-TP-044 다섯째';
  const 여섯째 = 'QA MDA-TP-044 여섯째';

  const 내글메뉴열기 = async (글자: string): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    await 프로필.당겨새로고침();
    await 밀며글자찾기(driver, 글자, 'list', 6);
    await 홈.추가옵션누르기(글자);
  };

  await test.cleanup('프로필 고쳐도 되는 계정이 올린 QA MDA-TP-044 글 삭제(고정도 같이 풀린다)', async () => {
    await 내글비우기(회원, 'QA MDA-TP-044');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 다섯째);
    await 글올리기(회원, 여섯째);
    await 홈에들어가기(driver);
  });

  await test.case(FN_CARD_024, async () => {
    await test.step('여섯째 글 [추가 옵션] 메뉴의 [프로필에 고정] 항목 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 프로필.내프로필열기();
      await 프로필.당겨새로고침();
      await verify('[프로필] 화면의 고정 글이 이미 5건이다', await 고정글수세기(driver), 5, { blocker: true });
      await 내글메뉴열기(여섯째);
      await verify('[프로필] 화면에 여섯째 글 메뉴가 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목누르기('프로필에 고정');
      if (await 메뉴.확인창떴나(3_000)) await 메뉴.확인창확인누르기();
      await 탭줄로돌아가기(driver);
      await 프로필.내프로필열기();
      await 프로필.당겨새로고침();
      await verify('[프로필] 화면의 고정 글이 5건 표시된다', await 고정글수세기(driver), 5);
    });
  });

  await test.case(FN_CARD_023, async () => {
    await test.step('다섯째 글 [추가 옵션] 메뉴의 [프로필에 고정] 항목 선택', async () => {
      await 내글메뉴열기(다섯째);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목누르기('프로필에 고정');
      await verify('"게시물이 고정되었습니다." 스낵바가 노출된다', await 메뉴.스낵바읽기(), '게시물이 고정되었습니다.');
    });
  });
});
