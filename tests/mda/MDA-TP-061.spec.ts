import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 목록에글자보일때까지, 밀며글자찾기, 사람프로필로, 첫글메뉴열기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 뮤트하기, 사람최근글, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_BOOKMARK_003 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-003',
  name: '"사용자를 뮤트할까요?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 시드 mute_jang; 시드 mute_jang 의 글이 [홈]에 있는 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BOOKMARK_003 = defineCase({
  tcId: 'MDA-FN-BOOKMARK-003',
  name: '[홈] 화면 뮤트 확인 창의 [뮤트] 버튼 선택 시 [홈] 목록에서 시드 mute_jang 의 글이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 시드 mute_jang; 시드 mute_jang 의 글이 [홈]에 있는 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_BOOKMARK_001 = defineCase({
  tcId: 'MDA-FN-BOOKMARK-001',
  name: '[프로필] 화면 시드 mute_jang 프로필 메뉴의 뮤트 해제 항목 선택 시 뮤트 해제 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 mute_jang 을 뮤트한 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-061',
  name: 'mute_jang 을 뮤트하는 확인 창을 보고 뮤트한 뒤 다시 푼다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_BOOKMARK_003, FN_BOOKMARK_001, UI_BOOKMARK_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 프로필메뉴판 = new 프로필메뉴(driver);
  const 대상 = 'mute_jang';

  const 뮤트항목누르기 = async (): Promise<void> => {
    await 사람프로필로(driver, 대상);
    await 첫글메뉴열기(driver);
    await 메뉴.굴려서항목찾기('뮤트');
    const 항목 = (await 메뉴.항목글자들()).find((글) => 글.includes('뮤트') && !글.includes('대화') && !글.includes('해제'));
    if (항목 === undefined) throw new Error('시드 mute_jang 글 메뉴에 뮤트 항목이 없다');
    await 메뉴.항목누르기(항목);
  };

  let 부스트한글 = '';

  await test.cleanup('두 번째 사용자가 시드 mute_jang 글에 한 부스트 해제 · 일반 회원의 시드 mute_jang 뮤트 해제', async () => {
    if (부스트한글 !== '') await 글반응하기(둘째, 부스트한글, '부스트', false);
    await 뮤트하기(회원, 대상, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_BOOKMARK_003, async () => {
    await test.step('뮤트 확인 창의 [뮤트] 버튼 선택', async () => {
      await 팔로우하기(회원, 사용자명(둘째.아이디));
      부스트한글 = (await 사람최근글(둘째, 대상))[0]?.id ?? '';
      await 글반응하기(둘째, 부스트한글, '부스트');
      await 홈으로(driver);
      await 홈.맨위로굴리기();
      await verify('[홈] 목록에 뮤트 전 시드 mute_jang 의 글이 표시된다', await 목록에글자보일때까지(driver, `@${대상}`, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 뮤트항목누르기();
      await verify('[홈] 화면 뮤트 확인 창이 노출된다', await 메뉴.시트떴나(), true, { blocker: true });
      await 메뉴.시트확인누르기();
      await 홈으로(driver);
      await 홈.맨위로굴리기(20);
      await 홈.당겨서새로고침();
      await verify('[홈] 목록에서 시드 mute_jang 의 글이 표시되지 않는다', (await 밀며글자찾기(driver, `@${대상}`, 'list', 20)) !== undefined, false);
    });
  });

  await test.case(FN_BOOKMARK_001, async () => {
    await test.step('시드 mute_jang 프로필 메뉴의 뮤트 해제 항목 선택', async () => {
      await 사람프로필로(driver, 대상);
      await 프로필.추가옵션누르기();
      await verify('[프로필] 화면이 노출된다', await 프로필메뉴판.떴나(), true, { blocker: true });
      await 프로필메뉴판.끝까지굴리기();
      const 항목 = (await 프로필메뉴판.항목글자들()).find((글) => 글.includes('뮤트 해제') || 글 === 'Unmute account');
      const 스낵바 = await 프로필메뉴판.항목누르고떠있는글읽기(항목 ?? '뮤트 해제', `@${대상} 뮤트 해제`);
      await verify('뮤트 해제 확인 창이 노출되지 않는다', (await 메뉴.시트떴나(3_000)) || (await 메뉴.확인창떴나(1_000)), false);
      await verify('"뮤트 해제" 스낵바가 노출된다', 스낵바.includes('뮤트 해제'), true);
    });
  });

  await test.case(UI_BOOKMARK_003, async () => {
    await test.step('시드 mute_jang 글 [추가 옵션] 메뉴의 뮤트 항목 선택', async () => {
      await 사람프로필로(driver, 대상);
      await 첫글메뉴열기(driver);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.닫기();
      await 뮤트항목누르기();
      const 안내 = await 메뉴.시트안내글들();
      await verify('"사용자를 뮤트할까요?" 확인 창이 노출된다', await 메뉴.시트제목읽기(), '사용자를 뮤트할까요?');
      await verify('확인 창에 "해당 사용자는 뮤트되었다는 사실을 모를 것입니다." 문구가 노출된다', 안내.includes('해당 사용자는 뮤트되었다는 사실을 모를 것입니다.'), true);
      await verify('확인 창에 "당신은 해당 사용자를 멘션하는 게시물을 더는 보지 않게 됩니다." 문구가 노출된다', 안내.includes('당신은 해당 사용자를 멘션하는 게시물을 더는 보지 않게 됩니다.'), true);
      await verify('확인 창에 [뮤트] 버튼이 노출된다', await 메뉴.시트확인글읽기(), '뮤트');
      await verify('확인 창에 [취소] 버튼이 노출된다', await 메뉴.시트취소글읽기(), '취소');
      await 메뉴.시트취소누르기();
    });
  });
});
