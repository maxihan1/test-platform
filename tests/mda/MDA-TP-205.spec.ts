import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 고정글수, 글고정하기, 글올리기, 내글목록, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 동작스위치맞추기, 목록에글자보일때까지, 탭줄로돌아가기, 프로필글까지굴리기, 홈으로 } from './helpers/timeline.helper.js';
import { 동작화면 } from './pages/behavior.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 설정화면 } from './pages/settings.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_050 = defineCase({
  tcId: 'MDA-UI-CARD-050',
  name: '[프로필에 고정] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원의 공개 글 1건', '프로필에 고정한 내 글 1건', '대화를 뮤트한 내 글 1건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_CARD_027 = defineCase({
  tcId: 'MDA-FN-CARD-027',
  name: '[프로필] 화면 내 공개 글 [추가 옵션] 메뉴의 [프로필에 고정] 항목 선택 시 "게시물이 고정되었습니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원의 공개 글 1건', '일반 회원 고정 글 4건 이하'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_028 = defineCase({
  tcId: 'MDA-FN-CARD-028',
  name: '[프로필] 화면 고정한 내 글 [추가 옵션] 메뉴의 [프로필에서 고정 해제] 항목 선택 시 "게시물 고정이 해제되었습니다." 스낵바가 노출된다',
  platforms: ['android'],
  precondition: ['프로필에 고정한 내 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_053 = defineCase({
  tcId: 'MDA-UI-CARD-053',
  name: '"삭제 중…" 진행 표시가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원의 공개 글 1건', '[게시물 삭제 전 묻기] 켜짐'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-205',
  name: '내 글 더보기 메뉴를 열어 항목을 보고 고정했다 푼 뒤 삭제한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_050, FN_CARD_027, FN_CARD_028, UI_CARD_053],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 공개글 = 'QA MDA-TP-205 공개';
  const 고정글 = 'QA MDA-TP-205 고정';
  const 뮤트글 = 'QA MDA-TP-205 대화 뮤트';
  const 삭제글 = 'QA MDA-TP-205 삭제';

  const 내글메뉴열기 = async (글자: string): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    const 찾음 = await 목록에글자보일때까지(driver, 글자, async () => {
      await 프로필.당겨새로고침();
      await 프로필글까지굴리기(driver, 글자, 5_000);
    });
    if (!찾음) return false;
    await 홈.추가옵션누르기(글자);
    return 메뉴.떴나();
  };

  const 고정글수바뀔때까지 = async (기대: number): Promise<number> => {
    let 지금 = -1;
    await 될때까지(
      driver,
      async () => {
        지금 = await 고정글수(회원);
        return 지금 === 기대;
      },
      10_000,
    );
    return 지금;
  };

  const 서버내글 = async (글자: string): Promise<{ visibility?: string; pinned?: boolean; muted?: boolean } | undefined> =>
    ((await 내글목록(회원)) as { content?: string; visibility?: string; pinned?: boolean; muted?: boolean }[]).find((g) => (g.content ?? '').includes(글자));
  const 공개글있나 = async (글자: string): Promise<boolean> => (await 서버내글(글자))?.visibility === 'public';
  const 고정했나 = async (글자: string): Promise<boolean> => (await 서버내글(글자))?.pinned === true;

  await test.cleanup('일반 회원이 올린 QA MDA-TP-205 글 삭제(고정 · 대화 뮤트도 같이 사라진다)', async () => {
    await 내글비우기(회원, 'QA MDA-TP-205');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 삭제글);
    await 글올리기(회원, 뮤트글);
    const 고정번호 = await 글올리기(회원, 고정글);
    await 글고정하기(회원, 고정번호);
    await 글올리기(회원, 공개글);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(UI_CARD_050, async () => {
    await test.step('내 글 [추가 옵션] 메뉴의 [대화 뮤트하기] 항목 선택', async () => {
      await verify('[프로필] 화면에 대화를 뮤트할 내 글 메뉴가 노출된다', await 내글메뉴열기(뮤트글), true, { blocker: true });
      await 메뉴.항목포함누르기('대화 뮤트하기');
      let 뮤트됨 = false;
      await 될때까지(driver, async () => (뮤트됨 = (await 서버내글(뮤트글))?.muted === true), 10_000);
      await verify('대화를 뮤트한 내 글 1건', 뮤트됨, true, { blocker: true });
    });
    await test.step('내 공개 글의 [추가 옵션] 버튼 선택', async () => {
      await verify('일반 회원의 공개 글 1건', await 공개글있나(공개글), true, { blocker: true });
      await verify('프로필에 고정한 내 글 1건', await 고정했나(고정글), true, { blocker: true });
      await verify('[프로필] 화면에 내 공개 글 메뉴가 노출된다', await 내글메뉴열기(공개글), true, { blocker: true });
      await verify('[프로필에 고정] 항목이 노출된다', await 메뉴.항목보이나('프로필에 고정'), true);
      await verify('[수정] 항목이 노출된다', await 메뉴.굴려서항목찾기('수정'), true);
      await verify('[삭제] 항목이 노출된다', await 메뉴.굴려서항목찾기('삭제'), true);
      await verify('[대화 뮤트하기] 항목이 노출된다', await 메뉴.굴려서항목찾기('대화 뮤트하기'), true);
      await 메뉴.닫기();
    });
    await test.step('고정한 내 글의 [추가 옵션] 버튼 선택', async () => {
      await 내글메뉴열기(고정글);
      await verify('[프로필에서 고정 해제] 항목이 노출된다', await 메뉴.항목보이나('프로필에서 고정 해제'), true);
      await 메뉴.닫기();
    });
    await test.step('대화를 뮤트한 내 글의 [추가 옵션] 버튼 선택', async () => {
      await 내글메뉴열기(뮤트글);
      await verify('[대화 뮤트 해제하기] 항목이 노출된다', await 메뉴.굴려서항목찾기('대화 뮤트 해제하기'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(FN_CARD_027, async () => {
    await test.step('내 공개 글 [추가 옵션] 메뉴의 [프로필에 고정] 항목 선택', async () => {
      const 고정전 = await 고정글수(회원);
      await verify('일반 회원의 공개 글 1건', await 공개글있나(공개글), true, { blocker: true });
      await verify('일반 회원 고정 글 4건 이하', 고정전 <= 4, true, { blocker: true });
      await verify('[프로필] 화면에 내 공개 글 메뉴가 노출된다', await 내글메뉴열기(공개글), true, { blocker: true });
      const 스낵바 = await 메뉴.항목누르고떠있는글읽기('프로필에 고정', '게시물이 고정되었습니다.');
      await verify('서버의 일반 회원 고정 글이 1건 늘어난다', await 고정글수바뀔때까지(고정전 + 1), 고정전 + 1);
      if (스낵바 === '') await verify.unread('"게시물이 고정되었습니다." 스낵바가 노출된다', '[프로필에 고정]을 누른 직후 스낵바가 금방 사라져 글을 못 읽었다');
      else await verify('"게시물이 고정되었습니다." 스낵바가 노출된다', 스낵바.includes('게시물이 고정되었습니다.'), true);
    });
  });

  await test.case(FN_CARD_028, async () => {
    await test.step('고정한 내 글 [추가 옵션] 메뉴의 [프로필에서 고정 해제] 항목 선택', async () => {
      const 고정전 = await 고정글수(회원);
      await verify('프로필에 고정한 내 글 1건', await 고정했나(고정글), true, { blocker: true });
      await verify('[프로필] 화면에 고정한 내 글 메뉴가 노출된다', await 내글메뉴열기(고정글), true, { blocker: true });
      await verify('고정한 내 글 메뉴에 [프로필에서 고정 해제] 항목이 표시된다', await 메뉴.항목보이나('프로필에서 고정 해제'), true, { blocker: true });
      const 스낵바 = await 메뉴.항목누르고떠있는글읽기('프로필에서 고정 해제', '게시물 고정이 해제되었습니다.');
      await verify('서버의 일반 회원 고정 글이 1건 줄어든다', await 고정글수바뀔때까지(고정전 - 1), 고정전 - 1);
      if (스낵바 === '') await verify.unread('"게시물 고정이 해제되었습니다." 스낵바가 노출된다', '[프로필에서 고정 해제]를 누른 직후 스낵바가 금방 사라져 글을 못 읽었다');
      else await verify('"게시물 고정이 해제되었습니다." 스낵바가 노출된다', 스낵바.includes('게시물 고정이 해제되었습니다.'), true);
    });
  });

  await test.case(UI_CARD_053, async () => {
    await test.step('[게시물 삭제 전 묻기] 켜고 내 공개 글 삭제 확인 창 열기', async () => {
      await verify('일반 회원의 공개 글 1건', await 공개글있나(삭제글), true, { blocker: true });
      await 동작스위치맞추기(driver, '게시물 삭제 전 묻기', true);
      const 설정 = new 설정화면(driver);
      await 설정.홈에서열기();
      await 설정.동작열기();
      await verify('[게시물 삭제 전 묻기] 켜짐', await new 동작화면(driver).스위치켜졌나('게시물 삭제 전 묻기'), true, { blocker: true });
      await 홈으로(driver);
      await verify('[프로필] 화면에 삭제할 내 글 메뉴가 노출된다', await 내글메뉴열기(삭제글), true, { blocker: true });
      await 메뉴.항목누르기('삭제');
      await verify('삭제 확인 창이 노출된다', await 메뉴.확인창떴나(), true, { blocker: true });
    });
    await test.step('삭제 확인 창의 [삭제] 버튼 선택', async () => {
      const 진행 = await 메뉴.확인누르고진행문구읽기();
      let 남은글 = -1;
      await 될때까지(
        driver,
        async () => {
          남은글 = (await 내글목록(회원)).filter((g) => (g.content ?? '').includes(삭제글)).length;
          return 남은글 === 0;
        },
        10_000,
      );
      await verify('서버에서 삭제한 내 글이 조회되지 않는다', 남은글, 0);
      if (진행 === '') await verify.unread('"삭제 중…" 진행 표시가 노출된다', '삭제 확인 창의 [삭제]를 누른 직후 진행 표시가 금방 사라져 글을 못 읽었다');
      else await verify('"삭제 중…" 진행 표시가 노출된다', 진행.includes('삭제 중'), true);
    });
  });
});
