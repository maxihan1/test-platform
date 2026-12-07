import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사람프로필로, 첫글메뉴열기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 신고화면 } from './pages/report.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_BOOKMARK_005 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-005',
  name: '"도메인을 차단할까요?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 다른 서버 계정의 공개 글'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(메뉴에 "mastodon.social 차단" 가 든 항목이 없다) (해 본 것: 20261206031916894-글-메뉴-삭제-신고-차단-2.json · Gargron 프로필 메뉴 열기 1번)',
  params: z.object({}),
  expected: null,
});

const UI_BOOKMARK_006 = defineCase({
  tcId: 'MDA-UI-BOOKMARK-006',
  name: '[도메인 차단 해제] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 spam.example 서버 차단 상태; spam.example 계정의 공개 글'],
  held: '보류 — spam.example 은 실제로 없는 서버라 그 서버 계정의 글을 불러올 수 없다. 다른 서버 계정은 연합으로 검색된다 (해 본 것: 20261205104609633-다른서버계정사람탭.json · 다른 서버 계정 검색 1번)',
  params: z.object({}),
  expected: null,
});

const UI_REPORT_006 = defineCase({
  tcId: 'MDA-UI-REPORT-006',
  name: '"에 전달" 스위치가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 다른 서버 계정의 공개 글'],
  held: '보류 — Galaxy S21+ 5G 에서만 Fail("에 전달" 스위치가 노출된다) — Galaxy A32 에서는 Pass (해 본 것: 20261206031916894-글-메뉴-삭제-신고-차단-2.json · Gargron 프로필 메뉴 열기 1번)',
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    다른서버계정: z.string().describe('다른 서버 계정 — 사용자명@서버 꼴').default('Gargron@mastodon.social'),
    차단서버계정: z.string().describe('spam.example 서버 계정 — 사용자명@spam.example 꼴').default('spam@spam.example'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-064',
  name: '다른 서버 계정에서 서버 차단 창을 보고 그 계정을 신고해 전달 스위치를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_REPORT_006, UI_BOOKMARK_005, UI_BOOKMARK_006],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.loginId, params.loginPassword);
  const 메뉴 = new 글메뉴(driver);
  const 신고 = new 신고화면(driver);
  const 다른서버계정 = params.다른서버계정 ?? '';
  const 차단서버계정 = params.차단서버계정 ?? '';

  await test.cleanup('치울 것 없음 — 서버 차단 창과 신고는 보내지 않고 닫는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_REPORT_006, async () => {
    await test.step('다른 서버 계정 글 신고 4단계 진입', async () => {
      await 사람프로필로(driver, 다른서버계정);
      await 첫글메뉴열기(driver);
      await 메뉴.항목포함누르기('신고');
      await verify('[신고] 화면이 노출된다', await 신고.떴나(), true, { blocker: true });
      await 신고.이유누르기('기타');
      await 신고.다음누르기();
      await 신고.다음누르기();
      await verify('"에 전달" 스위치가 노출된다', await 신고.굴려서보이나('에 전달'), true);
      await verify('"이 계정은 다른 서버에 있습니다. 익명화 된 사본을 해당 서버에도 전송할까요?" 문구가 노출된다', await 신고.굴려서보이나('이 계정은 다른 서버에 있습니다. 익명화 된 사본을 해당 서버에도 전송할까요?'), true);
      await 신고.뒤로누르기();
    });
  });

  await test.case(UI_BOOKMARK_005, async () => {
    await test.step('다른 서버 계정 글 [추가 옵션] 메뉴의 서버 차단 항목 선택', async () => {
      await 사람프로필로(driver, 다른서버계정);
      await 첫글메뉴열기(driver);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목포함누르기(`${다른서버계정.split('@').pop() ?? ''} 차단`);
      const 안내 = await 메뉴.시트안내글들();
      await verify('"도메인을 차단할까요?" 확인 창이 노출된다', await 메뉴.시트제목읽기(), '도메인을 차단할까요?');
      await verify('확인 창에 "당신은 이 서버 사용자의 게시물이나 알림을 보지 않게 됩니다." 문구가 노출된다', 안내.includes('당신은 이 서버 사용자의 게시물이나 알림을 보지 않게 됩니다.'), true);
      await verify('확인 창에 잃게 되는 팔로워 수가 노출된다', 안내.some((글) => /\d/.test(글) && 글.includes('팔로워')), true);
      await verify('확인 창에 잃게 되는 팔로잉 수가 노출된다', 안내.some((글) => /\d/.test(글) && 글.includes('팔로잉')), true);
      await verify('확인 창에 [서버 차단] 버튼이 노출된다', await 메뉴.시트확인글읽기(), '서버 차단');
      await verify('확인 창에 [대신 @를 차단] 버튼이 노출된다', (await 메뉴.시트취소글읽기()).startsWith('대신 @'), true);
      await verify('확인 창에 [취소] 버튼이 노출된다', 안내.includes('취소'), true);
      await driver.back();
    });
  });

  await test.case(UI_BOOKMARK_006, async () => {
    await test.step('spam.example 계정 글의 [추가 옵션] 버튼 선택', async () => {
      await 사람프로필로(driver, 차단서버계정);
      await 첫글메뉴열기(driver);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[도메인 차단 해제] 항목이 노출된다', await 메뉴.굴려서항목찾기('도메인 차단 해제'), true);
      await 메뉴.닫기();
    });
  });
});
