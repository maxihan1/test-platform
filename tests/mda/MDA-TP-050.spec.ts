import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뜰때까지, 보이나, 요소안에서밀기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미, 사용자명, 앱id } from './helpers/app.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 차단하기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 알림요청보낸이들 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림요청화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_NOTI_023 = defineCase({
  tcId: 'MDA-UI-NOTI-023',
  name: '화면 제목 "필터링된 알림"이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 spam_shop 과 promo_lee 의 걸러진 알림 요청'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_NOTI_024 = defineCase({
  tcId: 'MDA-UI-NOTI-024',
  name: 'spam_shop 의 알림 목록 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 spam_shop 의 걸러진 알림 요청'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_018 = defineCase({
  tcId: 'MDA-FN-NOTI-018',
  name: '[알림 요청] 화면 알림 99건인 요청 행까지 스크롤 시 요청 행 개수 배지가 "99"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 보낸 걸러진 알림 99건'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_NOTI_020 = defineCase({
  tcId: 'MDA-FN-NOTI-020',
  name: '[알림 요청] 화면 프로필 고쳐도 되는 계정 요청 행의 허용(체크) 버튼 선택 시 "가 이제 알림 목록에 나타날 것입니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 프로필 고쳐도 되는 계정이 보낸 걸러진 알림 요청'],
  params: z.object({
    editId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    editPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-050',
  name: '필터링된 알림 목록을 열어 행을 보고 행을 눌러 그 사람 알림을 연 뒤 프로필 고쳐도 되는 계정 요청을 허용한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_023, UI_NOTI_024, FN_NOTI_020, FN_NOTI_018],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 둘째줄 = `@${둘째이름}`;
  let 보낸이: ReturnType<typeof 계정꺼내기> | undefined;
  const 걸러질글 = 'QA MDA-TP-050 걸러짐';
  const 알림 = new 알림화면(driver);
  const 요청 = new 알림요청화면(driver);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 스팸 = '@spam_shop';

  const 요청열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
    await 알림.맨위로굴리기();
    await 알림.필터링줄누르기();
  };

  const 도구줄항목 = (글자: string): string => `android=new UiSelector().resourceId("${꾸러미}:id/toolbar").childSelector(new UiSelector().description(${JSON.stringify(글자)}))`;
  const 메뉴항목보이나 = async (글자: string, 펼침: boolean): Promise<boolean> =>
    (펼침 && (await 메뉴.항목보이나(글자))) || (await 뜰때까지(driver, 도구줄항목(글자), 5_000));

  const 허용기록지우기 = async (이름: string): Promise<void> => {
    await 차단하기(회원, 이름);
    await 차단하기(회원, 이름, false);
  };
  const 걸러질글비우기 = async (): Promise<void> => {
    for (let 번 = 0; 번 < 5; 번 += 1) if ((await 내글비우기(둘째, 걸러질글)) === 0) return;
  };
  const 걸러질멘션보내기 = async (개수: number): Promise<void> => {
    for (let 번 = 1; 번 <= 개수; 번 += 1) await 글올리기(둘째, `@${사용자명(회원.아이디)} ${걸러질글} ${String(번)}`, { 공개범위: 'direct' });
  };
  const 배지될때까지 = async (기대: string): Promise<boolean> =>
    될때까지(
      driver,
      async () => {
        if ((await 요청.칸보이나(둘째줄, '배지')) && (await 요청.칸글읽기(둘째줄, '배지')) === 기대) return true;
        await 요소안에서밀기(driver, 앱id('list'), '아래');
        return false;
      },
      45_000,
    );

  await test.cleanup('두 번째 사용자가 보낸 QA MDA-TP-050 개인 멘션 삭제와 두 번째 사용자 팔로우 되돌리기, 프로필 고쳐도 되는 계정이 보낸 개인 멘션 삭제와 알림 허용 기록 삭제', async () => {
    await 걸러질글비우기();
    await 팔로우하기(회원, 둘째이름);
    if (보낸이 === undefined) return;
    await 내글비우기(보낸이, 걸러질글);
    await 허용기록지우기(사용자명(보낸이.아이디));
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_NOTI_023, async () => {
    await test.step('[필터링된 알림] 줄 선택', async () => {
      await 요청열기();
      await verify('[알림 요청] 화면이 노출된다', await 요청.떴나(), true, { blocker: true });
      await verify('화면 제목 "필터링된 알림"이 노출된다', await 요청.제목읽기(), '필터링된 알림');
      await verify('요청 행에 아바타가 노출된다', await 요청.칸보이나(스팸, '아바타'), true);
      await verify('요청 행에 표시 이름이 노출된다', (await 요청.칸글읽기(스팸, '표시이름')).trim() !== '', true);
      await verify('요청 행에 @계정이 노출된다', (await 요청.칸글읽기(스팸, '계정')).startsWith('@'), true);
      await verify('요청 행에 개수 배지가 노출된다', await 요청.칸보이나(스팸, '배지'), true);
      await verify('요청 행에 허용(체크) 버튼이 노출된다', await 요청.칸보이나(스팸, '허용'), true);
      await verify('요청 행에 해제(X) 버튼이 노출된다', await 요청.칸보이나(스팸, '해제'), true);
    });
  });

  await test.case(UI_NOTI_024, async () => {
    await test.step('시드 spam_shop 요청 행 선택', async () => {
      await 요청열기();
      await verify('[알림 요청] 화면이 노출된다', await 요청.떴나(), true, { blocker: true });
      await 요청.줄누르기(스팸);
      await verify('spam_shop 의 알림 목록 화면으로 이동한다', !(await 요청.떴나(3_000)) && (await 요청.제목읽기()) !== '필터링된 알림', true);
    });
    await test.step('spam_shop 알림 목록 화면의 메뉴 버튼 선택', async () => {
      const 펼침 = await 보이나(driver, 홈화면.옵션더보기);
      if (펼침) await 홈.옵션더보기누르기();
      await verify('메뉴에 [알림 허용] 항목이 노출된다', await 메뉴항목보이나('알림 허용', 펼침), true);
      await verify('메뉴에 [알림 요청 해제] 항목이 노출된다', await 메뉴항목보이나('알림 요청 해제', 펼침), true);
      if (펼침) await 메뉴.닫기();
      await 요청.뒤로누르기();
    });
  });

  await test.case(FN_NOTI_020, async ({ params: 입력 }) => {
    const 보낼사람 = 계정꺼내기(입력.editId, 입력.editPassword);
    const 보낸이줄 = `@${사용자명(보낼사람.아이디)}`;
    await test.step('일반 회원이 프로필 고쳐도 되는 계정을 차단했다가 푼 뒤 그 계정이 개인 멘션 게시', async () => {
      보낸이 = 보낼사람;
      await 허용기록지우기(사용자명(보낼사람.아이디));
      const 멘션 = `@${사용자명(회원.아이디)} ${걸러질글}`;
      await 글올리기(보낼사람, 멘션, { 공개범위: 'direct' });
      const 쌓임 = await 될때까지(driver, async () => (await 알림요청보낸이들(회원)).includes(사용자명(보낼사람.아이디)), 15_000);
      await verify('서버에 프로필 고쳐도 되는 계정이 보낸 걸러진 알림 요청이 있다', 쌓임, true, { blocker: true });
    });
    await test.step('프로필 고쳐도 되는 계정 요청 행의 허용(체크) 버튼 선택', async () => {
      await 요청열기();
      await verify('[알림 요청] 화면이 노출된다', await 요청.떴나(), true, { blocker: true });
      await verify('[알림 요청] 화면에 프로필 고쳐도 되는 계정 요청 행이 표시된다', await 요청.칸보이나(보낸이줄, '허용'), true, { blocker: true });
      const 스낵바 = await 요청.허용누르고떠있는글읽기(보낸이줄, '가 이제 알림 목록에 나타날 것입니다.');
      await verify('"가 이제 알림 목록에 나타날 것입니다." 스낵바가 노출된다', 스낵바.includes('가 이제 알림 목록에 나타날 것입니다.'), true);
    });
  });

  await test.case(FN_NOTI_018, async () => {
    await test.step('알림 99건인 요청 행까지 스크롤', async () => {
      await 팔로우하기(회원, 둘째이름, false);
      await 걸러질글비우기();
      await 걸러질멘션보내기(99);
      await 요청열기();
      await 배지될때까지('99');
      await verify('[알림 요청] 화면에 두 번째 사용자 요청 행이 표시된다', await 요청.칸보이나(둘째줄, '배지'), true, { blocker: true });
      await verify('요청 행 개수 배지가 "99"로 표시된다', await 요청.칸글읽기(둘째줄, '배지'), '99');
    });
  });

});
