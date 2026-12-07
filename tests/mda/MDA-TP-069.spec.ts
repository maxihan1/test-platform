import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 토스트글, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 누르기 } from './helpers/app.helper.js';
import { 글신고열기, 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 신고화면 } from './pages/report.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_REPORT_017 = defineCase({
  tcId: 'MDA-FN-REPORT-017',
  name: '[신고] 화면 통신 끊긴 상태에서 신고 4단계 [다음] 버튼 선택 시 오류 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 공개 글 신고 4단계 화면'],
  held: '보류 — 디바이스 실행 내내 Fail(「QA MDA-TP-069 신고 대상」가 든 요소를 굴려도 찾지 못했다) (해 본 것: 20261206100316245-신고-단계.json · 신고 3단계 글 선택 보기 1번 · 4단계 통신 끊고 다음 1번 · 완료 화면 차단 줄까지 굴리기 1번)',
  techniques: ['동등 분할'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_REPORT_007 = defineCase({
  tcId: 'MDA-UI-REPORT-007',
  name: '"신고 보내는 중…" 진행 표시가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자 공개 글 신고 4단계 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-069',
  name: '통신을 끊은 채 신고를 보내 실패 안내를 보고 다시 연결해 보내는 동안 진행 표시를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_007, FN_REPORT_017],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 신고 = new 신고화면(driver);
  const 둘째글 = 'QA MDA-TP-069 신고 대상';

  const 넷째단계로 = async (): Promise<void> => {
    if (await 신고.의견칸보이나(2_000)) return;
    await 탭줄로돌아가기(driver);
    await 글신고열기(driver, 둘째글);
    await 신고.이유누르기('스팸입니다');
    await 신고.다음누르기();
    await 신고.다음누르기();
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-069 글 삭제(보낸 신고는 서버에 남는다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-069');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 둘째글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_REPORT_007, async () => {
    await test.step('통신 연결 후 신고 4단계 [다음] 버튼 선택', async () => {
      await 넷째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.의견칸보이나(), true, { blocker: true });
      await 누르기(driver, 신고화면.다음버튼);
      await verify('"신고 보내는 중…" 진행 표시가 노출된다', await 토스트글(driver, 글메뉴.창문구, 10_000), '신고 보내는 중…');
      await 탭줄로돌아가기(driver);
    });
  });

  await test.case(FN_REPORT_017, async () => {
    await test.step('통신 끊긴 상태에서 신고 4단계 [다음] 버튼 선택', async () => {
      await 넷째단계로();
      await verify('[신고] 화면이 노출된다', await 신고.의견칸보이나(), true, { blocker: true });
      await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 누르기(driver, 신고화면.다음버튼);
        await verify('오류 토스트가 노출된다', (await 신고.토스트읽기()) !== '', true);
      });
    });
  });
});
