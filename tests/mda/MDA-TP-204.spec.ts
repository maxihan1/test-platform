import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 뮤트하기, 사람최근글, 차단하기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 언어글찾기 } from './helpers/poll.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 사람프로필로, 첫글메뉴열기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_049 = defineCase({
  tcId: 'MDA-UI-CARD-049',
  name: '더보기 메뉴에 번역 항목이 노출된다',
  platforms: ['android'],
  precondition: ['시드 minjun_dev 의 영어 공개 글', '기기 언어 한국어'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_CARD_052 = defineCase({
  tcId: 'MDA-UI-CARD-052',
  name: 'daily_woo 글 메뉴에 "팔로우 해제" 항목이 노출된다',
  platforms: ['android'],
  precondition: [
    '일반 회원이 팔로우하는 시드 daily_woo 의 글',
    '일반 회원이 팔로우하지 않는 시드 fan_ryu 의 글',
    '일반 회원이 뮤트한 시드 noisy_cho 의 글',
    '일반 회원이 차단한 시드 troll_kim 의 글',
  ],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-204',
  name: '남의 글 더보기 메뉴에서 번역 항목과 팔로우한 계정 글의 메뉴 항목을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_049, UI_CARD_052],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);

  const 글있나 = async (사용자명: string, 번호?: string): Promise<boolean> =>
    ((await 사람최근글(회원, 사용자명)) as { id: string; visibility?: string }[]).some((g) => 번호 === undefined || (g.id === 번호 && g.visibility === 'public'));
  const 첫글메뉴항목들 = async (사용자명: string, 이동 = true): Promise<string[]> => {
    if (이동) await 사람프로필로(driver, 사용자명);
    await 첫글메뉴열기(driver);
    const 앞 = await 메뉴.항목글자들();
    await 메뉴.굴려서항목찾기('신고');
    return [...앞, ...(await 메뉴.항목글자들())];
  };

  await test.cleanup('치울 것 없음 — 메뉴를 열어 보기만 한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(UI_CARD_049, async () => {
    await test.step('시드 minjun_dev 영어 글의 [추가 옵션] 버튼 선택', async () => {
      const 영어글 = await 언어글찾기(회원, 'minjun_dev', 'en');
      await verify('시드 minjun_dev 의 영어 공개 글', await 글있나('minjun_dev', 영어글.번호), true, { blocker: true });
      await verify('기기 언어 한국어', await 홈.탭.보이나('홈'), true, { blocker: true });
      await 글주소로상세열기(driver, 글주소만들기('minjun_dev', 영어글.번호));
      await verify('[글 상세] 화면에 minjun_dev 영어 글이 표시된다', await 홈.글보이나(영어글.앞글자), true, { blocker: true });
      await 홈.추가옵션누르기(영어글.앞글자);
      await verify('더보기 메뉴에 번역 항목이 노출된다', await 메뉴.굴려서항목찾기('번역'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_052, async () => {
    await test.step('시드 daily_woo 글 [추가 옵션] 메뉴 아래로 스크롤', async () => {
      await 팔로우하기(회원, 'daily_woo');
      await verify('일반 회원이 팔로우하는 시드 daily_woo 의 글', await 글있나('daily_woo'), true, { blocker: true });
      await 팔로우하기(회원, 'fan_ryu', false);
      await verify('일반 회원이 팔로우하지 않는 시드 fan_ryu 의 글', await 글있나('fan_ryu'), true, { blocker: true });
      await 뮤트하기(회원, 'noisy_cho');
      await verify('일반 회원이 뮤트한 시드 noisy_cho 의 글', await 글있나('noisy_cho'), true, { blocker: true });
      await 차단하기(회원, 'troll_kim');
      await verify('일반 회원이 차단한 시드 troll_kim 의 글', await 글있나('troll_kim'), true, { blocker: true });
      await 사람프로필로(driver, 'daily_woo');
      await verify('[프로필] 화면에 daily_woo 프로필 머리가 표시된다', await 프로필.떴나(), true, { blocker: true });
      const 항목들 = await 첫글메뉴항목들('daily_woo', false);
      await verify('daily_woo 글 메뉴에 "팔로우 해제" 항목이 노출된다', 항목들.some((글) => 글.endsWith('팔로우 해제')), true);
      await verify('"뮤트" 항목이 노출된다', 항목들.some((글) => 글.endsWith(' 뮤트')), true);
      await verify('"차단" 항목이 노출된다', 항목들.some((글) => 글.endsWith(' 차단')), true);
      await verify('"신고" 항목이 노출된다', 항목들.some((글) => 글.endsWith(' 신고')), true);
      await 메뉴.닫기();
    });
    await test.step('시드 fan_ryu 글의 [추가 옵션] 버튼 선택', async () => {
      const 항목들 = await 첫글메뉴항목들('fan_ryu');
      await verify('"팔로우" 항목이 노출된다', 항목들.some((글) => 글.endsWith(' 팔로우')), true);
      await 메뉴.닫기();
    });
    await test.step('시드 noisy_cho 프로필 글의 [추가 옵션] 버튼 선택', async () => {
      const 항목들 = await 첫글메뉴항목들('noisy_cho');
      await verify('"뮤트 해제" 항목이 노출된다', 항목들.some((글) => 글.endsWith('뮤트 해제')), true);
      await 메뉴.닫기();
    });
    await test.step('시드 troll_kim 프로필 글의 [추가 옵션] 버튼 선택', async () => {
      const 항목들 = await 첫글메뉴항목들('troll_kim');
      await verify('"차단 해제" 항목이 노출된다', 항목들.some((글) => 글.endsWith('차단 해제')), true);
      await 메뉴.닫기();
    });
  });
});
