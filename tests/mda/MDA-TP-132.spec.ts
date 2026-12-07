import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 머리배지글자들, 남의프로필열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_001 = defineCase({
  tcId: 'MDA-UI-PROFILE-001',
  name: '프로필 헤더 이미지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_PROFILE_002 = defineCase({
  tcId: 'MDA-UI-PROFILE-002',
  name: '[차단됨] 배지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 troll_kim 차단 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_003 = defineCase({
  tcId: 'MDA-UI-PROFILE-003',
  name: '[Muted] 배지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 시드 noisy_cho 뮤트 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_004 = defineCase({
  tcId: 'MDA-UI-PROFILE-004',
  name: '역할 이름 배지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버 역할이 있는 계정 qa_admin'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_005 = defineCase({
  tcId: 'MDA-UI-PROFILE-005',
  name: '[Automated account] 배지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 봇 계정 시드 news_bot'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_006 = defineCase({
  tcId: 'MDA-UI-PROFILE-006',
  name: '[Follows you] 배지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 fan_ryu 가 일반 회원을 팔로우하는 상태'],
  params: z.object({}),
  expected: null,
});

const UI_PROFILE_007 = defineCase({
  tcId: 'MDA-UI-PROFILE-007',
  name: '"수동으로 팔로워 승인" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 잠긴 계정 시드 yuna_locked'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-132',
  name: '남의 프로필을 차례로 열어 관계마다 붙는 배지를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_001, UI_PROFILE_002, UI_PROFILE_003, UI_PROFILE_004, UI_PROFILE_005, UI_PROFILE_006, UI_PROFILE_007],
});

test(procedure, async ({ driver }) => {
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('치울 것 없음(프로필을 열어 보기만 한다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_PROFILE_001, async () => {
    await test.step('hana_photo 프로필 진입', async () => {
      await 남의프로필열기(driver, 'hana_photo');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('프로필 헤더 이미지가 노출된다', await 프로필.헤더이미지보이나(), true);
      await verify('프로필 아바타가 노출된다', await 프로필.아바타보이나(), true);
      await verify('hana_photo 표시 이름이 노출된다', (await 프로필.표시이름읽기()) !== '', true);
      await verify('"@hana_photo" 계정 이름이 노출된다', (await 프로필.계정이름읽기()).startsWith('@hana_photo'), true);
    });
  });

  await test.case(UI_PROFILE_002, async () => {
    await test.step('troll_kim 프로필 진입', async () => {
      await 남의프로필열기(driver, 'troll_kim');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[차단됨] 배지가 노출된다', await 프로필.머리에글자보이나('차단됨'), true);
    });
  });

  await test.case(UI_PROFILE_003, async () => {
    await test.step('noisy_cho 프로필 진입', async () => {
      await 남의프로필열기(driver, 'noisy_cho');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[Muted] 배지가 노출된다', await 프로필.머리에글자보이나('Muted'), true);
    });
  });

  await test.case(UI_PROFILE_004, async () => {
    await test.step('qa_admin 프로필 진입', async () => {
      await 남의프로필열기(driver, 'qa_admin');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('역할 이름 배지가 노출된다', (await 머리배지글자들(driver)).length > 0, true);
    });
  });

  await test.case(UI_PROFILE_005, async () => {
    await test.step('news_bot 프로필 진입', async () => {
      await 남의프로필열기(driver, 'news_bot');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[Automated account] 배지가 노출된다', await 프로필.머리에글자보이나('Automated account'), true);
    });
  });

  await test.case(UI_PROFILE_006, async () => {
    await test.step('fan_ryu 프로필 진입', async () => {
      await 남의프로필열기(driver, 'fan_ryu');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[Follows you] 배지가 노출된다', await 프로필.머리에글자보이나('Follows you'), true);
    });
  });

  await test.case(UI_PROFILE_007, async () => {
    await test.step('yuna_locked 프로필 진입', async () => {
      await 남의프로필열기(driver, 'yuna_locked');
      await verify('[남의 프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('"수동으로 팔로워 승인" 문구가 노출된다', await 프로필.머리에글자보이나('수동으로 팔로워 승인'), true);
    });
  });
});
