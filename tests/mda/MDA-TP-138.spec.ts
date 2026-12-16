import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 남의프로필열기, 탭화면으로 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { QR화면 } from './pages/qr.page.js';

const UI_PROFILE_030 = defineCase({
  tcId: 'MDA-UI-PROFILE-030',
  name: 'hana_photo 프로필 메뉴에 [공유] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 noisy_cho 뮤트 상태', '일반 회원 로그인 상태; 일반 회원이 시드 troll_kim 차단 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_PROFILE_031 = defineCase({
  tcId: 'MDA-UI-PROFILE-031',
  name: 'daily_woo 프로필 메뉴에 [목록에서 추가 또는 제거] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 daily_woo 팔로우 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_032 = defineCase({
  tcId: 'MDA-UI-PROFILE-032',
  name: '[Remove follower] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 fan_ryu 가 일반 회원을 팔로우하는 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_035 = defineCase({
  tcId: 'MDA-UI-PROFILE-035',
  name: '내 프로필 메뉴에 [공유] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_036 = defineCase({
  tcId: 'MDA-UI-PROFILE-036',
  name: '[공유] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [View QR code] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_033 = defineCase({
  tcId: 'MDA-UI-PROFILE-033',
  name: '"차단"으로 끝나는 도메인 차단 항목이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 같은 서버 계정 시드 dn_len20', '일반 회원 로그인 상태; 다른 서버 계정'],
  params: z.object({
    다른서버계정: z.string().describe('다른 서버 계정 — 사용자명@도메인').default('Gargron@mastodon.social'),
  }),
  expected: null,
});


export const procedure = defineProcedure({
  procId: 'MDA-TP-138',
  name: '남의 프로필과 내 프로필 메뉴를 차례로 열어 항목과 QR 화면을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_030, UI_PROFILE_031, UI_PROFILE_032, UI_PROFILE_035, UI_PROFILE_036, UI_PROFILE_033],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);
  const 메뉴 = new 프로필메뉴(driver);
  const QR = new QR화면(driver);

  await test.cleanup('치울 것 없음(메뉴와 QR 화면을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_030, async () => {
    await test.step('hana_photo 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await 프로필.추가옵션누르기();
      await verify('[프로필 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[공유] 항목이 노출된다', await 메뉴.항목보이나('공유'), true);
      await verify('[링크 복사] 항목이 노출된다', await 메뉴.항목보이나('링크 복사'), true);
      await verify('[View QR code] 항목이 노출된다', await 메뉴.항목보이나('View QR code'), true);
      await verify('[브라우저에서 열기] 항목이 노출된다', await 메뉴.항목보이나('브라우저에서 열기'), true);
      await verify('[Add a personal note] 항목이 노출된다', await 메뉴.항목보이나('Add a personal note'), true);
      await verify('[Mute account] 항목이 노출된다', await 메뉴.항목보이나('Mute account'), true);
      await verify('[Block account] 항목이 노출된다', await 메뉴.항목보이나('Block account'), true);
      await verify('[Report account] 항목이 노출된다', await 메뉴.항목보이나('Report account'), true);
      await 메뉴.닫기();
    });
    await test.step('noisy_cho 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, 'noisy_cho');
      await 프로필.추가옵션누르기();
      await verify('[Unmute account] 항목이 노출된다', await 메뉴.항목보이나('Unmute account'), true);
      await 메뉴.닫기();
    });
    await test.step('troll_kim 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, 'troll_kim');
      await 프로필.추가옵션누르기();
      await verify('[Unblock account] 항목이 노출된다', await 메뉴.항목보이나('Unblock account'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_PROFILE_031, async () => {
    await test.step('daily_woo 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, 'daily_woo');
      await 프로필.추가옵션누르기();
      await verify('[프로필 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[목록에서 추가 또는 제거] 항목이 노출된다', await 메뉴.항목보이나('목록에서 추가 또는 제거'), true);
      await verify('[Feature on my profile] 항목이 노출된다', await 메뉴.항목보이나('Feature on my profile'), true);
      await verify('[부스트 숨기기] 항목이 노출된다', await 메뉴.항목보이나('부스트 숨기기'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_PROFILE_032, async () => {
    await test.step('fan_ryu 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, 'fan_ryu');
      await 프로필.추가옵션누르기();
      await verify('[프로필 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[Remove follower] 항목이 노출된다', await 메뉴.항목보이나('Remove follower'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_PROFILE_035, async () => {
    await test.step('내 프로필 [추가 옵션] 버튼 선택', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await 프로필.추가옵션누르기();
      await verify('[프로필 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[공유] 항목이 노출된다', await 메뉴.항목보이나('공유'), true);
      await verify('[링크 복사] 항목이 노출된다', await 메뉴.항목보이나('링크 복사'), true);
      await verify('[View QR code] 항목이 노출된다', await 메뉴.항목보이나('View QR code'), true);
      await verify('[브라우저에서 열기] 항목이 노출된다', await 메뉴.항목보이나('브라우저에서 열기'), true);
      await verify('[즐겨찾기] 항목이 노출된다', await 메뉴.항목보이나('즐겨찾기'), true);
      await verify('[보관함] 항목이 노출된다', await 메뉴.항목보이나('보관함'), true);
      await verify('[팔로우 중인 해시태그] 항목이 노출된다', await 메뉴.항목보이나('팔로우 중인 해시태그'), true);
      await verify('[계정 설정] 항목이 노출된다', await 메뉴.항목보이나('계정 설정'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_PROFILE_036, async () => {
    await test.step('내 프로필 메뉴 [View QR code] 선택', async () => {
      await 탭화면으로(driver);
      await 프로필.내프로필열기();
      await 프로필.추가옵션누르기();
      await 메뉴.항목누르기('View QR code');
      await verify('[QR 화면] 화면이 노출된다', await QR.떴나(), true, { blocker: true });
      await verify('[공유] 버튼이 노출된다', await QR.공유버튼보이나(), true);
      await verify('[저장] 버튼이 노출된다', await QR.저장버튼보이나(), true);
    });
    await test.step('QR 화면 [추가 옵션] 버튼 선택', async () => {
      await verify('[QR 코드 스캔] 메뉴 항목이 노출된다', await QR.스캔버튼보이나(), true);
    });
    await test.step('QR 화면 [저장] 버튼 선택', async () => {
      await QR.저장누르기();
      await verify('[저장] 버튼 문구가 [저장됨]으로 변경된다', await QR.저장글읽기(), '저장됨');
    });
  });

  await test.case(UI_PROFILE_033, async ({ params }) => {
    await test.step('dn_len20 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, 'dn_len20');
      await 프로필.추가옵션누르기();
      await verify('[프로필 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      const 위 = await 메뉴.항목글자들();
      await 메뉴.끝까지굴리기();
      const 아래 = await 메뉴.항목글자들();
      const 차단항목있음 = 위.concat(아래).some((글) => 글.endsWith('차단'));
      await verify('"차단"으로 끝나는 도메인 차단 항목이 노출되지 않는다', 차단항목있음, false);
      await 메뉴.닫기();
    });
    await test.step('다른 서버 계정 프로필 [추가 옵션] 버튼 선택', async () => {
      await 남의프로필열기(driver, params.다른서버계정);
      await 프로필.추가옵션누르기();
      await verify('[프로필 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      const 도메인 = params.다른서버계정.split('@').pop() ?? '';
      await verify('도메인 이름 뒤에 "차단"이 붙은 항목이 노출된다', await 메뉴.항목보이나(`${도메인} 차단`), true);
      await 메뉴.닫기();
    });
  });
});
