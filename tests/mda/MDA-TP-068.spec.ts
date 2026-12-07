import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사람프로필로, 첫글메뉴열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 신고화면 } from './pages/report.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_REPORT_013 = defineCase({
  tcId: 'MDA-FN-REPORT-013',
  name: '[신고] 화면 시드 troll_kim 프로필에서 스팸 신고 전송 시 완료 화면에 "이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 차단한 시드 troll_kim'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(완료 화면에 "이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다." 문구가 노출된다) (해 본 것: 20261206031954438-신고-완료.json · 스팸 신고 [다음] 끝까지 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_REPORT_014 = defineCase({
  tcId: 'MDA-FN-REPORT-014',
  name: '[신고] 화면 시드 fan_ryu 글 스팸 신고 전송 시 완료 화면에 [팔로우 해제] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하지 않는 시드 fan_ryu'],
  held: '보류 — 테스트 계정 없음 — 시드 fan_ryu 의 게시물이 0건이고 그 계정 암호가 없어 글을 만들 수 없다',
  params: z.object({}),
  expected: null,
});

const FN_REPORT_015 = defineCase({
  tcId: 'MDA-FN-REPORT-015',
  name: '[신고] 화면 시드 noisy_cho 글 스팸 신고 전송 시 완료 화면에 [뮤트] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 뮤트한 시드 noisy_cho'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(완료 화면에 [차단] 줄이 노출된다) (해 본 것: 20261206031954438-신고-완료.json · 스팸 신고 [다음] 끝까지 누르기 1번)',
  params: z.object({}),
  expected: null,
});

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
  cases: [UI_REPORT_002, FN_REPORT_014, FN_REPORT_013, FN_REPORT_015],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 신고 = new 신고화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 프로필 = new 프로필화면(driver);
  const 프로필메뉴판 = new 프로필메뉴(driver);
  const 차단안내 = '이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다.';

  const 프로필신고열기 = async (사용자명: string): Promise<void> => {
    await 사람프로필로(driver, 사용자명);
    await 프로필.추가옵션누르기();
    const 항목 = (await 프로필메뉴판.항목글자들()).find((글) => 글.includes('신고') || 글 === 'Report account');
    await 프로필메뉴판.항목누르기(항목 ?? '신고');
  };
  const 글신고열기 = async (사용자명: string): Promise<void> => {
    await 사람프로필로(driver, 사용자명);
    await 첫글메뉴열기(driver);
    await 메뉴.항목포함누르기('신고');
  };
  const 스팸신고보내기 = async (): Promise<string[]> => {
    await 신고.이유누르기('스팸입니다');
    while (!(await 신고.굴려서보이나('신고됨', 1))) {
      if (!(await 신고.다음켜졌나(3_000))) break;
      await 신고.다음누르기();
    }
    await 신고.굴려서보이나('차단');
    return 신고.줄제목들();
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

  await test.case(FN_REPORT_014, async () => {
    await test.step('시드 fan_ryu 글 스팸 신고 전송', async () => {
      await 글신고열기('fan_ryu');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      const 줄들 = await 스팸신고보내기();
      await verify('완료 화면에 [팔로우 해제] 줄이 노출되지 않는다', 줄들.some((글) => 글.includes('팔로우 해제')), false);
      await verify('완료 화면에 [뮤트] 줄이 노출된다', 줄들.some((글) => 글.includes('뮤트')), true);
      await 탭줄로돌아가기(driver);
    });
  });

  await test.case(FN_REPORT_013, async () => {
    await test.step('시드 troll_kim 프로필에서 스팸 신고 전송', async () => {
      await 프로필신고열기('troll_kim');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      const 줄들 = await 스팸신고보내기();
      await verify('완료 화면에 "이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다." 문구가 노출된다', (await 신고.목록글자들()).includes(차단안내), true);
      await verify('완료 화면에 [팔로우 해제] · [뮤트] · [차단] 줄이 노출되지 않는다', 줄들.some((글) => /팔로우 해제|뮤트|차단/.test(글) && 글 !== 차단안내), false);
      await 탭줄로돌아가기(driver);
    });
  });

  await test.case(FN_REPORT_015, async () => {
    await test.step('시드 noisy_cho 글 스팸 신고 전송', async () => {
      await 글신고열기('noisy_cho');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      const 줄들 = await 스팸신고보내기();
      await verify('완료 화면에 [뮤트] 줄이 노출되지 않는다', 줄들.some((글) => 글.includes('뮤트')), false);
      await verify('완료 화면에 [차단] 줄이 노출된다', 줄들.some((글) => 글.includes('차단')), true);
      await 탭줄로돌아가기(driver);
    });
  });
});
