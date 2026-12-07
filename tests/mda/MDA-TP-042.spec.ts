import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 동작스위치맞추기, 목록에글자보일때까지, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_036 = defineCase({
  tcId: 'MDA-UI-CARD-036',
  name: '"삭제 중…" 진행 표시가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원의 공개 글 1건; [게시물 삭제 전 묻기] 켜짐'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("삭제 중…" 진행 표시가 노출된다) (해 본 것: 20261206031643063-글-메뉴-삭제-신고-차단-1.json · 내 글 삭제 확인 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_CARD_018 = defineCase({
  tcId: 'MDA-FN-CARD-018',
  name: '[프로필] 화면 묻기 꺼짐 상태에서 내 글 [추가 옵션] 메뉴의 [삭제] 항목 선택 시 삭제 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원의 공개 글 1건; [게시물 삭제 전 묻기] 꺼짐'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-042',
  name: '내 글을 지우며 진행 표시를 보고 게시물 삭제 전 묻기를 끈 채 바로 지운다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_CARD_018, UI_CARD_036],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 첫글 = 'QA MDA-TP-042 확인 후 삭제';
  const 둘째글 = 'QA MDA-TP-042 바로 삭제';

  const 내글메뉴열기 = async (글자: string): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    await 목록에글자보일때까지(driver, 글자, () => 프로필.당겨새로고침());
    await 홈.추가옵션누르기(글자);
  };

  await test.cleanup('일반 회원이 올린 QA MDA-TP-042 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-042');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 첫글);
    await 글올리기(회원, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(FN_CARD_018, async () => {
    await test.step('묻기 꺼짐 상태에서 내 글 [추가 옵션] 메뉴의 [삭제] 항목 선택', async () => {
      await 동작스위치맞추기(driver, '게시물 삭제 전 묻기', false);
      await 내글메뉴열기(둘째글);
      await verify('[프로필] 화면에 내 글 메뉴가 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목누르기('삭제');
      await verify('삭제 확인 창이 노출되지 않는다', await 메뉴.확인창떴나(3_000), false);
      await 프로필.당겨새로고침();
      await verify('삭제한 글이 [프로필] 목록에 표시되지 않는다', await 목록에글자보일때까지(driver, 둘째글, () => 프로필.당겨새로고침(), 6_000), false);
      await 동작스위치맞추기(driver, '게시물 삭제 전 묻기', true);
    });
  });

  await test.case(UI_CARD_036, async () => {
    await test.step('삭제 확인 창의 [삭제] 버튼 선택', async () => {
      await 동작스위치맞추기(driver, '게시물 삭제 전 묻기', true);
      await 내글메뉴열기(첫글);
      await verify('[프로필] 화면에 내 글 메뉴가 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목누르기('삭제');
      const 진행 = await 메뉴.확인누르고진행문구읽기();
      await verify('"삭제 중…" 진행 표시가 노출된다', 진행, '삭제 중…');
    });
  });
});
