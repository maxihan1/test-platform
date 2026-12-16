import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  게시물수될때까지,
  남의프로필열기,
  탭화면으로,
  팔로워수될때까지,
  프로필메뉴항목있으면누르기,
  확인창있으면누르기,
} from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글목록, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 서버게시물수 } from './helpers/list-filter.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const 표시 = 'QA MDA-TP-139';

const FN_PROFILE_015 = defineCase({
  tcId: 'MDA-FN-PROFILE-015',
  name: '[홈] 화면 하단 [프로필] 탭 선택 시 [게시물] 수가 서버 계정 API 의 게시물 수와 같게 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_PROFILE_016 = defineCase({
  tcId: 'MDA-FN-PROFILE-016',
  name: '[내 프로필] 화면 본문 "QA 프로필 글" 게시 시 내 프로필 [게시물] 수가 게시 전보다 1 크게 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 내 프로필 [게시물] 수 기록 상태'],
  params: z.object({
    본문: z.string().min(1).max(480).describe('올릴 글 — "QA 프로필 글"로 시작하고 "QA MDA-TP-139"가 든 480자까지').default('QA 프로필 글 QA MDA-TP-139'),
  }),
  expected: null,
});

const FN_PROFILE_017 = defineCase({
  tcId: 'MDA-FN-PROFILE-017',
  name: '[내 프로필] 화면 "QA 프로필 글" [삭제] 선택 후 확인 시 내 프로필 [게시물] 수가 삭제 전보다 1 작게 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 글 "QA 프로필 글" 1건'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_012 = defineCase({
  tcId: 'MDA-FN-PROFILE-012',
  name: '[남의 프로필] 화면 dn_len21 프로필 [차단 해제] 버튼 선택 시 [차단됨] 배지가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 dn_len21 차단 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_013 = defineCase({
  tcId: 'MDA-FN-PROFILE-013',
  name: '[남의 프로필] 화면 mute_jang 프로필 동작 버튼 선택 시 [Muted] 배지가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 mute_jang 팔로우 상태; 일반 회원이 시드 mute_jang 뮤트 상태'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_018 = defineCase({
  tcId: 'MDA-FN-PROFILE-018',
  name: '[남의 프로필] 화면 dn_len21 프로필 [팔로우] 버튼 선택 후 아래로 당겨 새로고침 시 [Followers] 숫자가 팔로우 전보다 1 크게 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원과 시드 dn_len21 사이 팔로우 관계 없음'],
  params: z.object({}),
  expected: null,
});

const FN_PROFILE_019 = defineCase({
  tcId: 'MDA-FN-PROFILE-019',
  name: '[남의 프로필] 화면 dn_len21 프로필 [팔로우 해제] 버튼 선택 후 아래로 당겨 새로고침 시 [Followers] 숫자가 해제 전보다 1 작게 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 dn_len21 팔로우 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-139',
  name: '내 글을 올리고 지우며 게시물 수를 보고, 차단 · 뮤트 · 팔로우를 바꿔 프로필 숫자와 배지를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PROFILE_015, FN_PROFILE_016, FN_PROFILE_017, FN_PROFILE_012, FN_PROFILE_013, FN_PROFILE_018, FN_PROFILE_019],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 홈 = new 홈화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 메뉴 = new 글메뉴(driver);

  await test.cleanup('올린 글 삭제 · dn_len21 팔로우와 차단 풀기 · mute_jang 뮤트 풀기', async () => {
    await 내글비우기(회원, 표시);
    await 팔로우하기(회원, 'dn_len21', false);
    await 팔로우하기(회원, 'mute_jang');
    await 프로필메뉴항목있으면누르기(driver, 'dn_len21', 'Unblock account');
    await 프로필메뉴항목있으면누르기(driver, 'mute_jang', 'Unmute account');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PROFILE_015, async () => {
    await test.step('하단 [프로필] 탭 선택', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await verify('[내 프로필] 화면이 노출된다', await 프로필.숫자칸보이나('게시물'), true, { blocker: true });
      const 서버수 = await 서버게시물수(회원);
      await verify('서버 계정 API 의 게시물 수가 0 이상으로 응답된다', 서버수 >= 0, true, { blocker: true });
      await verify('[게시물] 수가 서버 계정 API 의 게시물 수와 같게 표시된다', await 게시물수될때까지(driver, 서버수), 서버수);
    });
  });

  await test.case(FN_PROFILE_016, async ({ params: 입력 }) => {
    let 이전 = 0;
    await test.step('내 프로필 [게시물] 수 기록', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await verify('[내 프로필] 화면이 노출된다', await 프로필.숫자칸보이나('게시물'), true, { blocker: true });
      이전 = await 프로필.게시물수읽기();
    });
    await test.step('본문 "QA 프로필 글" 게시', async () => {
      await 프로필.탭바.누르기('홈');
      await 글쓰기.홈에서열기();
      await 글쓰기.본문넣기(입력.본문);
      await 글쓰기.게시누르기();
      await 홈.떴나();
      await 프로필.내프로필열기();
      await verify('내 프로필 [게시물] 수가 게시 전보다 1 크게 표시된다', await 게시물수될때까지(driver, 이전 + 1), 이전 + 1);
    });
  });

  await test.case(FN_PROFILE_017, async () => {
    let 이전 = 0;
    await test.step('"QA 프로필 글" 1건 준비', async () => {
      const 있음 = (await 내글목록(회원)).some((g) => (g.content ?? '').includes(표시));
      if (!있음) await 글올리기(회원, `QA 프로필 글 ${표시}`);
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await 프로필.당겨새로고침();
      await verify('[내 프로필] 화면이 노출된다', await 프로필.숫자칸보이나('게시물'), true, { blocker: true });
      이전 = await 프로필.게시물수읽기();
    });
    await test.step('"QA 프로필 글" [삭제] 선택 후 확인', async () => {
      await 홈.추가옵션누르기(표시);
      await 메뉴.항목누르기('삭제');
      await 메뉴.확인창확인누르기();
    });
    await test.step('내 프로필 화면 아래로 당겨 새로고침', async () => {
      await verify('내 프로필 [게시물] 수가 삭제 전보다 1 작게 표시된다', await 게시물수될때까지(driver, 이전 - 1), 이전 - 1);
    });
  });

  await test.case(FN_PROFILE_012, async () => {
    await test.step('dn_len21 차단 상태로 맞추기', async () => {
      await 팔로우하기(회원, 'dn_len21', false);
      await 프로필메뉴항목있으면누르기(driver, 'dn_len21', 'Block account');
      await 남의프로필열기(driver, 'dn_len21');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('dn_len21 프로필에 [차단됨] 배지가 노출된다', await 프로필.머리에글자보이나('차단됨', 10_000), true, { blocker: true });
    });
    await test.step('dn_len21 프로필 [차단 해제] 버튼 선택', async () => {
      const 이전 = await 프로필.동작버튼글읽기();
      await 프로필.동작버튼누르기();
      await 확인창있으면누르기(driver, 3_000);
      const 바뀐글 = await 프로필.동작버튼글바뀔때까지(이전);
      await verify('[차단됨] 배지가 노출되지 않는다', await 프로필.머리에글자보이나('차단됨', 0), false);
      await verify('동작 버튼이 [팔로우]로 변경된다', 바뀐글, '팔로우');
    });
  });

  await test.case(FN_PROFILE_013, async () => {
    await test.step('mute_jang 뮤트 상태로 맞추기', async () => {
      await 팔로우하기(회원, 'mute_jang');
      await 프로필메뉴항목있으면누르기(driver, 'mute_jang', 'Mute account');
      await 남의프로필열기(driver, 'mute_jang');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('mute_jang 프로필에 [Muted] 배지가 노출된다', await 프로필.머리에글자보이나('Muted', 10_000), true, { blocker: true });
    });
    await test.step('mute_jang 프로필 동작 버튼 선택', async () => {
      const 이전 = await 프로필.동작버튼글읽기();
      await 프로필.동작버튼누르기();
      await 확인창있으면누르기(driver, 3_000);
      await 프로필.동작버튼글바뀔때까지(이전);
      await verify('[Muted] 배지가 노출되지 않는다', await 프로필.머리에글자보이나('Muted', 0), false);
    });
  });

  await test.case(FN_PROFILE_018, async () => {
    let 이전 = 0;
    await test.step('dn_len21 팔로우 관계 없음 상태로 맞추기', async () => {
      await 팔로우하기(회원, 'dn_len21', false);
      await 남의프로필열기(driver, 'dn_len21');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('dn_len21 프로필 동작 버튼이 [팔로우]로 표시된다', await 프로필.동작버튼글읽기(), '팔로우', { blocker: true });
      이전 = await 프로필.팔로워수읽기();
    });
    await test.step('dn_len21 프로필 [팔로우] 버튼 선택 후 아래로 당겨 새로고침', async () => {
      await 프로필.동작버튼누르기();
      await 프로필.동작버튼글바뀔때까지('팔로우');
      await verify('[Followers] 숫자가 팔로우 전보다 1 크게 표시된다', await 팔로워수될때까지(driver, 이전 + 1), 이전 + 1);
    });
  });

  await test.case(FN_PROFILE_019, async () => {
    let 이전 = 0;
    await test.step('dn_len21 팔로우 상태로 맞추기', async () => {
      await 팔로우하기(회원, 'dn_len21');
      await 남의프로필열기(driver, 'dn_len21');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('dn_len21 프로필 동작 버튼이 [팔로우 해제]로 표시된다', await 프로필.동작버튼글읽기(), '팔로우 해제', { blocker: true });
      이전 = await 프로필.팔로워수읽기();
    });
    await test.step('dn_len21 프로필 [팔로우 해제] 버튼 선택 후 아래로 당겨 새로고침', async () => {
      await 프로필.동작버튼누르기();
      await 확인창있으면누르기(driver, 3_000);
      await 프로필.동작버튼글바뀔때까지('팔로우 해제');
      await verify('[Followers] 숫자가 해제 전보다 1 작게 표시된다', await 팔로워수될때까지(driver, 이전 - 1), 이전 - 1);
    });
  });
});
