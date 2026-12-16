import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 앱id, 목록안글자 } from './helpers/app.helper.js';
import { 범위고르기 } from './helpers/list-filter.helper.js';
import { 시스템토스트읽기 } from './helpers/onboarding.helper.js';
import { 앱필터지우기, 필터목록열기, 확인창글보이나, 확인창있으면누르기, 확인창제목읽기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 필터편집화면 } from './pages/filter-edit.page.js';
import { 필터목록화면 } from './pages/filters.page.js';
import { 뮤트단어화면 } from './pages/mute-word.page.js';

async function 필터줄수(driver: AppDriver): Promise<number> {
  await 뜰때까지(driver, 목록안글자('스포일러'), 15_000);
  return (await 글자들(driver, 앱id('title'))).length;
}

async function 필터추가에머무나(driver: AppDriver): Promise<boolean> {
  if (await new 필터목록화면(driver).떴나(5_000)) return false;
  return new 필터편집화면(driver).저장보이나(1_000);
}

const FN_FILTER_003 = defineCase({
  tcId: 'MDA-FN-FILTER-003',
  name: '[필터 편집] 화면 [제목] 입력칸 비움 상태에서 [저장] 선택 시 "비워둘 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_FILTER_004 = defineCase({
  tcId: 'MDA-FN-FILTER-004',
  name: '[필터 편집] 화면 [제목] 입력칸에 공백 3자 입력 후 [저장] 선택 시 [저장] 후 [필터 추가] 화면에 머물고 오류 토스트가 노출되며 필터가 만들어지지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    공백제목: z.string().min(1).describe('넣을 제목 — 공백만 1자 이상').default('   '),
  }),
  expected: null,
});

const FN_FILTER_009 = defineCase({
  tcId: 'MDA-FN-FILTER-009',
  name: '[필터 추가] 화면 범위에서 [홈 & 리스트] · [알림] 2개 선택 시 범위가 "홈 & 리스트과 알림"으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_010 = defineCase({
  tcId: 'MDA-FN-FILTER-010',
  name: '[필터 추가] 화면 범위에서 [홈 & 리스트] · [알림] · [공개 타임라인] 3개 선택 시 범위가 "홈 & 리스트, 알림, 및 공개 타임라인"으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_011 = defineCase({
  tcId: 'MDA-FN-FILTER-011',
  name: '[필터 추가] 화면 범위에서 [홈 & 리스트] · [알림] · [공개 타임라인] · [스레드 & 답글] 4개 선택 시 범위가 "홈 & 리스트, 알림 및 2개 더보기"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_FILTER_010 = defineCase({
  tcId: 'MDA-UI-FILTER-010',
  name: '["QA 필터" 필터를 삭제하시겠습니까?] 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 앱에서 저장한 필터 "QA 필터"'],
  params: z.object({}),
  expected: null,
});

const FN_FILTER_005 = defineCase({
  tcId: 'MDA-FN-FILTER-005',
  name: '[필터 추가] 화면 뮤트할 단어 "qa스포" · "qa광고" 2개 추가 시 [뮤트된 단어] 줄이 "2 뮤트된 단어 또는 문구"로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면 제목 "QA 필터" 입력 상태'],
  params: null,
  expected: null,
});

const FN_FILTER_016 = defineCase({
  tcId: 'MDA-FN-FILTER-016',
  name: '[뮤트할 단어 추가] 창에 "qa스포" 다시 입력 시 "이미 목록에 있음" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 뮤트할 단어 "qa스포" 추가 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const UI_FILTER_009 = defineCase({
  tcId: 'MDA-UI-FILTER-009',
  name: '["qa광고" 단어를 삭제하시겠습니까?] 확인 팝업이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 뮤트할 단어 "qa스포" · "qa광고" 추가 상태'],
  params: null,
  expected: null,
});

