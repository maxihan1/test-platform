import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사람프로필로, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 신고화면 } from './pages/report.page.js';

const UI_REPORT_002 = defineCase({
  tcId: 'MDA-UI-REPORT-002',
  name: '화면 제목에 "신고"가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 fan_ryu 프로필 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-068',
  name: '이미 차단 · 뮤트한 계정과 팔로우하지 않는 계정을 신고해 완료 화면 줄을 보고 프로필에서 신고를 시작해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_002],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 신고 = new 신고화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 프로필메뉴판 = new 프로필메뉴(driver);

  const 프로필신고열기 = async (사용자명: string): Promise<void> => {
    await 사람프로필로(driver, 사용자명);
    await 프로필.추가옵션누르기();
    await 프로필메뉴판.끝까지굴리기();
    const 신고항목 = async (): Promise<string | undefined> => (await 프로필메뉴판.항목글자들()).find((글) => 글.includes('신고') || 글.startsWith('Report'));
    await 될때까지(driver, async () => (await 신고항목()) !== undefined);
    await 프로필메뉴판.항목누르기((await 신고항목()) ?? '신고');
  };

  await test.cleanup('치울 것 없음 — 보낸 신고는 서버에 남는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_REPORT_002, async () => {
    await test.step('시드 fan_ryu 프로필 메뉴의 신고 항목 선택', async () => {
      await 프로필신고열기('fan_ryu');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('화면 제목에 "신고"가 노출된다', (await 신고.제목읽기()).includes('신고'), true);
      await verify('"에 어떠한 문제라도 있나요?" 질문이 노출된다', (await 신고.질문읽기()).endsWith('에 어떠한 문제라도 있나요?'), true);
      await 탭줄로돌아가기(driver);
    });
  });
});
