import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 스팸신고보내기 } from './helpers/report-flow.helper.js';
import { 사람프로필로, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필메뉴 } from './pages/profile-menu.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 신고화면 } from './pages/report.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_REPORT_020 = defineCase({
  tcId: 'MDA-FN-REPORT-020',
  name: '[프로필] 화면 시드 troll_kim 프로필에서 스팸 신고 전송 시 완료 화면에 "이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원이 차단한 시드 troll_kim'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_REPORT_021 = defineCase({
  tcId: 'MDA-FN-REPORT-021',
  name: '[글 상세] 화면 시드 fan_ryu 글 스팸 신고 전송 시 완료 화면에 [팔로우 해제] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원이 팔로우하지 않는 시드 fan_ryu'],
  params: z.object({}),
  expected: null,
});

const FN_REPORT_022 = defineCase({
  tcId: 'MDA-FN-REPORT-022',
  name: '[글 상세] 화면 시드 noisy_cho 글 스팸 신고 전송 시 완료 화면에 [뮤트] 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원이 뮤트한 시드 noisy_cho'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-226',
  name: '신고 — 차단 · 팔로우 안 함 · 뮤트한 시드 계정을 신고해 완료 화면 줄을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_REPORT_020, FN_REPORT_021, FN_REPORT_022],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 신고 = new 신고화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 프로필메뉴판 = new 프로필메뉴(driver);
  const 상세 = new 글상세화면(driver);
  const 메뉴 = new 글메뉴(driver);

  const 시드글신고열기 = async (사용자: string): Promise<string[]> => {
    await 탭줄로돌아가기(driver);
    const 번호 = await 사람글찾기(회원, 사용자, '');
    await 글주소로상세열기(driver, 글주소만들기(사용자, 번호));
    const 앞글 = ((await 상세.본문들읽기())[0] ?? '').slice(0, 10);
    await 상세.추가옵션누르기(앞글);
    await 메뉴.굴려서항목찾기('신고');
    const 항목들 = await 메뉴.항목글자들();
    await 메뉴.항목포함누르기('신고');
    return 항목들;
  };
  const 끝말줄있나 = (글들: string[], 끝말: string): boolean => 글들.some((글) => 글.endsWith(` ${끝말}`));

  await test.cleanup('치울 것 없음 — 보낸 신고는 서버에 남고 시드 관계는 바꾸지 않는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_REPORT_020, async () => {
    await test.step('시드 troll_kim 프로필에서 스팸 신고 전송', async () => {
      await 사람프로필로(driver, 'troll_kim');
      await 프로필.추가옵션누르기();
      await 프로필메뉴판.끝까지굴리기();
      const 프로필메뉴항목들 = await 프로필메뉴판.항목글자들();
      await verify('일반 회원이 차단한 시드 troll_kim', 프로필메뉴항목들.some((글) => 글.includes('차단 해제') || 글 === 'Unblock account'), true, { blocker: true });
      const 항목 = 프로필메뉴항목들.find((글) => 글.includes('신고') || 글 === 'Report account');
      await 프로필메뉴판.항목누르기(항목 ?? '신고');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('신고 완료 화면 "신고됨" 도장이 노출된다', await 스팸신고보내기(driver), true);
      const 글들 = await 신고.완료화면글자들();
      await verify(
        '완료 화면에 "이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다." 문구가 노출된다',
        글들.includes('이미 이 사용자를 차단했으므로, 신고를 검토하는 동안 더 이상 무언가를 하지 않으셔도 됩니다.'),
        true,
      );
      const 팔로우해제없음 = await verify('완료 화면에 [팔로우 해제] 줄이 노출되지 않는다', 끝말줄있나(글들, '팔로우 해제'), false);
      const 뮤트없음 = await verify('완료 화면에 [뮤트] 줄이 노출되지 않는다', 끝말줄있나(글들, '뮤트'), false);
      const 차단없음 = await verify('완료 화면에 [차단] 줄이 노출되지 않는다', 끝말줄있나(글들, '차단'), false);
      await verify('완료 화면에 [팔로우 해제] · [뮤트] · [차단] 줄이 노출되지 않는다', 팔로우해제없음 && 뮤트없음 && 차단없음, true);
    });
  });

  await test.case(FN_REPORT_021, async () => {
    await test.step('시드 fan_ryu 글 스팸 신고 전송', async () => {
      const 메뉴항목들 = await 시드글신고열기('fan_ryu');
      await verify('일반 회원이 팔로우하지 않는 시드 fan_ryu', 메뉴항목들.some((글) => 글.endsWith(' 팔로우')), true, { blocker: true });
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('신고 완료 화면 "신고됨" 도장이 노출된다', await 스팸신고보내기(driver), true);
      const 글들 = await 신고.완료화면글자들();
      await verify('완료 화면에 [팔로우 해제] 줄이 노출되지 않는다', 끝말줄있나(글들, '팔로우 해제'), false);
      await verify('완료 화면에 [뮤트] 줄이 노출된다', 끝말줄있나(글들, '뮤트'), true);
    });
  });

  await test.case(FN_REPORT_022, async () => {
    await test.step('시드 noisy_cho 글 스팸 신고 전송', async () => {
      const 메뉴항목들 = await 시드글신고열기('noisy_cho');
      await verify('일반 회원이 뮤트한 시드 noisy_cho', 메뉴항목들.some((글) => 글.includes('뮤트 해제') || 글 === 'Unmute account'), true, { blocker: true });
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await verify('신고 완료 화면 "신고됨" 도장이 노출된다', await 스팸신고보내기(driver), true);
      const 글들 = await 신고.완료화면글자들();
      await verify('완료 화면에 [뮤트] 줄이 노출되지 않는다', 끝말줄있나(글들, '뮤트'), false);
      await verify('완료 화면에 [차단] 줄이 노출된다', 끝말줄있나(글들, '차단'), true);
      await 탭줄로돌아가기(driver);
    });
  });
});