const FN_FILTER_026 = defineCase({
  tcId: 'MDA-FN-FILTER-026',
  name: '[필터 추가] 화면 [저장] 버튼 빠르게 두 번 선택 시 [필터] 화면에 "QA 두번" 필터가 1건 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [필터 추가] 화면 제목 "QA 두번" 입력 상태; 뮤트할 단어 1개 추가 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-168',
  name: '새 필터를 만들며 제목 · 단어 검사와 범위 표기를 보고 저장한 뒤 지운다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_FILTER_003, FN_FILTER_004, FN_FILTER_009, FN_FILTER_010, FN_FILTER_011, UI_FILTER_010, FN_FILTER_005, FN_FILTER_016, UI_FILTER_009, FN_FILTER_026],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 목록 = new 필터목록화면(driver);
  const 편집 = new 필터편집화면(driver);
  const 단어 = new 뮤트단어화면(driver);
  const 단어넣기 = async (글: string): Promise<void> => {
    await 단어.단어창열기();
    await 단어.단어칸넣기(글);
    await 단어.창확인누르기();
    await 단어.단어보이나(글, 5_000);
  };
  const 새필터단어화면 = async (제목: string): Promise<void> => {
    await 필터목록열기(driver, 회원.아이디);
    await 목록.추가누르기();
    await 편집.제목넣기(제목);
    await 편집.줄누르기('뮤트된 단어');
    await 단어.떴나();
  };

  await test.cleanup('앱에서 저장한 "QA 필터" · "QA 두번" 필터 삭제', async () => {
    await 앱필터지우기(driver, 회원.아이디, 'QA 두번');
    await 앱필터지우기(driver, 회원.아이디, 'QA 필터');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_FILTER_003, async () => {
    await test.step('[제목] 입력칸 비움 상태에서 [저장] 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.제목비우기();
      await 편집.저장누르기();
      await verify('"비워둘 수 없습니다" 문구가 노출된다', await 편집.안내보이나('비워둘 수 없습니다', 10_000), true);
    });
  });

  await test.case(FN_FILTER_004, async ({ params: 칸 }) => {
    await test.step('[제목] 입력칸에 공백 3자 입력 후 [저장] 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      const 전 = await 필터줄수(driver);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.제목넣기(칸.공백제목);
      await 편집.저장누르기();
      const 토스트 = await 시스템토스트읽기(driver, 10_000);
      const 머묾 = await 필터추가에머무나(driver);
      await 필터목록열기(driver, 회원.아이디);
      const 후 = await 필터줄수(driver);
      await verify(
        '[저장] 후 [필터 추가] 화면에 머물고 오류 토스트가 노출되며 필터가 만들어지지 않는다',
        `${토스트 === '' ? '오류 토스트 없음' : '오류 토스트 노출'} · ${머묾 ? '[필터 추가] 화면에 머묾' : '[필터 추가] 화면을 벗어남'} · 필터 ${String(후)}건`,
        `오류 토스트 노출 · [필터 추가] 화면에 머묾 · 필터 ${String(전)}건`,
      );
    });
  });

  await test.case(FN_FILTER_009, async () => {
    await test.step('범위에서 [홈 & 리스트] · [알림] 2개 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 범위고르기(driver, ['홈 & 리스트', '알림']);
      await verify('범위가 "홈 & 리스트과 알림"으로 표시된다', await 편집.줄요약읽기('를 뮤트'), '홈 & 리스트과 알림');
    });
  });

  await test.case(FN_FILTER_010, async () => {
    await test.step('범위에서 [홈 & 리스트] · [알림] · [공개 타임라인] 3개 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 범위고르기(driver, ['홈 & 리스트', '알림', '공개 타임라인']);
      await verify('범위가 "홈 & 리스트, 알림, 및 공개 타임라인"으로 표시된다', await 편집.줄요약읽기('를 뮤트'), '홈 & 리스트, 알림, 및 공개 타임라인');
    });
  });

  await test.case(FN_FILTER_011, async () => {
    await test.step('범위에서 [홈 & 리스트] · [알림] · [공개 타임라인] · [스레드 & 답글] 4개 선택', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 범위고르기(driver, ['홈 & 리스트', '알림', '공개 타임라인', '스레드 & 답글']);
      await verify('범위가 "홈 & 리스트, 알림 및 2개 더보기"로 표시된다', await 편집.줄요약읽기('를 뮤트'), '홈 & 리스트, 알림 및 2개 더보기');
    });
  });

  await test.case(UI_FILTER_010, async () => {
    await test.step('[필터 추가] 화면에서 제목 "QA 필터" 저장', async () => {
      await 필터목록열기(driver, 회원.아이디);
      await 목록.추가누르기();
      await 편집.제목넣기('QA 필터');
      await 편집.저장누르기();
      await verify('[필터] 화면에 "QA 필터" 필터 줄이 노출된다', await 목록.필터보이나('QA 필터', 15_000), true, { blocker: true });
    });
    await test.step('"QA 필터" 편집 화면 [필터 삭제] 선택', async () => {
      await 목록.필터누르기('QA 필터');
      await verify('[필터 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      await 편집.삭제누르기();
      await verify('["QA 필터" 필터를 삭제하시겠습니까?] 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '"QA 필터" 필터를 삭제하시겠습니까?');
      await verify('"이 필터는 당신의 모든 기기의 계정에서 삭제됩니다." 안내가 노출된다', await 확인창글보이나(driver, '이 필터는 당신의 모든 기기의 계정에서 삭제됩니다.'), true);
      await 확인창있으면누르기(driver);
    });
  });
  await test.case(FN_FILTER_005, async () => {
    await test.step('뮤트할 단어 "qa스포" · "qa광고" 2개 추가', async () => {
      await 새필터단어화면('QA 필터');
      await verify('[뮤트된 단어] 화면이 노출된다', await 단어.떴나(), true, { blocker: true });
      await 단어넣기('qa스포');
      await 단어넣기('qa광고');
      await 단어.위뒤로누르기();
      await verify('[뮤트된 단어] 줄이 "2 뮤트된 단어 또는 문구"로 표시된다', await 편집.줄요약읽기('뮤트된 단어'), '2 뮤트된 단어 또는 문구');
    });
  });

  await test.case(FN_FILTER_016, async () => {
    await test.step('[필터 추가] 화면에 뮤트할 단어 "qa스포" 넣기', async () => {
      await 새필터단어화면('QA 필터');
      await verify('[뮤트된 단어] 화면이 노출된다', await 단어.떴나(), true, { blocker: true });
      await 단어넣기('qa스포');
    });
    await test.step('[뮤트할 단어 추가] 창에 "qa스포" 다시 입력', async () => {
      await 단어.단어창열기();
      await 단어.단어칸넣기('qa스포');
      if (await 단어.창확인켜졌나()) await 단어.창확인누르기();
      await verify('"이미 목록에 있음" 문구가 노출된다', await 단어.창글자보이나('이미 목록에 있음'), true);
      if (await 단어.단어창떴나('뮤트할 단어 추가', 1_000)) await 단어.창취소누르기();
    });
  });

  await test.case(UI_FILTER_009, async () => {
    await test.step('[필터 추가] 화면에 뮤트할 단어 "qa스포" · "qa광고" 넣기', async () => {
      await 새필터단어화면('QA 필터');
      await verify('[뮤트된 단어] 화면이 노출된다', await 단어.떴나(), true, { blocker: true });
      await 단어넣기('qa스포');
      await 단어넣기('qa광고');
    });
    await test.step('뮤트된 단어 "qa광고" 선택 후 [삭제] 선택', async () => {
      await 단어.단어누르기('qa광고');
      await 단어.단어창떴나('뮤트된 단어 편집');
      await 단어.창삭제누르기();
      await verify('["qa광고" 단어를 삭제하시겠습니까?] 확인 팝업이 노출된다', await 확인창제목읽기(driver, 10_000), '"qa광고" 단어를 삭제하시겠습니까?');
      await 확인창있으면누르기(driver);
    });
  });

  await test.case(FN_FILTER_026, async () => {
    await test.step('[필터 추가] 화면에 제목 "QA 두번"과 뮤트할 단어 1개 넣기', async () => {
      await 새필터단어화면('QA 두번');
      await verify('[뮤트된 단어] 화면이 노출된다', await 단어.떴나(), true, { blocker: true });
      await 단어넣기('qa두번');
      await 단어.위뒤로누르기();
    });
    await test.step('[저장] 버튼 빠르게 두 번 선택', async () => {
      await 편집.저장두번누르기();
      await 목록.떴나(20_000);
      await verify('[필터] 화면에 "QA 두번" 필터가 1건 표시된다', await 목록.필터수세기('QA 두번'), 1);
    });
  });
});
