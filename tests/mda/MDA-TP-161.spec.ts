import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지, 요소안에서밀기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 앱id } from './helpers/app.helper.js';
import {
  동작설정되돌리기,
  동작열기,
  선택창항목누르기,
  선택창항목보이나,
  설정스위치맞추기,
  창닫고탭화면으로,
} from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 동작화면 } from './pages/behavior.page.js';
import { 부스트시트 } from './pages/boost-sheet.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_BEHAVIOR_001 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-001',
  name: '[링크 열기] 값이 "앱내 브라우저"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작 설정 기본값 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_BEHAVIOR_002 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-002',
  name: '[대체 텍스트 리마인더 추가] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_003 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-003',
  name: '[아바타와 에모지의 애니메이션을 재생] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_004 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-004',
  name: '[누군가를 언팔로우할 때 묻기] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_005 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-005',
  name: '[부스트 전에 묻기] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const UI_BEHAVIOR_006 = defineCase({
  tcId: 'MDA-UI-BEHAVIOR-006',
  name: '[게시물 삭제 전 묻기] 스위치가 켜진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작 설정 기본값 상태'],
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_002 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-002',
  name: '[동작] 화면 [링크 열기]에서 [시스템 브라우저] 선택 시 [링크 열기] 값이 "시스템 브라우저"로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [동작] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_BEHAVIOR_003 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-003',
  name: '[홈] 화면 [홈] 첫 글 [부스트] 버튼 선택 시 부스트 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [부스트 전에 묻기] 켬 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-161',
  name: '동작 화면을 열어 기본값을 보고 링크 열기 · 부스트 확인 설정을 바꿔 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_BEHAVIOR_001, UI_BEHAVIOR_002, UI_BEHAVIOR_003, UI_BEHAVIOR_004, UI_BEHAVIOR_005, UI_BEHAVIOR_006, FN_BEHAVIOR_002, FN_BEHAVIOR_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 표시 = 'QA MDA-TP-161';
  const 동작 = new 동작화면(driver);
  const 홈 = new 홈화면(driver);

  await test.cleanup('[링크 열기]를 앱내 브라우저로 · [부스트 전에 묻기]를 끔으로 되돌리기 · 올린 글 삭제', async () => {
    await 동작설정되돌리기(driver);
    await 내글비우기(회원, 표시);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_BEHAVIOR_001, async () => {
    await test.step('[동작] 화면 진입', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await verify('[링크 열기] 값이 "앱내 브라우저"로 표시된다', await 동작.항목값읽기('링크 열기'), '앱내 브라우저');
    });
    await test.step('[링크 열기] 선택', async () => {
      await 동작.항목누르기('링크 열기');
      await verify('[앱내 브라우저] 선택지가 노출된다', await 선택창항목보이나(driver, '앱내 브라우저', 10_000), true);
      await verify('[시스템 브라우저] 선택지가 노출된다', await 선택창항목보이나(driver, '시스템 브라우저'), true);
      await driver.back();
    });
  });

  await test.case(UI_BEHAVIOR_002, async () => {
    await test.step('[동작] 화면 [대체 텍스트 리마인더 추가] 줄까지 스크롤', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await verify('[대체 텍스트 리마인더 추가] 스위치가 꺼진 상태로 표시된다', await 동작.스위치켜졌나('대체 텍스트 리마인더 추가'), false);
    });
  });

  await test.case(UI_BEHAVIOR_003, async () => {
    await test.step('[동작] 화면 [아바타와 에모지의 애니메이션을 재생] 줄까지 스크롤', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await verify('[아바타와 에모지의 애니메이션을 재생] 스위치가 켜진 상태로 표시된다', await 동작.스위치켜졌나('아바타와 에모지의 애니메이션을 재생'), true);
    });
  });

  await test.case(UI_BEHAVIOR_004, async () => {
    await test.step('[동작] 화면 [누군가를 언팔로우할 때 묻기] 줄까지 스크롤', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await verify('[누군가를 언팔로우할 때 묻기] 스위치가 꺼진 상태로 표시된다', await 동작.스위치켜졌나('누군가를 언팔로우할 때 묻기'), false);
    });
  });

  await test.case(UI_BEHAVIOR_005, async () => {
    await test.step('[동작] 화면 [부스트 전에 묻기] 줄까지 스크롤', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await verify('[부스트 전에 묻기] 스위치가 꺼진 상태로 표시된다', await 동작.스위치켜졌나('부스트 전에 묻기'), false);
    });
  });

  await test.case(UI_BEHAVIOR_006, async () => {
    await test.step('[동작] 화면 [게시물 삭제 전 묻기] 줄까지 스크롤', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await verify('[게시물 삭제 전 묻기] 스위치가 켜진 상태로 표시된다', await 동작.스위치켜졌나('게시물 삭제 전 묻기'), true);
    });
  });

  await test.case(FN_BEHAVIOR_002, async () => {
    await test.step('[링크 열기]에서 [시스템 브라우저] 선택', async () => {
      await 동작열기(driver);
      await verify('[동작] 화면 제목이 노출된다', await 동작.떴나(), true, { blocker: true });
      await 동작.항목누르기('링크 열기');
      await 선택창항목누르기(driver, '시스템 브라우저');
      await verify('[링크 열기] 값이 "시스템 브라우저"로 변경된다', await 동작.항목값읽기('링크 열기'), '시스템 브라우저');
    });
  });

  await test.case(FN_BEHAVIOR_003, async () => {
    await test.step('[동작] 화면 [부스트 전에 묻기] 켬', async () => {
      await 동작열기(driver);
      await 설정스위치맞추기(driver, '부스트 전에 묻기', true);
      await verify('[부스트 전에 묻기] 스위치가 켜진 상태로 표시된다', await 동작.스위치켜졌나('부스트 전에 묻기'), true, { blocker: true });
    });
    await test.step('[홈] 첫 글 [부스트] 버튼 선택', async () => {
      await 글올리기(회원, `${표시} 부스트 확인 글`);
      await 창닫고탭화면으로(driver);
      await 홈.열기();
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      if (!(await 뜰때까지(driver, 앱id('boost_btn'), 5_000))) {
        await 요소안에서밀기(driver, 앱id('refresh_layout'), '아래');
        if (!(await 뜰때까지(driver, 앱id('boost_btn'), 15_000))) throw new Error('[홈] 목록을 새로고침해도 [부스트] 버튼이 있는 글이 안 보인다');
      }
      const 첫글 = (await 홈.보이는본문들()).find((글) => 글.trim() !== '') ?? '';
      await 홈.버튼누르기(첫글.slice(0, 20), '부스트');
      await verify('부스트 시트가 노출된다', await new 부스트시트(driver).떴나(), true);
      await driver.back();
    });
  });
});
