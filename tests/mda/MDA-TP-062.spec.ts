import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 목록에글자보일때까지, 사람프로필로, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 차단하기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_BOOKMARK_004 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-004',
  name: '"사용자를 차단할까요?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건이 [홈]에 있는 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    newId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    newPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const FN_BOOKMARK_004 = defineCase({
  tcId: 'MDA-FN-BOOKMARK-004',
  name: '[홈] 화면 차단 확인 창의 [차단] 버튼 선택 시 [홈] 목록에서 가입 직후 계정의 글이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 가입 직후 계정; 가입 직후 계정의 공개 글 1건이 [홈]에 있는 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BOOKMARK_002 = defineCase({
  tcId: 'MDA-FN-BOOKMARK-002',
  name: '[프로필] 화면 가입 직후 계정 프로필 메뉴의 차단 해제 항목 선택 시 차단 해제 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 가입 직후 계정을 차단한 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-062',
  name: '가입 직후 계정을 차단하는 확인 창을 보고 차단한 뒤 다시 푼다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_BOOKMARK_004, FN_BOOKMARK_004, FN_BOOKMARK_002],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 새계정 = 계정꺼내기(params.newId, params.newPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 프로필메뉴판 = new 프로필메뉴(driver);
  const 새글 = 'QA MDA-TP-062 새 계정 글';

  const 차단항목누르기 = async (): Promise<void> => {
    await 홈으로(driver);
    await 목록에글자보일때까지(driver, 새글, () => 홈.당겨서새로고침());
    await 홈.추가옵션누르기(새글);
    await 메뉴.굴려서항목찾기('차단');
    const 항목 = (await 메뉴.항목글자들()).find((글) => 글.includes('차단') && !글.includes('도메인') && !글.includes('해제'));
    if (항목 === undefined) throw new Error('가입 직후 계정 글 메뉴에 차단 항목이 없다');
    await 메뉴.항목누르기(항목);
  };

  await test.cleanup('가입 직후 계정이 올린 QA MDA-TP-062 글 삭제와 일반 회원의 가입 직후 계정 팔로우 해제 · 차단 해제', async () => {
    await 내글비우기(새계정, 'QA MDA-TP-062');
    await 팔로우하기(회원, 사용자명(새계정.아이디), false);
    await 차단하기(회원, 사용자명(새계정.아이디), false);
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(새계정.아이디));
    await 글올리기(새계정, 새글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_BOOKMARK_004, async () => {
    await test.step('가입 직후 계정 글 [추가 옵션] 메뉴의 차단 항목 선택', async () => {
      await 홈으로(driver);
      await 목록에글자보일때까지(driver, 새글, () => 홈.당겨서새로고침());
      await 홈.추가옵션누르기(새글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.닫기();
      await 차단항목누르기();
      const 안내 = await 메뉴.시트안내글들();
      await verify('"사용자를 차단할까요?" 확인 창이 노출된다', await 메뉴.시트제목읽기(), '사용자를 차단할까요?');
      await verify('확인 창에 "해당 사용자는 자신이 차단 당했다는 사실을 확인할 수 있습니다." 문구가 노출된다', 안내.includes('해당 사용자는 자신이 차단 당했다는 사실을 확인할 수 있습니다.'), true);
      await verify('확인 창에 "해당 사용자는 당신을 멘션하거나 팔로우 할 수 없습니다." 문구가 노출된다', 안내.includes('해당 사용자는 당신을 멘션하거나 팔로우 할 수 없습니다.'), true);
      await verify('확인 창에 [차단] 버튼이 노출된다', await 메뉴.시트확인글읽기(), '차단');
      await verify('확인 창에 [취소] 버튼이 노출된다', await 메뉴.시트취소글읽기(), '취소');
      await 메뉴.시트취소누르기();
    });
  });

  await test.case(FN_BOOKMARK_004, async () => {
    await test.step('차단 확인 창의 [차단] 버튼 선택', async () => {
      await 차단항목누르기();
      await verify('[홈] 화면 차단 확인 창이 노출된다', await 메뉴.시트떴나(), true, { blocker: true });
      await 메뉴.시트확인누르기();
      await 홈으로(driver);
      await verify('[홈] 목록에서 가입 직후 계정의 글이 표시되지 않는다', await 목록에글자보일때까지(driver, 새글, () => 홈.당겨서새로고침(), 6_000), false);
    });
  });

  await test.case(FN_BOOKMARK_002, async () => {
    await test.step('가입 직후 계정 프로필 메뉴의 차단 해제 항목 선택', async () => {
      await 사람프로필로(driver, 사용자명(새계정.아이디));
      await 프로필.추가옵션누르기();
      await verify('[프로필] 화면이 노출된다', await 프로필메뉴판.떴나(), true, { blocker: true });
      await 프로필메뉴판.끝까지굴리기();
      const 항목 = (await 프로필메뉴판.항목글자들()).find((글) => 글.includes('차단 해제') || 글 === 'Unblock account');
      const 스낵바 = await 프로필메뉴판.항목누르고떠있는글읽기(항목 ?? '차단 해제', `@${사용자명(새계정.아이디)} 차단 해제`);
      await verify('차단 해제 확인 창이 노출되지 않는다', (await 메뉴.시트떴나(3_000)) || (await 메뉴.확인창떴나(1_000)), false);
      await verify('"차단 해제" 스낵바가 노출된다', 스낵바.includes('차단 해제'), true);
    });
  });
});
