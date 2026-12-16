import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정줄, 누르기 } from './helpers/app.helper.js';
import { 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정전환시트 } from './pages/account-switcher.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 시작화면 } from './pages/start.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_MULTI_004 = defineCase({
  tcId: 'MDA-UI-MULTI-004',
  name: '하단 [프로필] 탭 아바타가 qa_user1 아바타로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_MULTI_001 = defineCase({
  tcId: 'MDA-UI-MULTI-001',
  name: '계정 전환 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({}),
  expected: null,
});

const UI_MULTI_002 = defineCase({
  tcId: 'MDA-UI-MULTI-002',
  name: '시작 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 계정 전환 시트'],
  params: z.object({}),
  expected: null,
});

const UI_MULTI_003 = defineCase({
  tcId: 'MDA-UI-MULTI-003',
  name: '"모든 계정에서 로그아웃하시겠습니까?" 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 계정 전환 시트'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-174',
  name: '계정 전환 시트를 열어 계정 줄과 하단 탭 아바타를 보고 계정 추가 · 모두 로그아웃 확인을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_MULTI_004, UI_MULTI_001, UI_MULTI_002, UI_MULTI_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 전환 = new 계정전환시트(driver);
  const 메뉴 = new 글메뉴(driver);

  const 시트열기 = async (): Promise<void> => {
    await 탭줄로돌아가기(driver);
    await 전환.프로필탭에서열기();
  };

  await test.cleanup('치울 것 없음 — 계정 추가 · 모두 로그아웃은 확인 전에 돌아온다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_MULTI_004, async () => {
    await test.step('[홈] 화면 진입', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await verify('하단 [프로필] 탭 아바타가 qa_user1 아바타로 표시된다', await 홈.프로필탭아바타보이나(), true);
    });
  });

  await test.case(UI_MULTI_001, async () => {
    await test.step('하단 [프로필] 탭 계정 전환 화살표 선택', async () => {
      await 시트열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await verify('계정 전환 시트가 노출된다', (await 전환.사용자명들()).length > 0, true);
      await verify('qa_user1 줄에 아바타가 노출된다', (await 전환.아바타수()) > 0, true);
      await verify('qa_user1 줄에 표시 이름이 노출된다', (await 전환.이름들()).some((이름) => 이름.trim() !== ''), true);
      await verify('qa_user1 줄에 "@qa_user1@mastodon.maxihan.com"이 노출된다', (await 전환.사용자명들()).includes(계정줄(회원.아이디)), true);
      await verify('qa_user1 줄에 체크 표시가 노출된다', await 전환.선택표시됐나(0), true);
      await driver.back();
    });
  });

  await test.case(UI_MULTI_002, async () => {
    await test.step('계정 전환 시트 [계정 추가] 선택', async () => {
      await 시트열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await 누르기(driver, 계정전환시트.계정추가, 10_000);
      await verify('시작 화면으로 이동한다', await new 시작화면(driver).떴나(30_000), true);
      await 탭줄로돌아가기(driver);
    });
  });

  await test.case(UI_MULTI_003, async () => {
    await test.step('계정 전환 시트 [모든 계정 로그아웃하기] 선택', async () => {
      await 시트열기();
      await verify('[계정 전환 시트] 화면이 노출된다', await 전환.떴나(), true, { blocker: true });
      await 전환.모두로그아웃누르기();
      const 창글 = `${await 메뉴.확인창제목읽기()} ${await 메뉴.확인창문구읽기()}`;
      await verify('"모든 계정에서 로그아웃하시겠습니까?" 확인 팝업이 노출된다', 창글.includes('모든 계정에서 로그아웃하시겠습니까?'), true);
      const 버튼들 = await 메뉴.확인창버튼글자들();
      await verify('[로그아웃] 버튼이 노출된다', 버튼들.includes('로그아웃'), true);
      await verify('[취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
      await 메뉴.확인창취소누르기();
    });
  });
});
