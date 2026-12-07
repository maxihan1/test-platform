import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록에글자보일때까지, 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 보관함화면 } from './pages/bookmarks.page.js';
import { 즐겨찾기화면 } from './pages/favorites.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_BOOKMARK_001 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-001',
  name: '메뉴에 [보관함] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [프로필] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_BOOKMARK_002 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-002',
  name: '[보관함] 위에 "당신이 저장한 게시물은 오직 당신에게만 보입니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [보관함] 화면', '일반 회원 로그인 상태; [즐겨찾기] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_STATE_005 = defineCase({
  tcId: 'MDA-FN-STATE-005',
  name: '[보관함] 화면 두 번째 사용자 공개 글 [추가 옵션] 메뉴의 [보관] 선택 시 [보관함] 목록에 보관한 글이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건', '일반 회원 로그인 상태; 일반 회원이 보관한 두 번째 사용자 공개 글'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-060',
  name: '내 프로필 메뉴에서 보관함 · 즐겨찾기를 열어 보고 글을 보관했다가 푼다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_BOOKMARK_001, UI_BOOKMARK_002, FN_STATE_005],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 프로필 = new 프로필화면(driver);
  const 메뉴판 = new 프로필메뉴(driver);
  const 보관함 = new 보관함화면(driver);
  const 즐겨찾기 = new 즐겨찾기화면(driver);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 둘째글 = 'QA MDA-TP-060 보관';
  const 안내 = '당신이 저장한 게시물은 오직 당신에게만 보입니다.';

  const 프로필메뉴열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    await 프로필.추가옵션누르기();
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-060 글 삭제(보관도 같이 사라진다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-060');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_BOOKMARK_001, async () => {
    await test.step('[프로필] 탭 상단 메뉴 선택', async () => {
      await 프로필메뉴열기();
      await verify('[프로필] 화면이 노출된다', await 메뉴판.떴나(), true, { blocker: true });
      await verify('메뉴에 [보관함] 항목이 노출된다', await 메뉴판.항목보이나('보관함'), true);
      await verify('메뉴에 [즐겨찾기] 항목이 노출된다', await 메뉴판.항목보이나('즐겨찾기'), true);
      await 메뉴판.닫기();
    });
    await test.step('프로필 메뉴의 [보관함] 선택', async () => {
      await 프로필메뉴열기();
      await 메뉴판.항목누르기('보관함');
      await verify('[보관함] 화면으로 이동한다', await 보관함.떴나(), true);
      await 보관함.뒤로누르기();
    });
    await test.step('프로필 메뉴의 [즐겨찾기] 선택', async () => {
      await 프로필메뉴열기();
      await 메뉴판.항목누르기('즐겨찾기');
      await verify('[즐겨찾기] 화면으로 이동한다', await 즐겨찾기.떴나(), true);
      await 즐겨찾기.뒤로누르기();
    });
  });

  await test.case(UI_BOOKMARK_002, async () => {
    await test.step('[보관함] 화면 맨 위로 스크롤', async () => {
      await 탭줄로돌아가기(driver);
      await 보관함.내프로필에서열기();
      await verify('[보관함] 화면이 노출된다', await 보관함.떴나(), true, { blocker: true });
      await 보관함.맨위로굴리기();
      await verify('[보관함] 위에 "당신이 저장한 게시물은 오직 당신에게만 보입니다." 문구가 노출된다', await 보관함.배너읽기(), 안내);
      await 보관함.뒤로누르기();
    });
    await test.step('[즐겨찾기] 화면 맨 위로 스크롤', async () => {
      await 탭줄로돌아가기(driver);
      await 즐겨찾기.내프로필에서열기();
      await 즐겨찾기.맨위로굴리기();
      await verify('[즐겨찾기] 위에 "당신이 저장한 게시물은 오직 당신에게만 보입니다." 문구가 노출된다', await 즐겨찾기.배너읽기(), 안내);
      await 즐겨찾기.뒤로누르기();
    });
  });

  await test.case(FN_STATE_005, async () => {
    await test.step('두 번째 사용자 공개 글 [추가 옵션] 메뉴의 [보관] 선택', async () => {
      await 홈으로(driver);
      await 목록에글자보일때까지(driver, 둘째글, () => 홈.당겨서새로고침());
      await 홈.추가옵션누르기(둘째글);
      await 메뉴.항목누르기('보관');
      await 탭줄로돌아가기(driver);
      await 보관함.내프로필에서열기();
      await verify('[보관함] 화면이 노출된다', await 보관함.떴나(), true, { blocker: true });
      await verify('[보관함] 목록에 보관한 글이 표시된다', await 목록에글자보일때까지(driver, 둘째글, () => 보관함.당겨서새로고침()), true);
    });
    await test.step('보관한 글 [추가 옵션] 메뉴의 [북마크 삭제] 선택', async () => {
      await 홈.추가옵션누르기(둘째글);
      await 메뉴.항목포함누르기('북마크 삭제');
      await 보관함.당겨서새로고침();
      await verify('[보관함] 목록에 보관을 푼 글이 표시되지 않는다', await 목록에글자보일때까지(driver, 둘째글, () => 보관함.당겨서새로고침(), 6_000), false);
    });
  });
});
