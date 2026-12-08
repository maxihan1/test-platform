import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 새게시물새로열기 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';

const UI_COMPOSE_010 = defineCase({
  tcId: 'MDA-UI-COMPOSE-010',
  name: '"옵션 1" 힌트 입력칸이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_COMPOSE_011 = defineCase({
  tcId: 'MDA-UI-COMPOSE-011',
  name: '"5분" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태'],
  params: z.object({}),
  expected: null,
});

const UI_COMPOSE_012 = defineCase({
  tcId: 'MDA-UI-COMPOSE-012',
  name: '"선택해 주세요" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; [투표 추가] 켬 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_040 = defineCase({
  tcId: 'MDA-FN-COMPOSE-040',
  name: '[새 게시물] 화면 도구 줄 [투표 추가] 버튼 선택 시 [미디어 추가] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 미디어 잠금" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_019 = defineCase({
  tcId: 'MDA-FN-COMPOSE-019',
  name: '[새 게시물] 화면 투표 옵션 1에만 "사과" 입력 시 [게시] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표" 입력 상태; [투표 추가] 켬 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_020 = defineCase({
  tcId: 'MDA-FN-COMPOSE-020',
  name: '[새 게시물] 화면 투표 옵션 1에 "사과", 옵션 2에 "배" 입력 시 [게시] 버튼이 활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 투표" 입력 상태; [투표 추가] 켬 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-009',
  name: '글쓰기 — 투표를 붙여 옵션 수와 옵션 글자 수 규칙을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_010, UI_COMPOSE_011, UI_COMPOSE_012, FN_COMPOSE_040, FN_COMPOSE_019, FN_COMPOSE_020],
});

test(procedure, async ({ driver }) => {
  const 글쓰기 = new 글쓰기화면(driver);

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_010, async () => {
    await test.step('[투표 추가] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.투표.켜기();
      await verify('"옵션 1" 힌트 입력칸이 노출된다', await 글쓰기.투표.옵션힌트읽기(1), '옵션 1');
      await verify('"옵션 2" 힌트 입력칸이 노출된다', await 글쓰기.투표.옵션힌트읽기(2), '옵션 2');
      await verify('[투표 옵션 추가] 버튼이 노출된다', await 글쓰기.투표.옵션추가보이나(), true);
      await verify('[설문 길이] 항목이 노출된다', await 글쓰기.투표.설문길이이름읽기(), '설문 길이');
      await verify('[스타일] 항목이 노출된다', await 글쓰기.투표.스타일이름읽기(), '스타일');
    });
  });

  await test.case(UI_COMPOSE_011, async () => {
    await test.step('[설문 길이] 메뉴 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 노출된다', await 글쓰기.투표.떴나(), true, { blocker: true });
      await 글쓰기.투표.설문길이메뉴열기();
      const 항목들 = await 글쓰기.투표.설문길이항목들읽기();
      await verify('"5분" 항목이 노출된다', 항목들.includes('5분'), true);
      await verify('"30분" 항목이 노출된다', 항목들.includes('30분'), true);
      await verify('"1시간" 항목이 노출된다', 항목들.includes('1시간'), true);
      await verify('"6시간" 항목이 노출된다', 항목들.includes('6시간'), true);
      await verify('"12시간" 항목이 노출된다', 항목들.includes('12시간'), true);
      await verify('"1일" 항목이 노출된다', 항목들.includes('1일'), true);
      await verify('"3일" 항목이 노출된다', 항목들.includes('3일'), true);
      await verify('"1 주" 항목이 노출된다', 항목들.includes('1 주'), true);
      await verify('"1일" 항목이 선택 상태로 표시된다', await 글쓰기.투표.설문길이선택된항목읽기(), '1일');
    });
  });

  await test.case(UI_COMPOSE_012, async () => {
    await test.step('[스타일] 메뉴 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 노출된다', await 글쓰기.투표.떴나(), true, { blocker: true });
      await 글쓰기.투표.스타일메뉴열기();
      const 항목들 = await 글쓰기.투표.스타일항목들읽기();
      await verify('"선택해 주세요" 항목이 노출된다', 항목들.includes('선택해 주세요'), true);
      await verify('"다중 선택" 항목이 노출된다', 항목들.includes('다중 선택'), true);
    });
  });

  await test.case(FN_COMPOSE_040, async () => {
    await test.step('도구 줄 [투표 추가] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 미디어 잠금');
      await verify('[새 게시물] 화면 본문 입력칸에 "QA 미디어 잠금"이 표시된다', await 글쓰기.본문읽기(), 'QA 미디어 잠금', { blocker: true });
      await 글쓰기.투표.켜기();
      await verify('[미디어 추가] 버튼이 비활성화된다', await 글쓰기.도구버튼켜졌나('미디어 추가'), false);
    });
  });

  await test.case(FN_COMPOSE_019, async () => {
    await test.step('투표 옵션 1에만 "사과" 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 투표');
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 노출된다', await 글쓰기.투표.떴나(), true, { blocker: true });
      await 글쓰기.투표.옵션넣기(1, '사과');
      await verify('[게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
    });
  });

  await test.case(FN_COMPOSE_020, async () => {
    await test.step('투표 옵션 1에 "사과", 옵션 2에 "배" 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 투표');
      await 글쓰기.투표.켜기();
      await verify('[새 게시물] 화면에 투표 옵션 입력칸이 노출된다', await 글쓰기.투표.떴나(), true, { blocker: true });
      await 글쓰기.투표.옵션넣기(1, '사과');
      await 글쓰기.투표.옵션넣기(2, '배');
      await verify('[게시] 버튼이 활성화된다', await 글쓰기.게시켜졌나(), true);
    });
  });
});
