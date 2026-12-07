import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 키누르기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 알림창닫기, 푸시뜰때까지 } from './helpers/push.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';

const FN_PUSH_002 = defineCase({
  tcId: 'MDA-FN-PUSH-002',
  name: '[푸시 알림] 화면 Google Play 서비스 없는 기기에서 기기 알림 영역 진입 시 멘션 푸시 알림이 표시되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Google Play 서비스가 없는 기기; 두 번째 사용자가 일반 회원을 멘션한 공개 글 1건'],
  techniques: ['동등 분할'],
  held: '보류 — Google Play services 가 없는 디바이스 없음 (해 본 것: 20261205104417229-설정화면정보.json · 앱 설정 확인 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-057',
  name: 'Google Play 서비스가 없는 기기에서 멘션을 받아 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_PUSH_002],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 멘션 = 'QA MDA-TP-057 멘션';

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-057 글 삭제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-057');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_PUSH_002, async () => {
    await test.step('Google Play 서비스 없는 기기에서 기기 알림 영역 진입', async () => {
      await verify('[홈] 화면에 [새 게시물] 버튼이 노출된다', await new 홈화면(driver).떴나(), true, { blocker: true });
      await 글올리기(둘째, `@${사용자명(회원.아이디)} ${멘션}`);
      await 키누르기(driver, '홈');
      const 떴다 = await 푸시뜰때까지(driver, 멘션);
      await verify('멘션 푸시 알림이 표시되지 않는다', 떴다, false);
      await 알림창닫기(driver);
    });
  });
});
