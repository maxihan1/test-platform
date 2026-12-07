import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 홈첫화면으로 } from './helpers/compose.helper.js';
import { 게시기본값되돌리기, 게시기본값열기 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버기본공개범위 } from './helpers/mastodon-api.helper.js';
import { 설정값고르기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 게시기본값화면 } from './pages/post-defaults.page.js';

const FN_STORE_002 = defineCase({
  tcId: 'MDA-FN-STORE-002',
  name: '[설정]의 [게시 기본값]에서 공개 범위를 [팔로워만]으로 변경 시 서버 계정 설정의 기본 공개 범위가 팔로워만으로 저장된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 게시 기본값 공개 범위 공개'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_STORE_001 = defineCase({
  tcId: 'MDA-FN-STORE-001',
  name: '[알림 제외 조건…] 창에서 [새로운 계정] 체크 후 [저장] 선택 시 서버 알림 정책의 [새로운 계정] 조건이 "필터"로 저장된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 서버 알림 정책의 [새로운 계정] 조건 허용'],
  held: '보류 — 서버 알림 정책을 읽고 원래 값으로 복원하는 알림 정책 API 경로가 가이드 · 앱 조작 맵에 없다 (해 본 것: 20261205122413791-알림제외조건.json · [알림 제외 조건…] 열기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-074',
  name: '앱에서 알림 정책과 게시 기본값을 바꾸고 서버에 남는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_STORE_002, FN_STORE_001],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 기본값 = new 게시기본값화면(driver);

  await test.cleanup('게시 기본값의 게시 범위 "공개" · 인용 가능한 사용자 "모든 사용자"로 되돌리기', async () => {
    await 게시기본값되돌리기(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_STORE_002, async () => {
    await test.step('게시 기본값 공개 범위 공개 확인', async () => {
      await verify('서버 계정 설정의 기본 공개 범위가 공개다', await 서버기본공개범위(회원), 'public', { blocker: true });
    });
    await test.step('[설정]의 [게시 기본값]에서 공개 범위를 [팔로워만]으로 변경', async () => {
      await 게시기본값열기(driver);
      await verify('[게시 기본값] 화면이 노출된다', await 기본값.떴나(), true, { blocker: true });
      await 설정값고르기(driver, '게시 범위', '팔로워');
      const 저장됨 = async (): Promise<boolean> => (await 서버기본공개범위(회원)) === 'private';
      if (!(await 될때까지(driver, 저장됨, 15_000))) {
        await 홈첫화면으로(driver);
        await 될때까지(driver, 저장됨, 15_000);
      }
      await verify('서버 계정 설정의 기본 공개 범위가 팔로워만으로 저장된다', await 서버기본공개범위(회원), 'private');
    });
  });

  await test.case(FN_STORE_001, async () => {
    await test.step('[알림 제외 조건…] 창에서 [새로운 계정] 체크 후 [저장] 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('서버 알림 정책의 [새로운 계정] 조건이 "필터"로 저장된다', false, true);
    });
  });
});
