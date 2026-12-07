import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 언어글앞글자 } from './helpers/poll.helper.js';
import { 목록글자있나, 사람프로필로, 첫글메뉴열기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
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

const FN_CARD_015 = defineCase({
  tcId: 'MDA-FN-CARD-015',
  name: '[더보기 메뉴] 화면 시드 minjun_dev 영어 글 [추가 옵션] 메뉴의 번역 항목 선택 시 [오류] 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 영어 공개 글; 서버 번역 기능 꺼짐'],
  techniques: ['동등 분할'],
  held: '보류 — [오류] 창 본문 글이 접근성 트리에 안 잡혀 번역 실패 문구를 읽을 수 없다 (해 본 것: 20261205105814414-글타래상세.json · 글 열기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_CARD_033 = defineCase({
  tcId: 'MDA-UI-CARD-033',
  name: 'daily_woo 글 메뉴에 "팔로우 해제" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 시드 daily_woo 의 글', '일반 회원 로그인 상태; 일반 회원이 팔로우하지 않는 시드 fan_ryu 의 글', '일반 회원 로그인 상태; 일반 회원이 뮤트한 시드 noisy_cho 의 글', '일반 회원 로그인 상태; 일반 회원이 차단한 시드 troll_kim 의 글'],
  held: '보류 — 테스트 계정 없음 — 시드 fan_ryu 의 게시물이 0건이고 그 계정 암호가 없어 글을 만들 수 없다',
  params: z.object({}),
  expected: null,
});

const UI_CARD_027 = defineCase({
  tcId: 'MDA-UI-CARD-027',
  name: '더보기 메뉴에 번역 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 영어 공개 글; 기기 언어 한국어'],
  held: '보류 — 디바이스 실행 4회 내내 Fail([더보기 메뉴] 화면이 노출된다) (해 본 것: 20261206031237981-시드-프로필-타임라인.json · minjun_dev 타임라인 밀며 살펴보기 12번)',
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
  cases: [UI_CARD_032, FN_CARD_016, FN_CARD_017, UI_CARD_027, UI_CARD_033, FN_CARD_015],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 홈 = new 홈화면(driver);

  const 메뉴열기 = async (사용자명: string): Promise<void> => {
    await 사람프로필로(driver, 사용자명);
    await 첫글메뉴열기(driver);
  };
  const 메뉴글들 = async (): Promise<string[]> => {
    const 앞 = await 메뉴.항목글자들();
    await 메뉴.굴려서항목찾기('신고');
    return [...앞, ...(await 메뉴.항목글자들())];
  };

  const 영어글메뉴열기 = async (): Promise<boolean> => {
    const 영어글 = await 언어글앞글자(회원, 'minjun_dev', 'en');
    await 사람프로필로(driver, 'minjun_dev');
    if (!(await 목록글자있나(driver, 영어글, 'list', 12))) return false;
    await 홈.추가옵션누르기(영어글);
    return 메뉴.떴나();
  };
  const 번역항목 = (글들: string[]): string | undefined => 글들.find((글) => 글.includes('번역') || 글.includes('Translate'));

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

  await test.case(UI_CARD_027, async () => {
    await test.step('시드 minjun_dev 영어 글의 [추가 옵션] 버튼 선택', async () => {
      await verify('[더보기 메뉴] 화면이 노출된다', await 영어글메뉴열기(), true, { blocker: true });
      await verify('더보기 메뉴에 번역 항목이 노출된다', 번역항목(await 메뉴글들()) !== undefined, true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_033, async () => {
    await test.step('시드 daily_woo 글 [추가 옵션] 메뉴 아래로 스크롤', async () => {
      await 메뉴열기('daily_woo');
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      const 글들 = await 메뉴글들();
      await verify('daily_woo 글 메뉴에 "팔로우 해제" 항목이 노출된다', 글들.some((글) => 글.includes('팔로우 해제')), true);
      await verify('"뮤트" 항목이 노출된다', 글들.some((글) => 글.includes('뮤트') && !글.includes('뮤트 해제') && !글.includes('대화')), true);
      await verify('"차단" 항목이 노출된다', 글들.some((글) => 글.includes('차단') && !글.includes('차단 해제') && !글.includes('도메인')), true);
      await verify('"신고" 항목이 노출된다', 글들.some((글) => 글.includes('신고')), true);
      await 메뉴.닫기();
    });
    await test.step('시드 fan_ryu 글의 [추가 옵션] 버튼 선택', async () => {
      await 메뉴열기('fan_ryu');
      await verify('"팔로우" 항목이 노출된다', (await 메뉴글들()).some((글) => 글.includes('팔로우') && !글.includes('팔로우 해제')), true);
      await 메뉴.닫기();
    });
    await test.step('시드 noisy_cho 프로필 글의 [추가 옵션] 버튼 선택', async () => {
      await 메뉴열기('noisy_cho');
      await verify('"뮤트 해제" 항목이 노출된다', (await 메뉴글들()).some((글) => 글.includes('뮤트 해제')), true);
      await 메뉴.닫기();
    });
    await test.step('시드 troll_kim 프로필 글의 [추가 옵션] 버튼 선택', async () => {
      await 메뉴열기('troll_kim');
      await verify('"차단 해제" 항목이 노출된다', (await 메뉴글들()).some((글) => 글.includes('차단 해제')), true);
      await 메뉴.닫기();
    });
  });

  await test.case(FN_CARD_015, async () => {
    await test.step('시드 minjun_dev 영어 글 [추가 옵션] 메뉴의 번역 항목 선택', async () => {
      await verify('[더보기 메뉴] 화면이 노출된다', await 영어글메뉴열기(), true, { blocker: true });
      const 항목 = 번역항목(await 메뉴글들());
      if (항목 === undefined) throw new Error('minjun_dev 영어 글 메뉴에 번역 항목이 없다');
      await 메뉴.항목포함누르기(항목);
      await verify('[오류] 창이 노출된다', await 메뉴.확인창제목읽기(), '오류');
      await verify('오류 창에 [확인] 버튼이 노출된다', (await 메뉴.확인창버튼글자들()).includes('확인'), true);
      await verify('"번역에 실패했습니다. 관리자가 이 서버에 번역 기능을 활성화시키지 않았거나 이 서버가 번역 기능을 지원하지 않는 Mastodon의 오래된 버전을 사용하는 것일 수 있습니다." 문구가 노출된다', await 메뉴.확인창문구읽기(), '번역에 실패했습니다. 관리자가 이 서버에 번역 기능을 활성화시키지 않았거나 이 서버가 번역 기능을 지원하지 않는 Mastodon의 오래된 버전을 사용하는 것일 수 있습니다.');
    });
  });
});
