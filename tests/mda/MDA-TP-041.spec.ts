import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사람프로필로, 첫글메뉴열기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_032 = defineCase({
  tcId: 'MDA-UI-CARD-032',
  name: '[목록에서 추가 또는 제거] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 시드 daily_woo 의 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_CARD_016 = defineCase({
  tcId: 'MDA-FN-CARD-016',
  name: '[더보기 메뉴] 화면 시드 dn_len20 글의 [추가 옵션] 버튼 선택 시 메뉴 항목의 이름이 20자 그대로 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 표시 이름 20자인 시드 dn_len20 의 글'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_017 = defineCase({
  tcId: 'MDA-FN-CARD-017',
  name: '[더보기 메뉴] 화면 시드 dn_len21 글의 [추가 옵션] 버튼 선택 시 메뉴 항목의 이름이 앞 15자 뒤 "…"로 줄어 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 표시 이름 21자인 시드 dn_len21 의 글'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-041',
  name: '남의 글 더보기 메뉴에서 목록 · 팔로우 · 뮤트 · 차단 · 신고 항목과 이름 줄임을 보고 번역을 눌러 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_032, FN_CARD_016, FN_CARD_017],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);

  const 메뉴열기 = async (사용자명: string): Promise<void> => {
    await 사람프로필로(driver, 사용자명);
    await 첫글메뉴열기(driver);
  };
  const 메뉴글들 = async (): Promise<string[]> => {
    const 앞 = await 메뉴.항목글자들();
    await 메뉴.굴려서항목찾기('신고');
    return [...앞, ...(await 메뉴.항목글자들())];
  };

  await test.cleanup('치울 것 없음 — 메뉴를 열어 보기만 한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_032, async () => {
    await test.step('시드 daily_woo 글의 [추가 옵션] 버튼 선택', async () => {
      await 메뉴열기('daily_woo');
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[목록에서 추가 또는 제거] 항목이 노출된다', await 메뉴.굴려서항목찾기('목록에서 추가 또는 제거'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(FN_CARD_016, async () => {
    await test.step('시드 dn_len20 글의 [추가 옵션] 버튼 선택', async () => {
      await 사람프로필로(driver, 'dn_len20');
      const 이름 = await 프로필.표시이름읽기();
      await 첫글메뉴열기(driver);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('메뉴 항목의 이름이 20자 그대로 노출된다', [...이름].length === 20 && (await 메뉴글들()).some((글) => 글.includes(이름)), true);
      await 메뉴.닫기();
    });
  });

  await test.case(FN_CARD_017, async () => {
    await test.step('시드 dn_len21 글의 [추가 옵션] 버튼 선택', async () => {
      await 사람프로필로(driver, 'dn_len21');
      const 이름 = await 프로필.표시이름읽기();
      await 첫글메뉴열기(driver);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      const 줄인이름 = `${[...이름].slice(0, 15).join('')}…`;
      await verify('메뉴 항목의 이름이 앞 15자 뒤 "…"로 줄어 노출된다', (await 메뉴글들()).some((글) => 글.includes(줄인이름)), true);
      await 메뉴.닫기();
    });
  });
});
