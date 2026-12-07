import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 빈틈줄보이나 } from './helpers/onboarding.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 뜨는메뉴항목누르기 } from './helpers/profile.helper.js';
import { 홈피드로돌아가기 } from './helpers/signup.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_HOME_017 = defineCase({
  tcId: 'MDA-FN-HOME-017',
  name: '[홈] 화면 글 34개 상태에서 [Make a gap] 선택 시 "Too few posts. Load at least 35" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈에 글 34개 불러온 상태'],
  techniques: ['경계값 분석'],
  held: '보류 — 불러온 글 수 34개 · 35개 — 홈에 불러온 글 수를 한 개 단위로 맞출 방법이 없다 (해 본 것: 20261205104443663-홈글수.json · 홈 목록 밀기 4번)',
  params: z.object({}),
  expected: null,
});

const FN_HOME_018 = defineCase({
  tcId: 'MDA-FN-HOME-018',
  name: '[홈] 화면 글 35개 상태에서 [Make a gap] 선택 시 홈 목록에 빈틈 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈에 글 35개 불러온 상태'],
  techniques: ['경계값 분석'],
  held: '보류 — 불러온 글 수 34개 · 35개 — 홈에 불러온 글 수를 한 개 단위로 맞출 방법이 없다 (해 본 것: 20261205104443663-홈글수.json · 홈 목록 밀기 4번)',
  params: z.object({}),
  expected: null,
});

const FN_HOME_016 = defineCase({
  tcId: 'MDA-FN-HOME-016',
  name: '[홈] 화면 글 35개 이상 불러온 상태에서 홈 상단 더보기의 [Make a gap] 선택 시 홈 목록에 빈틈 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈에 글 35개 이상 불러온 상태'],
  held: '보류 — 일반 회원 2 계정으로만 Fail(홈 목록이 10초 안에 안 뜬다) — 그 계정의 홈 타임라인이 비어 있고 원래 계정으로는 Pass (해 본 것: 20261206035814139-홈-굴리기-카페글.json · 홈 12번 밀고 돌아오기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_HOME_014 = defineCase({
  tcId: 'MDA-FN-HOME-014',
  name: '[홈] 화면 홈 목록을 아래로 스크롤해 빈틈 줄 노출 시 빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈에 빈틈 줄 1개 있는 상태'],
  held: '보류 — 일반 회원 2 계정으로만 Fail(홈 목록이 10초 안에 안 뜬다) — 그 계정의 홈 타임라인이 비어 있다 (해 본 것: 20261206035814139-홈-굴리기-카페글.json · 홈 12번 밀고 돌아오기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_HOME_015 = defineCase({
  tcId: 'MDA-FN-HOME-015',
  name: '[홈] 화면 홈 목록을 위로 스크롤해 빈틈 줄 노출 시 빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면; 홈에 빈틈 줄 1개 있는 상태'],
  held: '보류 — 일반 회원 2 계정으로만 Fail(홈 목록이 10초 안에 안 뜬다) — 그 계정의 홈 타임라인이 비어 있다 (해 본 것: 20261206035814139-홈-굴리기-카페글.json · 홈 12번 밀고 돌아오기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-108',
  name: '홈 더보기 Make a gap 으로 빈틈 줄을 만들고 문구를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_014, FN_HOME_015, FN_HOME_016, FN_HOME_017, FN_HOME_018],
});

test(procedure, async ({ driver }) => {
  const 홈 = new 홈화면(driver);

  await test.cleanup('치울 것 없음 — 빈틈 줄은 앱 화면에만 생긴다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  const 빈틈문구들 = ['위에서 놓친 게시물 불러오기', '아래에서 놓친 게시물 불러오기'];

  await test.case(FN_HOME_014, async () => {
    await test.step('홈 목록을 아래로 스크롤해 빈틈 줄 노출', async () => {
      await verify('홈 목록에 빈틈 줄이 있다', await 홈.빈틈줄찾기('아래'), true, { blocker: true });
      await verify(
        '빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다',
        빈틈문구들.includes(await 홈.빈틈줄읽기()),
        true,
      );
    });
  });

  await test.case(FN_HOME_015, async () => {
    await test.step('홈 목록을 위로 스크롤해 빈틈 줄 노출', async () => {
      await 홈.아래로굴리기();
      await 홈.아래로굴리기();
      await verify('홈 목록에 빈틈 줄이 있다', await 홈.빈틈줄찾기('위'), true, { blocker: true });
      await verify(
        '빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다',
        빈틈문구들.includes(await 홈.빈틈줄읽기()),
        true,
      );
    });
  });

  await test.case(FN_HOME_016, async () => {
    await test.step('홈 목록을 아래로 굴려 글 35개 이상 불러오기', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      for (let 번 = 0; 번 < 12; 번 += 1) await 홈.아래로굴리기();
      await 홈피드로돌아가기(driver);
    });
    await test.step('홈 상단 더보기의 [Make a gap] 선택', async () => {
      await 홈.옵션더보기누르기();
      await 뜨는메뉴항목누르기(driver, 'Make a gap');
      await verify('홈 목록에 빈틈 줄이 노출된다', await 빈틈줄보이나(driver), true);
    });
  });

  await test.case(FN_HOME_017, async () => {
    await test.step('글 34개 상태에서 [Make a gap] 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.옵션더보기누르기();
      await 뜨는메뉴항목누르기(driver, 'Make a gap');
      await verify('"Too few posts. Load at least 35" 토스트가 노출된다', await 홈.토스트읽기(), 'Too few posts. Load at least 35');
    });
  });

  await test.case(FN_HOME_018, async () => {
    await test.step('글 35개 상태에서 [Make a gap] 선택', async () => {
      await 홈피드로돌아가기(driver);
      await verify('[홈] 화면 글쓰기 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.옵션더보기누르기();
      await 뜨는메뉴항목누르기(driver, 'Make a gap');
      await verify('홈 목록에 빈틈 줄이 노출된다', await 빈틈줄보이나(driver), true);
    });
  });
});
