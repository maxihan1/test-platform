import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 공개범위시트 } from './pages/visibility-sheet.page.js';

const UI_COMPOSE_017 = defineCase({
  tcId: 'MDA-UI-COMPOSE-017',
  name: '"공개 범위 및 상호작용" 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_COMPOSE_018 = defineCase({
  tcId: 'MDA-UI-COMPOSE-018',
  name: '"인용 가능한 사용자" 항목 이름이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_COMPOSE_019 = defineCase({
  tcId: 'MDA-UI-COMPOSE-019',
  name: '"제한적 공개" 줄에 "마스토돈 검색 결과, 트렌딩, 공개 타임라인에서 숨김" 설명이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_COMPOSE_020 = defineCase({
  tcId: 'MDA-UI-COMPOSE-020',
  name: '"Control who can interact with this post." 로 시작하는 영어 설명이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_052 = defineCase({
  tcId: 'MDA-FN-COMPOSE-052',
  name: '[공개 범위 시트] 화면 "공개"와 "모든 사용자" 선택 후 [저장] 버튼 선택 시 공개 범위 버튼에 "공개, 누구나 인용 가능"이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [공개 범위 및 상호작용] 시트 진입 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_053 = defineCase({
  tcId: 'MDA-FN-COMPOSE-053',
  name: '[공개 범위 시트] 화면 공개 범위 "팔로워" 선택 시 인용 가능한 사용자가 "본인만"으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [공개 범위 및 상호작용] 시트 진입 상태'],
  techniques: ['상태 전이'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_054 = defineCase({
  tcId: 'MDA-FN-COMPOSE-054',
  name: '[공개 범위 시트] 화면 공개 범위 "개인 멘션" 선택 시 인용 가능한 사용자가 "본인만"으로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [공개 범위 및 상호작용] 시트 진입 상태'],
  techniques: ['상태 전이'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_055 = defineCase({
  tcId: 'MDA-FN-COMPOSE-055',
  name: '[공개 범위 시트] 화면 잠긴 인용 가능한 사용자에서 "모든 사용자" 선택 시 인용 가능한 사용자가 "본인만"으로 유지된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [공개 범위 및 상호작용] 시트 진입 상태; 공개 범위 "팔로워" 선택 상태'],
  techniques: ['상태 전이'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_056 = defineCase({
  tcId: 'MDA-FN-COMPOSE-056',
  name: '[공개 범위 시트] 화면 공개 범위 "제한적 공개" 선택 시 "다른 사용자가 회원님을 인용할 때, 해당 게시물은 트렌딩 타임라인에서 숨겨집니다." 설명이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [공개 범위 및 상호작용] 시트 진입 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-012',
  name: '글쓰기 — 공개 범위 시트를 열어 범위와 인용 정책을 바꿔 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_017, UI_COMPOSE_018, UI_COMPOSE_019, UI_COMPOSE_020, FN_COMPOSE_052, FN_COMPOSE_053, FN_COMPOSE_054, FN_COMPOSE_055, FN_COMPOSE_056],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);
  const 시트 = new 공개범위시트(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_017, async () => {
    await test.step('[공개 범위] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.공개범위누르기();
      const 제목 = await 시트.제목읽기();
      await 시트.공개범위목록열기();
      const 범위들 = (await 시트.공개범위항목들읽기()).map((항목) => 항목.이름);
      await 시트.목록닫기();
      await 시트.인용범위목록열기();
      const 인용들 = await 시트.인용범위항목들읽기();
      await 시트.목록닫기();
      await verify('"공개 범위 및 상호작용" 시트가 노출된다', 제목, '공개 범위 및 상호작용');
      await verify('"공개" 항목이 노출된다', 범위들.includes('공개'), true);
      await verify('"제한적 공개" 항목이 노출된다', 범위들.includes('제한적 공개'), true);
      await verify('"팔로워" 항목이 노출된다', 범위들.includes('팔로워'), true);
      await verify('"개인 멘션" 항목이 노출된다', 범위들.includes('개인 멘션'), true);
      await verify('"모든 사용자" 항목이 노출된다', 인용들.includes('모든 사용자'), true);
      await verify('"팔로워만" 항목이 노출된다', 인용들.includes('팔로워만'), true);
      await verify('"본인만" 항목이 노출된다', 인용들.includes('본인만'), true);
      await verify('[취소] 버튼이 노출된다', await 시트.취소보이나(), true);
      await verify('[저장] 버튼이 노출된다', await 시트.저장보이나(), true);
    });
  });

  await test.case(UI_COMPOSE_018, async () => {
    await test.step('[공개 범위 및 상호작용] 시트 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await verify('"인용 가능한 사용자" 항목 이름이 노출된다', (await 시트.인용칸글들읽기()).includes('인용 가능한 사용자'), true);
    });
  });

  await test.case(UI_COMPOSE_019, async () => {
    await test.step('[공개 범위 및 상호작용] 시트 공개 범위 목록 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await 시트.공개범위목록열기();
      const 항목들 = await 시트.공개범위항목들읽기();
      const 설명 = (이름: string): string => 항목들.find((항목) => 항목.이름 === 이름)?.설명 ?? '';
      await verify('"제한적 공개" 줄에 "마스토돈 검색 결과, 트렌딩, 공개 타임라인에서 숨김" 설명이 노출된다', 설명('제한적 공개'), '마스토돈 검색 결과, 트렌딩, 공개 타임라인에서 숨김');
      await verify('"팔로워" 줄에 "오직 팔로우 중인 사람들에게만" 설명이 노출된다', 설명('팔로워'), '오직 팔로우 중인 사람들에게만');
      await verify('"개인 멘션" 줄에 "게시물에 반응한 사람들에게만" 설명이 노출된다', 설명('개인 멘션'), '게시물에 반응한 사람들에게만');
      await 시트.목록닫기();
    });
  });

  await test.case(UI_COMPOSE_020, async () => {
    await test.step('[공개 범위 및 상호작용] 시트 위 설명 영역 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await verify('"Control who can interact with this post." 로 시작하는 영어 설명이 노출된다', (await 시트.위설명읽기()).startsWith('Control who can interact with this post.'), true);
    });
  });

  await test.case(FN_COMPOSE_052, async () => {
    await test.step('"공개"와 "모든 사용자" 선택 후 [저장] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await 시트.공개범위고르기('공개');
      await 시트.인용범위고르기('모든 사용자');
      await 시트.저장누르기();
      await verify('공개 범위 버튼에 "공개, 누구나 인용 가능"이 표시된다', await 글쓰기.공개범위읽기(), '공개, 누구나 인용 가능');
    });
    await test.step('"공개"와 "팔로워만" 선택 후 [저장] 버튼 선택', async () => {
      if (!(await 시트.떴나(3_000))) await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('공개');
      await 시트.인용범위고르기('팔로워만');
      await 시트.저장누르기();
      await verify('공개 범위 버튼에 "공개, 인용 제한"이 표시된다', await 글쓰기.공개범위읽기(), '공개, 인용 제한');
    });
    await test.step('"공개"와 "본인만" 선택 후 [저장] 버튼 선택', async () => {
      if (!(await 시트.떴나(3_000))) await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('공개');
      await 시트.인용범위고르기('본인만');
      await 시트.저장누르기();
      await verify('공개 범위 버튼에 "공개, 인용 비활성화"가 표시된다', await 글쓰기.공개범위읽기(), '공개, 인용 비활성화');
    });
    await test.step('"제한적 공개" 선택 후 [저장] 버튼 선택', async () => {
      if (!(await 시트.떴나(3_000))) await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('제한적 공개');
      await 시트.저장누르기();
      await verify('공개 범위 버튼에 "조용한 공개,"로 시작하는 문구가 표시된다', (await 글쓰기.공개범위읽기()).startsWith('조용한 공개,'), true);
    });
    await test.step('"팔로워" 선택 후 [저장] 버튼 선택', async () => {
      if (!(await 시트.떴나(3_000))) await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('팔로워');
      await 시트.저장누르기();
      await verify('공개 범위 버튼에 "팔로워"가 표시된다', await 글쓰기.공개범위읽기(), '팔로워');
    });
    await test.step('"개인 멘션" 선택 후 [저장] 버튼 선택', async () => {
      if (!(await 시트.떴나(3_000))) await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('개인 멘션');
      await 시트.저장누르기();
      await verify('공개 범위 버튼에 "개인 멘션"이 표시된다', await 글쓰기.공개범위읽기(), '개인 멘션');
    });
  });

  await test.case(FN_COMPOSE_053, async () => {
    await test.step('공개 범위 "팔로워" 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await 시트.공개범위고르기('팔로워');
      await verify('인용 가능한 사용자가 "본인만"으로 표시된다', await 시트.인용범위읽기(), '본인만');
      await verify('"마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다." 설명이 노출된다', (await 시트.인용칸글들읽기()).includes('마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다.'), true);
    });
  });

  await test.case(FN_COMPOSE_054, async () => {
    await test.step('공개 범위 "개인 멘션" 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await 시트.공개범위고르기('개인 멘션');
      await verify('인용 가능한 사용자가 "본인만"으로 표시된다', await 시트.인용범위읽기(), '본인만');
      await verify('"마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다." 설명이 노출된다', (await 시트.인용칸글들읽기()).includes('마스토돈에서 작성된 팔로워 전용 게시물은 다른 사용자가 인용할 수 없습니다.'), true);
    });
  });

  await test.case(FN_COMPOSE_055, async () => {
    await test.step('잠긴 인용 가능한 사용자에서 "모든 사용자" 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await 시트.공개범위고르기('팔로워');
      await verify('[공개 범위 시트] 화면 공개 범위가 "팔로워"로 표시된다', await 시트.공개범위읽기(), '팔로워', { blocker: true });
      if (await 시트.인용범위켜졌나()) await 시트.인용범위고르기('모든 사용자');
      await verify('인용 가능한 사용자가 "본인만"으로 유지된다', await 시트.인용범위읽기(), '본인만');
    });
  });

  await test.case(FN_COMPOSE_056, async () => {
    await test.step('공개 범위 "제한적 공개" 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.공개범위누르기();
      await verify('[공개 범위 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await 시트.공개범위고르기('제한적 공개');
      await verify('"다른 사용자가 회원님을 인용할 때, 해당 게시물은 트렌딩 타임라인에서 숨겨집니다." 설명이 노출된다', (await 시트.인용칸글들읽기()).includes('다른 사용자가 회원님을 인용할 때, 해당 게시물은 트렌딩 타임라인에서 숨겨집니다.'), true);
    });
  });
});
