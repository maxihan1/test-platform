import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지, 사라질때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록에글자포함보이나 } from './helpers/compose.helper.js';
import { 화면글자포함보이나 } from './helpers/onboarding.helper.js';
import { 선택창항목누르기, 선택창항목보이나, 필터목록열기 } from './helpers/profile.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 사용자명 } from './helpers/app.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 필터지우기, 흐림필터만들기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_FILTER_011 = defineCase({
  tcId: 'MDA-UI-FILTER-011',
  name: '[무기한] 선택지가 노출된다',
  platforms: ['android'],
  precondition: ['[필터 추가] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const FN_FILTER_027 = defineCase({
  tcId: 'MDA-FN-FILTER-027',
  name: '[필터 편집] 화면 "QA블러" 필터 [필터 편집] 화면 진입 시 [내용 경고 표시] 스위치가 꺼진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_029 = defineCase({
  tcId: 'MDA-FN-FILTER-029',
  name: '[홈] 화면 [홈] 타임라인 진입 시 "QA블러" 글 전체가 필터 덮개로 가려진다',
  platforms: ['android'],
  precondition: ['웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"', '두 번째 사용자가 "QA블러"가 든 글 1건 게시'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_028 = defineCase({
  tcId: 'MDA-FN-FILTER-028',
  name: '[필터 편집] 화면 "QA블러" 필터를 바꾸지 않고 [저장] 선택 시 서버의 "QA블러" 필터 동작이 "완전히 숨기기"로 변경된다',
  platforms: ['android'],
  precondition: ['웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"', '"QA블러" [필터 편집] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-231',
  name: '필터 — 기간 선택지를 보고 미디어 숨기기 필터를 열어 홈 덮개를 본 뒤 저장한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_FILTER_011, FN_FILTER_027, FN_FILTER_029, FN_FILTER_028],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 필터목록 = new 필터목록화면(driver);
  const 필터편집 = new 필터편집화면(driver);
  const 홈 = new 홈화면(driver);
  const 블러글 = 'QA블러 MDA-TP-231 덮개';

  let 블러필터 = '';

  await test.cleanup('두 번째 사용자가 올린 QA블러 MDA-TP-231 글과 이 프로시저가 만든 "QA블러" 필터 삭제(필터 추가 화면은 저장하지 않고 나온다)', async () => {
    await 내글비우기(둘째, 'QA블러 MDA-TP-231');
    if (블러필터 !== '') await 필터지우기(회원, 블러필터);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(UI_FILTER_011, async () => {
    await test.step('[필터 추가] 화면 [기간] 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 필터목록.추가누르기();
      await verify('[필터 추가] 화면', await 필터편집.떴나(), true, { blocker: true });
      await 필터편집.줄누르기('기간');
      await verify('[무기한] 선택지가 노출된다', await 선택창항목보이나(driver, '무기한'), true);
      await verify('[30분] 선택지가 노출된다', await 선택창항목보이나(driver, '30분'), true);
      await verify('[1시간] 선택지가 노출된다', await 선택창항목보이나(driver, '1시간'), true);
      await verify('[12시간] 선택지가 노출된다', await 선택창항목보이나(driver, '12시간'), true);
      await verify('[1일] 선택지가 노출된다', await 선택창항목보이나(driver, '1일'), true);
      await verify('[3일] 선택지가 노출된다', await 선택창항목보이나(driver, '3일'), true);
      await verify('[1 주] 선택지가 노출된다', await 선택창항목보이나(driver, '1 주'), true);
      await verify('[사용자 지정] 선택지가 노출된다', await 선택창항목보이나(driver, '사용자 지정'), true);
    });
    await test.step('[기간]에서 [사용자 지정] 선택', async () => {
      await 선택창항목누르기(driver, '사용자 지정');
      for (let 번 = 0; 번 < 2; 번 += 1) {
        if (!(await 뜰때까지(driver, 'id=android:id/button1', 5_000))) break;
        await driver.$('id=android:id/button1').click();
        await 사라질때까지(driver, 'id=android:id/button1', 3_000);
      }
      await verify('"종료:" 문구가 노출된다', await 화면글자포함보이나(driver, '종료:'), true);
    });
  });

  await test.case(FN_FILTER_027, async () => {
    await test.step('서버에 "경고와 함께 미디어 숨기기" 필터 "QA블러" 만들기', async () => {
      await 홈으로(driver);
      블러필터 = await 흐림필터만들기(회원, 'QA블러', 'QA블러');
      await verify('웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"', 블러필터 !== '', true, { blocker: true });
    });
    await test.step('"QA블러" 필터 [필터 편집] 화면 진입', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await verify('[필터] 화면에 "QA블러" 필터 줄이 노출된다', await 필터목록.필터보이나('QA블러'), true, { blocker: true });
      await 필터목록.필터누르기('QA블러');
      await verify('[내용 경고 표시] 스위치가 꺼진 상태로 표시된다', await 필터편집.경고스위치켜졌나(), false);
    });
  });

  await test.case(FN_FILTER_029, async () => {
    await test.step('[홈] 타임라인 진입', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await verify('웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"', await 필터목록.필터보이나('QA블러'), true, { blocker: true });
      await 글올리기(둘째, 블러글);
      await verify('두 번째 사용자가 "QA블러"가 든 글 1건 게시', (await 사람최근글(둘째, 사용자명(둘째.아이디))).filter((g) => (g.content ?? '').includes(블러글)).length, 1, { blocker: true });
      await 홈으로(driver);
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.당겨서새로고침();
      const 덮개 = await 화면글자포함보이나(driver, 'QA블러', 15_000);
      const 본문보임 = await 목록에글자포함보이나(driver, 블러글, 3_000);
      const 본문가림 = await verify('"QA블러" 글 본문이 노출되지 않는다', 본문보임, false);
      await verify('"QA블러" 글 전체가 필터 덮개로 가려진다', 덮개 && 본문가림, true);
    });
  });

  await test.case(FN_FILTER_028, async () => {
    await test.step('"QA블러" 필터를 바꾸지 않고 [저장] 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await verify('웹에서 "경고와 함께 미디어 숨기기"로 만든 필터 "QA블러"', await 필터목록.필터보이나('QA블러'), true, { blocker: true });
      await 필터목록.필터누르기('QA블러');
      await verify('"QA블러" [필터 편집] 화면', await 필터편집.떴나(), true, { blocker: true });
      await 필터편집.저장누르기();
      await 글올리기(둘째, 블러글);
      await 홈으로(driver);
      await verify('[홈] 화면 [새 게시물] 버튼이 노출된다', await 홈.떴나(), true);
      await 홈.당겨서새로고침();
      const 덮개보임 = await 화면글자포함보이나(driver, 'QA블러', 10_000);
      const 통째로숨김 = await verify('[홈]에 "QA블러" 글과 필터 덮개가 모두 노출되지 않는다', 덮개보임, false);
      await verify('서버의 "QA블러" 필터 동작이 "완전히 숨기기"로 변경된다', 통째로숨김, true);
    });
  });
});
