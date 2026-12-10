import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 밀며보일때까지, 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글고치기, 글반응하기, 글올리기, 내글목록, 내글비우기, 사람최근글, 서버발견허용, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 발견허용바꾸기, 컬렉션만들기, 컬렉션지우기 } from './helpers/prep-api.helper.js';
import { 화면글자보이나 } from './helpers/post-history.helper.js';
import { 알림종켜기, 알림종켜졌나, 남의프로필열기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 위쪽글읽기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_NOTI_027 = defineCase({
  tcId: 'MDA-UI-NOTI-027',
  name: '멘션 알림 글 카드 위에 "멘션" 줄이 노출된다',
  platforms: ['android'],
  precondition: [
    '두 번째 사용자가 일반 회원을 멘션한 공개 글 1건',
    '두 번째 사용자가 일반 회원 글에 단 공개 답글 1건',
    '두 번째 사용자가 일반 회원에게 보낸 개인 멘션 1건',
    '두 번째 사용자가 일반 회원 글에 단 개인 멘션 답글 1건',
  ],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_NOTI_028 = defineCase({
  tcId: 'MDA-UI-NOTI-028',
  name: '알림에서 연 멘션 글 상세 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_029 = defineCase({
  tcId: 'MDA-UI-NOTI-029',
  name: '새 글 알림에 "가 방금 게시함" 문구가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(「id=org.joinmastodon.android:id/notifications_btn」가 15000ms 안에 안 보인다)',
  precondition: ['일반 회원이 두 번째 사용자 새 글 알림을 켠 상태', '두 번째 사용자의 새 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_030 = defineCase({
  tcId: 'MDA-UI-NOTI-030',
  name: '수정 알림에 "님이 당신이 참여한 게시글을 편집했습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원이 부스트한 두 번째 사용자 글', '두 번째 사용자가 그 글을 수정한 알림'],
  params: z.object({}),
  expected: null,
});

const UI_NOTI_034 = defineCase({
  tcId: 'MDA-UI-NOTI-034',
  name: '컬렉션 알림에 "added you to a collection" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자가 일반 회원을 컬렉션에 넣은 알림'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-212',
  name: '알림 — 멘션 · 새 글 · 수정 · 컬렉션 알림 줄을 보고 눌러 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_NOTI_027, UI_NOTI_028, UI_NOTI_030, UI_NOTI_034, UI_NOTI_029],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 알림 = new 알림화면(driver);
  const 상세 = new 글상세화면(driver);
  const 회원이름 = 사용자명(회원.아이디);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 멘션글 = 'QA MDA-TP-212 멘션';
  const 답글 = 'QA MDA-TP-212 공개답글';
  const 개인멘션글 = 'QA MDA-TP-212 개인멘션';
  const 개인답글 = 'QA MDA-TP-212 개인답글';
  const 새글 = 'QA MDA-TP-212 새글';
  const 회차 = String(Date.now() % 1_000_000);
  const 수정전글 = `QA MDA-TP-212 수정전 ${회차}`;
  const 수정후글 = `QA MDA-TP-212 수정후 ${회차}`;
  const 컬렉션알림 = 'added you to a collection';

  const 알림열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 알림.열고탭줄보이기();
  };
  const 알림뜰때까지 = async (글자: string): Promise<boolean> => {
    await 알림열기();
    await 알림.맨위로굴리기();
    return 될때까지(
      driver,
      async () => {
        if (await 알림.알림뜰때까지(글자, 5)) return true;
        await 알림.맨위로굴리기();
        await 알림.당겨서새로고침();
        return false;
      },
      45_000,
    );
  };

  let 컬렉션번호 = '';
  let 처음발견허용: boolean | undefined;

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-212 글 삭제와 일반 회원의 두 번째 사용자 팔로우 해제(새 글 알림도 같이 꺼진다), 두 번째 사용자 컬렉션 삭제와 일반 회원 발견 가능 복원', async () => {
    await 팔로우하기(회원, 둘째이름, false);
    await 내글비우기(둘째, 'QA MDA-TP-212');
    await 내글비우기(회원, 'QA MDA-TP-212');
    if (컬렉션번호 !== '') await 컬렉션지우기(둘째, 컬렉션번호);
    if (처음발견허용 !== undefined) await 발견허용바꾸기(회원, 처음발견허용);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_NOTI_027, async () => {
    await test.step('두 번째 사용자의 멘션 · 답글 · 개인 멘션 · 개인 답글 올리기', async () => {
      const 멘션번호 = await 글올리기(둘째, `@${회원이름} ${멘션글}`);
      await verify('두 번째 사용자가 일반 회원을 멘션한 공개 글 1건', 멘션번호 !== '', true, { blocker: true });
      const 공개원글 = await 글올리기(회원, 'QA MDA-TP-212 공개답글받음');
      const 답글번호 = await 글올리기(둘째, `@${회원이름} ${답글}`, { 답글대상: 공개원글 });
      await verify('두 번째 사용자가 일반 회원 글에 단 공개 답글 1건', 답글번호 !== '', true, { blocker: true });
      const 개인멘션번호 = await 글올리기(둘째, `@${회원이름} ${개인멘션글}`, { 공개범위: 'direct' });
      await verify('두 번째 사용자가 일반 회원에게 보낸 개인 멘션 1건', 개인멘션번호 !== '', true, { blocker: true });
      const 개인원글 = await 글올리기(회원, 'QA MDA-TP-212 개인답글받음');
      const 개인답글번호 = await 글올리기(둘째, `@${회원이름} ${개인답글}`, { 공개범위: 'direct', 답글대상: 개인원글 });
      await verify('두 번째 사용자가 일반 회원 글에 단 개인 멘션 답글 1건', 개인답글번호 !== '', true, { blocker: true });
    });
    await test.step('[알림] 화면의 멘션 알림까지 스크롤', async () => {
      await verify('[알림] 화면에 멘션 알림이 표시된다', await 알림뜰때까지(멘션글), true, { blocker: true });
      await verify('멘션 알림 글 카드 위에 "멘션" 줄이 노출된다', await 위쪽글읽기(driver, 멘션글), '멘션');
    });
    await test.step('[알림] 화면의 답글 알림까지 스크롤', async () => {
      await 알림뜰때까지(답글);
      await verify('답글 알림 글 카드 위에 "답장" 줄이 노출된다', await 위쪽글읽기(driver, 답글), '답장');
    });
    await test.step('[알림] 화면의 개인 멘션 알림까지 스크롤', async () => {
      await 알림뜰때까지(개인멘션글);
      await verify('개인 멘션 알림 글 카드 위에 "개인 멘션" 줄이 노출된다', await 위쪽글읽기(driver, 개인멘션글), '개인 멘션');
    });
    await test.step('[알림] 화면의 개인 답글 알림까지 스크롤', async () => {
      await 알림뜰때까지(개인답글);
      await verify('개인 답글 알림 글 카드 위에 "개인 답변" 줄이 노출된다', await 위쪽글읽기(driver, 개인답글), '개인 답변');
    });
  });

  await test.case(UI_NOTI_028, async () => {
    await test.step('멘션 알림 선택', async () => {
      const 멘션있음 = (await 사람최근글(회원, 둘째이름)).some((g) => (g.content ?? '').includes(멘션글));
      await verify('두 번째 사용자가 일반 회원을 멘션한 공개 글 1건', 멘션있음, true, { blocker: true });
      await verify('[알림] 화면에 멘션 알림이 표시된다', await 알림뜰때까지(멘션글), true, { blocker: true });
      await 알림.알림줄누르기(멘션글);
      await verify('알림에서 연 멘션 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });

  await test.case(UI_NOTI_030, async () => {
    await test.step('두 번째 사용자 팔로우를 풀어 새 글 알림을 끈 뒤 일반 회원이 부스트한 두 번째 사용자 글 수정', async () => {
      await 팔로우하기(회원, 둘째이름, false);
      const 번호 = await 글올리기(둘째, 수정전글);
      await 글반응하기(회원, 번호, '부스트');
      const 부스트함 = (await 내글목록(회원)).some((g) => 'reblog' in g && typeof g.reblog === 'object' && g.reblog !== null && 'id' in g.reblog && g.reblog.id === 번호);
      await verify('일반 회원이 부스트한 두 번째 사용자 글', 부스트함, true, { blocker: true });
      await 글고치기(둘째, 번호, 수정후글);
    });
    await test.step('[알림] 화면의 수정 알림까지 스크롤', async () => {
      await verify('두 번째 사용자가 그 글을 수정한 알림', await 알림뜰때까지(수정후글), true, { blocker: true });
      await verify('수정 알림에 "님이 당신이 참여한 게시글을 편집했습니다." 문구가 노출된다', (await 위쪽글읽기(driver, 수정후글)).includes('님이 당신이 참여한 게시글을 편집했습니다.'), true);
    });
    await test.step('수정 알림 선택', async () => {
      await 알림.알림줄누르기(수정후글);
      await verify('수정된 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });

  await test.case(UI_NOTI_034, async () => {
    await test.step('두 번째 사용자가 일반 회원을 넣은 컬렉션 만들기', async () => {
      처음발견허용 = await 서버발견허용(회원);
      await 발견허용바꾸기(회원, true);
      컬렉션번호 = await 컬렉션만들기(둘째, 'QA MDA-TP-212 컬렉션', [회원이름]);
      await verify('두 번째 사용자가 일반 회원을 컬렉션에 넣은 알림', 컬렉션번호 !== '', true, { blocker: true });
    });
    await test.step('[알림] 화면의 컬렉션 알림까지 스크롤', async () => {
      await 알림열기();
      await verify('[알림] 화면이 노출된다', await 알림.떴나(), true, { blocker: true });
      await 알림.맨위로굴리기();
      await verify('컬렉션 알림에 "added you to a collection" 문구가 노출된다', await 알림.알림뜰때까지(컬렉션알림), true);
    });
    await test.step('컬렉션 알림 선택', async () => {
      await 알림.알림줄누르기(컬렉션알림);
      await verify('컬렉션 화면으로 이동한다', await 화면글자보이나(driver, 'You’re featured in this collection'), true);
    });
  });

  await test.case(UI_NOTI_029, async () => {
    await test.step('두 번째 사용자 프로필 [알림 종] 켜기', async () => {
      await 팔로우하기(회원, 둘째이름);
      await 남의프로필열기(driver, 둘째이름);
      await 밀며보일때까지(driver, 'scroller', 'id=org.joinmastodon.android:id/notifications_btn', 6);
      await 알림종켜기(driver);
      await verify('일반 회원이 두 번째 사용자 새 글 알림을 켠 상태', await 알림종켜졌나(driver), true, { blocker: true });
      const 새글번호 = await 글올리기(둘째, 새글);
      await verify('두 번째 사용자의 새 공개 글 1건', 새글번호 !== '', true, { blocker: true });
    });
    await test.step('[알림] 화면의 새 글 알림까지 스크롤', async () => {
      await verify('[알림] 화면에 새 글 알림이 표시된다', await 알림뜰때까지(새글), true, { blocker: true });
      await verify('새 글 알림에 "가 방금 게시함" 문구가 노출된다', (await 위쪽글읽기(driver, 새글)).includes('가 방금 게시함'), true);
    });
    await test.step('새 글 알림 선택', async () => {
      await 알림.알림줄누르기(새글);
      await verify('새 글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });
});
