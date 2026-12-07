import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 스크롤해서찾기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 범위항목보이나, 선택창항목보일때까지 } from './helpers/list-filter.helper.js';
import { 선택창항목누르기, 필터목록열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 뮤트단어화면 } from './pages/mute-word.page.js';

const UI_FILTER_001 = defineCase({
  tcId: 'MDA-UI-FILTER-001',
  name: '[스포일러] 필터 줄에 "활성 사용자" 상태가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러"; 시드 필터 "광고"'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_FILTER_003 = defineCase({
  tcId: 'MDA-UI-FILTER-003',
  name: '[필터 추가] 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러"; 시드 필터 "광고"'],
  params: z.object({}),
  expected: null,
});

const UI_FILTER_005 = defineCase({
  tcId: 'MDA-UI-FILTER-005',
  name: '[무기한] 선택지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("종료:" 문구가 노출된다) (해 본 것: 20261206031051603-목록-계정설정-필터.json · 목록 편집 옵션 더보기 · 이 계정으로 전환 · 기간 사용자 지정 누르기 각 1~2번)',
  params: z.object({}),
  expected: null,
});

const UI_FILTER_006 = defineCase({
  tcId: 'MDA-UI-FILTER-006',
  name: '"이 필터에 해당하는 게시물은 계속 표시하지만, 내용 경고 뒤에 숨겨서 보여줌" 설명이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_FILTER_007 = defineCase({
  tcId: 'MDA-UI-FILTER-007',
  name: '[홈 & 리스트] 선택지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_FILTER_004 = defineCase({
  tcId: 'MDA-UI-FILTER-004',
  name: '"를 뮤트"로 끝나는 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 필터 "스포일러" [필터 편집] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_FILTER_002 = defineCase({
  tcId: 'MDA-UI-FILTER-002',
  name: '기간이 끝난 필터 줄에 "비활성 사용자" 상태가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 기간이 끝난 필터 1건'],
  held: '보류 — 기간이 만료된 필터 시드 없음 (해 본 것: 20261205105721284-설정필터목록.json · 설정 필터 화면 열기 1번)',
  params: z.object({
    만료필터제목: z.string().describe('기간이 끝난 필터 제목'),
  }),
  expected: null,
});

