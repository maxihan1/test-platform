import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const FN_COMPOSE_021 = defineCase({
  tcId: 'MDA-FN-COMPOSE-021',
  name: '[새 게시물] 화면 투표 옵션 2에 50자 입력 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표" 입력 상태; [투표 추가] 켬 상태; 투표 옵션 1에 "사과" 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_022 = defineCase({
  tcId: 'MDA-FN-COMPOSE-022',
  name: '[새 게시물] 화면 투표 옵션 2에 51자 입력 시 [게시] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표" 입력 상태; [투표 추가] 켬 상태; 투표 옵션 1에 "사과" 입력 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_037 = defineCase({
  tcId: 'MDA-FN-COMPOSE-037',
  name: '[새 게시물] 화면 [투표 옵션 추가] 버튼 2회 선택 시 투표 옵션 입력칸이 4개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 2개 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_038 = defineCase({
  tcId: 'MDA-FN-COMPOSE-038',
  name: '[새 게시물] 화면 옵션 4개 상태에서 [투표 옵션 추가] 버튼 선택 시 투표 옵션 입력칸이 4개로 유지된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 4개 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_044 = defineCase({
  tcId: 'MDA-FN-COMPOSE-044',
  name: '[새 게시물] 화면 옵션 2 손잡이를 옵션 1 위로 끌기 시 첫 번째 투표 옵션에 "배"가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 1에 "사과" 입력 상태; 투표 옵션 2에 "배" 입력 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail(첫 번째 투표 옵션에 "배"가 표시된다) (해 본 것: 20261206031758216-글쓰기-투표-첨부-c.json · 투표 옵션 손잡이 끌기 2번 · 사진 첨부 1번)',
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_023 = defineCase({
  tcId: 'MDA-FN-COMPOSE-023',
  name: '[새 게시물] 화면 투표 옵션 1에 60자 입력 시 투표 옵션 1 입력칸 테두리가 빨간색으로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 입력칸 테두리 색은 화면 요소 속성으로 읽히지 않는다 (해 본 것: 20261205104114917-투표칸테두리.json · 투표 옵션 60자 입력 1번)',
  params: z.object({
    옵션: z.string().length(60).describe('투표 옵션 1에 넣을 글 — 60자').default('가'.repeat(60)),
  }),
  expected: null,
});

const FN_COMPOSE_042 = defineCase({
  tcId: 'MDA-FN-COMPOSE-042',
  name: '옵션 2개 상태에서 옵션 2 손잡이를 삭제 영역으로 끌기 시 투표 옵션 입력칸이 2개로 유지된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 2개 상태'],
  techniques: ['경계값 분석'],
  held: '보류 — 투표 옵션 손잡이를 끄는 동안에만 뜨는 삭제 영역의 주소를 읽을 수 없다. 손잡이를 하단으로 끌어도 옵션이 삭제되지 않았다 (해 본 것: 20261205104136954-투표옵션끌어삭제.json · 손잡이 끌기 1번)',
  params: null,
  expected: null,
});

const FN_COMPOSE_043 = defineCase({
  tcId: 'MDA-FN-COMPOSE-043',
  name: '옵션 3개 상태에서 옵션 3 손잡이를 삭제 영역으로 끌기 시 투표 옵션 입력칸이 2개 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태; 투표 옵션 3개 상태'],
  techniques: ['경계값 분석'],
  held: '보류 — 투표 옵션 손잡이를 끄는 동안에만 뜨는 삭제 영역의 주소를 읽을 수 없다. 손잡이를 하단으로 끌어도 옵션이 삭제되지 않았다 (해 본 것: 20261205104136954-투표옵션끌어삭제.json · 손잡이 끌기 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-010',
  name: '글쓰기 — 투표를 붙여 옵션 수와 옵션 글자 수 규칙을 본다 후반',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_021, FN_COMPOSE_022, FN_COMPOSE_037, FN_COMPOSE_038, FN_COMPOSE_044, FN_COMPOSE_023, FN_COMPOSE_042, FN_COMPOSE_043],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(FN_COMPOSE_021, async () => {
    await test.step('투표 옵션 2에 50자 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 투표');
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션넣기(1, '사과');
      await verify('[새 게시물] 화면 투표 옵션 1에 "사과"가 표시된다', await 글쓰기.투표.옵션읽기(1), '사과', { blocker: true });
      await 글쓰기.투표.옵션넣기(2, '가'.repeat(50));
      await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
    });
  });

  await test.case(FN_COMPOSE_022, async () => {
    await test.step('투표 옵션 2에 51자 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 투표');
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션넣기(1, '사과');
      await verify('[새 게시물] 화면 투표 옵션 1에 "사과"가 표시된다', await 글쓰기.투표.옵션읽기(1), '사과', { blocker: true });
      await 글쓰기.투표.옵션넣기(2, '가'.repeat(51));
      await verify('[게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
    });
  });

  await test.case(FN_COMPOSE_037, async () => {
    await test.step('[투표 옵션 추가] 버튼 2회 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 2개 표시된다', await 글쓰기.투표.옵션수(), 2, { blocker: true });
      await 글쓰기.투표.옵션추가누르기();
      await 글쓰기.투표.옵션추가누르기();
      await verify('투표 옵션 입력칸이 4개 표시된다', await 글쓰기.투표.옵션수(), 4);
    });
  });

  await test.case(FN_COMPOSE_038, async () => {
    await test.step('옵션 4개 상태에서 [투표 옵션 추가] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션추가누르기();
      await 글쓰기.투표.옵션추가누르기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 4개 표시된다', await 글쓰기.투표.옵션수(), 4, { blocker: true });
      if (await 글쓰기.투표.옵션추가보이나()) await 글쓰기.투표.옵션추가누르기();
      await verify('투표 옵션 입력칸이 4개로 유지된다', await 글쓰기.투표.옵션수(), 4);
    });
  });

  await test.case(FN_COMPOSE_044, async () => {
    await test.step('옵션 2 손잡이를 옵션 1 위로 끌기', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await 글쓰기.투표.옵션넣기(1, '사과');
      await 글쓰기.투표.옵션넣기(2, '배');
      await verify('[새 게시물] 화면 투표 옵션 2에 "배"가 표시된다', await 글쓰기.투표.옵션읽기(2), '배', { blocker: true });
      await 글쓰기.투표.옵션끌기(2, 1);
      await verify('첫 번째 투표 옵션에 "배"가 표시된다', await 글쓰기.투표.옵션읽기(1), '배');
    });
  });

  await test.case(FN_COMPOSE_023, async ({ params: 입력 }) => {
    await test.step('투표 옵션 1에 60자 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 2개 표시된다', await 글쓰기.투표.옵션수(), 2, { blocker: true });
      await 글쓰기.투표.옵션넣기(1, 입력.옵션);
      await verify('투표 옵션 1 입력칸 테두리가 빨간색으로 변경된다', '테두리 색은 화면 요소 속성으로 안 읽힘', '빨간색');
    });
  });

  await test.case(FN_COMPOSE_042, async () => {
    await test.step('옵션 2개 상태에서 옵션 2 손잡이를 삭제 영역으로 끌기', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('투표 옵션 입력칸이 2개로 유지된다', false, true);
    });
  });

  await test.case(FN_COMPOSE_043, async () => {
    await test.step('옵션 3개 상태에서 옵션 3 손잡이를 삭제 영역으로 끌기', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('투표 옵션 입력칸이 2개 표시된다', false, true);
    });
  });
});
