import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';

const FN_PUSH_001 = defineCase({
  tcId: 'MDA-FN-PUSH-001',
  name: '로그인된 채 앱 시작 시 서버 /api/v1/push/subscription 에 앱의 구독 주소가 등록된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Google Play 서비스가 있는 기기; 알림 권한 허용'],
  held: '보류 — 서버 푸시 구독은 앱이 받은 토큰으로만 읽힌다 (해 본 것: 20261205105748207-설정알림과암호.json · 설정 알림 열기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_PUSH_001 = defineCase({
  tcId: 'MDA-UI-PUSH-001',
  name: '일반 회원 계정의 알림 채널 그룹이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한 허용'],
  held: '보류 — 디바이스 설정 앱의 Mastodon 알림 채널 화면을 여는 kit 도구가 없다. 알림창 설정 버튼은 디바이스 설정 첫 화면으로 간다 (해 본 것: 20261205111504695-디바이스설정앱알림.json · 알림창 설정 버튼 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-055',
  name: '로그인된 채 앱을 켜서 푸시 구독이 서버에 등록되고 알림 채널이 생기는지 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PUSH_001, UI_PUSH_001],
});

test(procedure, async ({ driver }) => {
  await test.cleanup('치울 것 없음 — 보류 케이스만 든 프로시저다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PUSH_001, async () => {
    await test.step('로그인된 채 앱 시작', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('서버 /api/v1/push/subscription 에 앱의 구독 주소가 등록된다', false, true);
    });
  });

  await test.case(UI_PUSH_001, async () => {
    await test.step('기기 설정의 Mastodon 앱 알림 화면 진입', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('일반 회원 계정의 알림 채널 그룹이 노출된다', false, true);
      await verify('"좋아함" 채널이 노출된다', false, true);
      await verify('"부스트" 채널이 노출된다', false, true);
      await verify('"멘션" 채널이 노출된다', false, true);
      await verify('"새 팔로워" 채널이 노출된다', false, true);
      await verify('"투표" 채널이 노출된다', false, true);
      await verify('"새로운 게시물" 채널이 노출된다', false, true);
      await verify('채널 중요도가 기본으로 표시된다', false, true);
    });
  });
});
