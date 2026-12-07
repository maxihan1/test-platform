import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 시작화면열기 } from './helpers/start.helper.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_007 = defineCase({
  tcId: 'MDA-FN-START-007',
  name: '[시작] 화면 [더 알아보기] 버튼 선택 시 하단 시트에 "Mastodon에 오신 것을 환영합니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_START_004 = defineCase({
  tcId: 'MDA-UI-START-004',
  name: '소개 글에 "…규칙 및 &관리자가 있습니다." 가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면; [더 알아보기] 시트'],
  params: z.object({}),
  expected: null,
});

const UI_START_003 = defineCase({
  tcId: 'MDA-UI-START-003',
  name: '기본 서버 버튼에 "에 가입하기" 가 든 문구가 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [시작] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_START_002 = defineCase({
  tcId: 'MDA-FN-START-002',
  name: '계정 없는 상태로 Mastodon 아이콘 길게 선택 시 [새 게시물] 바로가기가 비활성화된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 기기 런처 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 런처 화면에서 Mastodon 아이콘을 찾지 못했다. 홈 키 뒤 화면을 밀어도 앱 서랍 목록이 화면 요소로 잡히지 않는다 (해 본 것: 20261205111352319-런처바로가기.json · 홈 키 뒤 밀기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-077',
  name: '시작 화면 — 더 알아보기 시트를 열고 문구와 바로가기 상태를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_007, UI_START_004, UI_START_003, FN_START_002],
});

test(procedure, async ({ driver }) => {
  const 시작 = new 시작화면(driver);

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_START_007, async () => {
    await test.step('[더 알아보기] 버튼 선택', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 글들 = await 시작.더알아보기열기();
      await verify('하단 시트에 "Mastodon에 오신 것을 환영합니다" 가 노출된다', 글들.includes('Mastodon에 오신 것을 환영합니다'), true);
      await verify('하단 시트에 "서버란 무엇인가요?" 가 노출된다', 글들.includes('서버란 무엇인가요?'), true);
    });
  });

  await test.case(UI_START_004, async () => {
    await test.step('[더 알아보기] 시트 소개 글 영역 진입', async () => {
      let 글들 = await 시작.더알아보기시트글들(3_000);
      if (글들.length === 0) 글들 = await 시작.더알아보기열기();
      await verify('[더 알아보기] 시트가 노출된다', 글들.length > 0, true, { blocker: true });
      await verify('소개 글에 "…규칙 및 &관리자가 있습니다." 가 표시된다', 글들.some((글) => 글.includes('규칙 및 &관리자가 있습니다.')), true);
    });
  });

  await test.case(UI_START_003, async () => {
    await test.step('[시작] 화면 기본 서버 버튼 영역 진입', async () => {
      if ((await 시작.더알아보기시트글들(2_000)).length > 0) await driver.back();
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      await verify('기본 서버 버튼에 "에 가입하기" 가 든 문구가 표시된다', (await 시작.기본서버버튼읽기()).includes('에 가입하기'), true);
    });
  });

  await test.case(FN_START_002, async () => {
    await test.step('계정 없는 상태로 Mastodon 아이콘 길게 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('[새 게시물] 바로가기가 비활성화된다', false, true);
    });
  });
});
