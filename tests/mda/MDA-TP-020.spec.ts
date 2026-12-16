import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 내글상세열기, 하단탭보일때까지뒤로 } from './helpers/compose.helper.js';
import { 시트저장두번누르기, 알림글읽기 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 공개범위시트 } from './pages/visibility-sheet.page.js';

const 표시 = 'QA MDA-TP-020';

const FN_THREAD_005 = defineCase({
  tcId: 'MDA-FN-THREAD-005',
  name: '[인용 가능한 사용자 변경] 시트 내 글 [추가 옵션] 메뉴의 [인용 가능한 사용자 변경]에서 "본인만" 선택 후 [저장] 버튼 선택 시 다시 진입한 [인용 가능한 사용자 변경]에 "본인만"이 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 공개 글 1건; 내 글 상세 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_THREAD_006 = defineCase({
  tcId: 'MDA-FN-THREAD-006',
  name: '[인용 가능한 사용자 변경] 시트 [저장] 버튼 빠르게 두 번 선택 시 다시 진입한 [인용 가능한 사용자 변경]에 "팔로워만"이 선택 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 공개 글 1건; [인용 가능한 사용자 변경]에서 "팔로워만" 선택 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_007 = defineCase({
  tcId: 'MDA-FN-THREAD-007',
  name: '[인용 가능한 사용자 변경] 시트 네트워크 끊김 구간에서 [저장] 버튼 선택 시 통신 오류 안내가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 공개 글 1건; [인용 가능한 사용자 변경]에서 "모든 사용자" 선택 상태'],
  techniques: ['오류 추정'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-020',
  name: '인용 정책 — 게시한 내 글의 인용 가능한 사용자를 바꿔 저장한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_THREAD_005, FN_THREAD_006, FN_THREAD_007],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 상세 = new 글상세화면(driver);
  const 시트 = new 공개범위시트(driver);
  const 인용시트열기 = async (글자: string): Promise<void> => {
    await 상세.추가옵션누르기(글자);
    await 상세.메뉴항목누르기('인용 가능한 사용자 변경');
    if (!(await 시트.떴나())) throw new Error(`"${글자}" 글의 [인용 가능한 사용자 변경] 시트가 안 떴다`);
  };

  await test.cleanup('"QA MDA-TP-020" 표시가 든 올린 글 삭제', async () => {
    await 내글비우기(회원, 표시);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_THREAD_005, async () => {
    await test.step('공개 글 1건을 올리고 내 글 상세 화면 진입', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글올리기(회원, `본인만 인용 ${표시}`);
      await 내글상세열기(driver, '본인만 인용');
    });
    await test.step('내 글 [추가 옵션] 메뉴의 [인용 가능한 사용자 변경]에서 "본인만" 선택 후 [저장] 버튼 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 인용시트열기('본인만 인용');
      await 시트.인용범위고르기('본인만');
      await 시트.저장누르기();
      await 인용시트열기('본인만 인용');
      await verify('다시 진입한 [인용 가능한 사용자 변경]에 "본인만"이 선택 상태로 표시된다', await 시트.인용범위읽기(), '본인만');
      await 시트.취소누르기();
    });
  });

  await test.case(FN_THREAD_006, async () => {
    await test.step('[인용 가능한 사용자 변경]에서 "팔로워만" 선택', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글올리기(회원, `팔로워만 인용 ${표시}`);
      await 내글상세열기(driver, '팔로워만 인용');
      await 인용시트열기('팔로워만 인용');
      await 시트.인용범위고르기('팔로워만');
    });
    await test.step('[인용 가능한 사용자 변경] [저장] 버튼 빠르게 두 번 선택', async () => {
      await verify('[인용 가능한 사용자 변경] 시트가 노출된다', await 시트.떴나(), true, { blocker: true });
      await 시트저장두번누르기(driver);
      await 상세.떴나();
      await 인용시트열기('팔로워만 인용');
      await verify('다시 진입한 [인용 가능한 사용자 변경]에 "팔로워만"이 선택 상태로 표시된다', await 시트.인용범위읽기(), '팔로워만');
      await 시트.취소누르기();
    });
  });

  await test.case(FN_THREAD_007, async () => {
    await test.step('인용 범위를 바꿔 둔 글의 [인용 가능한 사용자 변경]에서 "모든 사용자" 선택', async () => {
      await 하단탭보일때까지뒤로(driver);
      await 글올리기(회원, `모든 사용자 인용 ${표시}`);
      await 내글상세열기(driver, '모든 사용자 인용');
      await 인용시트열기('모든 사용자 인용');
      await 시트.인용범위고르기('본인만');
      await 시트.저장누르기();
      await 인용시트열기('모든 사용자 인용');
      await 시트.인용범위고르기('모든 사용자');
    });
    await test.step('네트워크 끊김 구간에서 [인용 가능한 사용자 변경] [저장] 버튼 선택', async () => {
      await verify('[인용 가능한 사용자 변경] 시트가 노출된다', await 시트.떴나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 시트.저장누르기();
        await verify('통신 오류 안내가 노출된다', (await 알림글읽기(driver)) !== '', true);
      });
    });
  });
});
