import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 누르기, 목록안글자포함 } from './helpers/app.helper.js';
import { 목록에글자포함보이나 } from './helpers/compose.helper.js';
import { 화면글자보이나 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 탭화면으로 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const 컬렉션 = '좋아하는 사진가';

const UI_MEDIA_006 = defineCase({
  tcId: 'MDA-UI-MEDIA-006',
  name: '"좋아하는 사진가" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 내 프로필 [추천] 탭'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    두번째컬렉션: z.string().min(1).describe('두 번째 사용자가 일반 회원을 넣은 컬렉션 이름').default('QA 두 번째 사용자 컬렉션'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-026',
  name: '컬렉션 — 프로필 추천 탭의 컬렉션을 열어 화면과 메뉴를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_MEDIA_006],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 추천탭열기 = async (): Promise<void> => {
    await 탭화면으로(driver);
    await 프로필.내프로필열기();
    await 프로필.탭누르기('추천');
  };

  await test.cleanup('치울 것 없음 — 컬렉션을 바꾸지 않는다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_MEDIA_006, async () => {
    await test.step('내 프로필 [추천] 탭 화면 열기', async () => {
      await 추천탭열기();
      await verify('[추천] 탭이 선택 상태로 표시된다', await 프로필.탭선택됐나('추천'), true, { blocker: true });
    });
    await test.step('"좋아하는 사진가" 컬렉션 선택', async () => {
      await verify('[추천] 탭에 "좋아하는 사진가" 컬렉션이 표시된다', await 목록에글자포함보이나(driver, 컬렉션, 15_000), true, { blocker: true });
      await 누르기(driver, 목록안글자포함(컬렉션));
      await verify('"좋아하는 사진가" 제목이 노출된다', await 화면글자보이나(driver, 컬렉션, 15_000), true);
      await verify('"by @" 표시가 노출된다', await 화면글자보이나(driver, 'by @'), true);
      await verify('계정 목록이 표시된다', await new 팔로우목록화면(driver).떴나(), true);
    });
  });
});
