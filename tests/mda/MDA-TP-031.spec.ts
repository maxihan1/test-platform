import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 글상세오류문구읽기, 글상세에서글열기, 글주소로상세열기, 글주소만들기, 홈첫화면으로 } from './helpers/compose.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글고정하기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const FN_NETERR_001 = defineCase({
  tcId: 'MDA-FN-NETERR-001',
  name: '[알림] 화면 네트워크 끊김 구간에서 [알림] 탭 진입 시 "서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 홈 탭 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_NETERR_004 = defineCase({
  tcId: 'MDA-FN-NETERR-004',
  name: '[글 상세] 화면 삭제된 글 상세 화면 아래로 당겨 새로고침 시 "삭제되었거나 아마도 원래 존재하지 않았던 것 같습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 글 1건 상세 화면; 그 글을 두 번째 사용자가 삭제한 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_NETERR_007 = defineCase({
  tcId: 'MDA-FN-NETERR-007',
  name: '[글 상세] 화면 고정 한도를 넘겨 [추가 옵션] 메뉴의 [프로필에 고정] 선택 시 서버가 보낸 오류 메시지 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 프로필에 고정한 글 5건; 고정하지 않은 일반 회원 글 1건 상세 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_NETERR_003 = defineCase({
  tcId: 'MDA-FN-NETERR-003',
  name: '[홈] 화면 서버 오류 상태에서 홈 탭 아래로 당겨 새로고침 시 "서버와의 통신에 문제가 발생하였습니다. 회원님의 잘못은 아닐 것입니다. 재시도해주시겠어요?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 홈 탭 화면; 서버가 5xx 로 응답하는 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 앱이 받는 응답을 5xx 로 변경할 길이 없다. 통신 끊김만 만들 수 있다 (해 본 것: 20261205104516131-통신끊김새로고침.json · 통신 끊고 새로고침 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-031',
  name: '통신 오류 — 통신이 끊기거나 글이 사라지거나 서버가 오류를 보낼 때 나오는 안내를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_NETERR_001, FN_NETERR_004, FN_NETERR_007, FN_NETERR_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 두번째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 알림 = new 알림화면(driver);
  const 상세 = new 글상세화면(driver);
  const 메뉴 = new 글메뉴(driver);

  await test.cleanup('올린 글 · 답글 삭제(고정도 같이 풀린다)', async () => {
    await 내글비우기(두번째, 'QA MDA-TP-031');
    await 내글비우기(회원, 'QA MDA-TP-031');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_NETERR_001, async () => {
    await test.step('네트워크 끊김 구간에서 [알림] 탭 진입', async () => {
      await 홈첫화면으로(driver);
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 홈.탭.누르기('알림');
        await verify('"서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?" 문구가 노출된다', await 알림.오류문구읽기(), '서버에 도달할 수 없습니다. 연결을 확인하고 재시도해주시겠어요?');
      });
    });
  });

  await test.case(FN_NETERR_004, async () => {
    await test.step('두 번째 사용자 답글 상세 화면 진입', async () => {
      const 원글번호 = await 글올리기(회원, 'QA MDA-TP-031 원글');
      await 글올리기(두번째, 'QA MDA-TP-031 사라질 답글', { 답글대상: 원글번호 });
      await 홈.뒤로가며첫화면으로();
      await 홈.당겨서새로고침();
      await 홈.본문누르기('QA MDA-TP-031 원글');
      await 글상세에서글열기(driver, 'QA MDA-TP-031 사라질 답글');
    });
    await test.step('삭제된 글 상세 화면 아래로 당겨 새로고침', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 내글비우기(두번째, 'QA MDA-TP-031');
      await 상세.당겨새로고침();
      await verify('"삭제되었거나 아마도 원래 존재하지 않았던 것 같습니다." 문구가 노출된다', await 글상세오류문구읽기(driver), '삭제되었거나 아마도 원래 존재하지 않았던 것 같습니다.');
    });
  });

  await test.case(FN_NETERR_007, async () => {
    await test.step('내 글 5건 프로필에 고정', async () => {
      const 번호들: string[] = [];
      for (let 번 = 1; 번 <= 6; 번 += 1) 번호들.push(await 글올리기(회원, `QA MDA-TP-031 고정 ${String(번)}번 글`));
      for (const 번호 of 번호들.slice(0, 5)) await 글고정하기(회원, 번호);
      await 홈.뒤로가며첫화면으로();
      await 글주소로상세열기(driver, 글주소만들기(사용자명(회원.아이디), 번호들[5] ?? ''));
    });
    await test.step('고정 한도를 넘겨 [추가 옵션] 메뉴의 [프로필에 고정] 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.추가옵션누르기('QA MDA-TP-031 고정 6번 글');
      await 상세.메뉴항목누르기('프로필에 고정');
      await verify('서버가 보낸 오류 메시지 토스트가 노출된다', (await 메뉴.토스트읽기()).length > 0, true);
    });
  });

  await test.case(FN_NETERR_003, async () => {
    await test.step('서버 오류 상태에서 홈 탭 아래로 당겨 새로고침', async () => {
      await 홈첫화면으로(driver);
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      await verify('"서버와의 통신에 문제가 발생하였습니다. 회원님의 잘못은 아닐 것입니다. 재시도해주시겠어요?" 문구가 노출된다', await 홈.오류문구읽기(), '서버와의 통신에 문제가 발생하였습니다. 회원님의 잘못은 아닐 것입니다. 재시도해주시겠어요?');
    });
  });
});