const UI_FILTER_008 = defineCase({
  tcId: 'MDA-UI-FILTER-008',
  name: '[뮤트할 단어 추가] 창 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면', '일반 회원 로그인 상태; [뮤트할 단어 추가] 창'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-167',
  name: '필터 목록과 편집 화면을 열어 항목 · 기간 · 범위 선택지와 단어 추가 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_FILTER_001, UI_FILTER_003, UI_FILTER_006, UI_FILTER_007, UI_FILTER_004, UI_FILTER_008, UI_FILTER_005, UI_FILTER_002],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 목록 = new 필터목록화면(driver);
  const 편집 = new 필터편집화면(driver);
  const 단어 = new 뮤트단어화면(driver);

  await test.cleanup('치울 것 없음(필터를 열어 보기만 하고 저장하지 않는다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_FILTER_001, async () => {
    await test.step('[필터] 화면 진입', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await verify('[필터] 화면이 노출된다', await 목록.떴나(), true, { blocker: true });
      await verify('[스포일러] 필터 줄에 "활성 사용자" 상태가 표시된다', await 목록.필터상태읽기('스포일러'), '활성 사용자');
      await verify('[광고] 필터 줄이 노출된다', await 목록.필터보이나('광고'), true);
      await verify('[필터 추가] 버튼이 노출된다', await 목록.추가버튼보이나(), true);
    });
  });

  await test.case(UI_FILTER_003, async () => {
    await test.step('[필터 추가] 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await verify('[필터 추가] 제목이 노출된다', await 편집.화면제목읽기(), '필터 추가');
      await verify('도구 줄 메뉴에 [저장]이 노출된다', await 편집.저장보이나(), true);
      await verify('[제목] 입력칸이 노출된다', await 편집.제목칸보이나(), true);
      await verify('[기간] 항목이 노출된다', await 편집.줄보이나('기간'), true);
      await verify('[뮤트된 단어] 항목이 노출된다', await 편집.줄보이나('뮤트된 단어'), true);
      await verify('[내용 경고 표시] 스위치가 노출된다', await 편집.경고스위치보이나(), true);
    });
    await test.step('[스포일러] 필터 줄 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 제목이 노출된다', await 편집.화면제목읽기(), '필터 편집');
      await verify('[필터 삭제] 버튼이 노출된다', await 편집.삭제줄보이나(), true);
    });
  });

  await test.case(UI_FILTER_006, async () => {
    await test.step('[필터 추가] 화면 [내용 경고 표시] 줄까지 스크롤', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 스크롤해서찾기(driver, '내용 경고 표시', { 목록: 'list' });
      await verify(
        '"이 필터에 해당하는 게시물은 계속 표시하지만, 내용 경고 뒤에 숨겨서 보여줌" 설명이 노출된다',
        await 편집.안내보이나('이 필터에 해당하는 게시물은 계속 표시하지만, 내용 경고 뒤에 숨겨서 보여줌'),
        true,
      );
    });
  });

  await test.case(UI_FILTER_007, async () => {
    await test.step('[필터 추가] 화면 범위 항목 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('를 뮤트');
      await verify('[홈 & 리스트] 선택지가 노출된다', await 범위항목보이나(driver, '홈 & 리스트', 10_000), true);
      await verify('[알림] 선택지가 노출된다', await 범위항목보이나(driver, '알림'), true);
      await verify('[공개 타임라인] 선택지가 노출된다', await 범위항목보이나(driver, '공개 타임라인'), true);
      await verify('[스레드 & 답글] 선택지가 노출된다', await 범위항목보이나(driver, '스레드 & 답글'), true);
      await verify('[프로필] 선택지가 노출된다', await 범위항목보이나(driver, '프로필'), true);
      await driver.back();
    });
  });

  await test.case(UI_FILTER_004, async () => {
    await test.step('[스포일러] 필터 편집 화면 아래로 스크롤', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.필터누르기('스포일러');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 스크롤해서찾기(driver, '를 뮤트', { 목록: 'list' });
      await verify('"를 뮤트"로 끝나는 문구가 노출된다', await 편집.줄보이나('를 뮤트'), true);
    });
  });

  await test.case(UI_FILTER_008, async () => {
    await test.step('[뮤트된 단어]에서 단어 추가 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('뮤트된 단어');
      await 단어.떴나();
      await 단어.추가누르기();
      await verify('[뮤트할 단어 추가] 창 제목이 노출된다', await 단어.단어창떴나(), true);
      await verify('입력칸에 "단어 또는 어구" 힌트가 노출된다', await 단어.단어칸읽기(), '단어 또는 어구');
    });
    await test.step('[도움말] 선택', async () => {
      await 단어.도움말누르기();
      await verify('"단어는 대소문자를 구분하지 않으며, 전체 단어 단위로만 일치합니다."로 시작하는 안내가 노출된다', await 단어.창글자보이나('단어는 대소문자를 구분하지 않으며, 전체 단어 단위로만 일치합니다.'), true);
      await driver.back();
    });
  });

  await test.case(UI_FILTER_005, async () => {
    await test.step('[필터 추가] 화면 [기간] 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.줄누르기('기간');
      await verify('[무기한] 선택지가 노출된다', await 선택창항목보일때까지(driver, '무기한'), true);
      await verify('[30분] 선택지가 노출된다', await 선택창항목보일때까지(driver, '30분'), true);
      await verify('[1시간] 선택지가 노출된다', await 선택창항목보일때까지(driver, '1시간'), true);
      await verify('[12시간] 선택지가 노출된다', await 선택창항목보일때까지(driver, '12시간'), true);
      await verify('[1일] 선택지가 노출된다', await 선택창항목보일때까지(driver, '1일'), true);
      await verify('[3일] 선택지가 노출된다', await 선택창항목보일때까지(driver, '3일'), true);
      await verify('[1 주] 선택지가 노출된다', await 선택창항목보일때까지(driver, '1 주'), true);
      await verify('[사용자 지정] 선택지가 노출된다', await 선택창항목보일때까지(driver, '사용자 지정'), true);
    });
    await test.step('[기간]에서 [사용자 지정] 선택', async () => {
      await 선택창항목누르기(driver, '사용자 지정');
      await verify('"종료:" 문구가 노출된다', await 편집.안내보이나('종료:', 10_000), true);
    });
  });

  await test.case(UI_FILTER_002, async ({ params: 칸 }) => {
    await test.step('기간이 끝난 필터가 있는 [필터] 화면 진입', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await verify('[필터] 화면이 노출된다', await 목록.떴나(), true, { blocker: true });
      await verify('기간이 끝난 필터 줄에 "비활성 사용자" 상태가 표시된다', await 목록.필터상태읽기(칸.만료필터제목), '비활성 사용자');
    });
  });
});
