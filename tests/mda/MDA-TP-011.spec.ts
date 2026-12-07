import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 안드로이드버전 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 내글언어기다려읽기, 새게시물새로열기 } from './helpers/compose.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 언어선택창 } from './pages/language-sheet.page.js';

const UI_COMPOSE_015 = defineCase({
  tcId: 'MDA-UI-COMPOSE-015',
  name: '"언어" 제목 선택 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_COMPOSE_016 = defineCase({
  tcId: 'MDA-UI-COMPOSE-016',
  name: '첫 줄에 "한국어"가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_046 = defineCase({
  tcId: 'MDA-FN-COMPOSE-046',
  name: '[언어 선택 창] 화면 기기 언어가 한국어인 채 [언어] 버튼 선택 시 "시스템" 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 기기 언어 한국어 상태; [새 게시물] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_048 = defineCase({
  tcId: 'MDA-FN-COMPOSE-048',
  name: '[언어 선택 창] 화면 본문 입력 후 [언어] 버튼 선택 시 "감지된" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 10 이상 디바이스; [새 게시물] 화면; 본문 입력칸에 "오늘은 날씨가 맑아서 산책을 했습니다" 입력 상태'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(UNREAD) (해 본 것: 20261206040310446-글쓰기-영상-언어-파일.json · 언어 창 · 영상 첨부 · 파일 선택기 열기 각 1번)',
  techniques: ['결정 테이블'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_049 = defineCase({
  tcId: 'MDA-FN-COMPOSE-049',
  name: '[언어 선택 창] 화면 본문 비운 채 [언어] 버튼 선택 시 "감지된" 줄이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; Android 10 이상 디바이스; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['결정 테이블'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_050 = defineCase({
  tcId: 'MDA-FN-COMPOSE-050',
  name: '[언어 선택 창] 화면 숫자만 입력한 채 [언어] 버튼 선택 시 "언어를 감지할 수 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "12345 67890" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_051 = defineCase({
  tcId: 'MDA-FN-COMPOSE-051',
  name: '[새 게시물] 화면 언어 선택 없이 [게시] 버튼 선택 시 게시된 글의 언어가 한국어로 저장된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 언어 기본 글" 입력 상태; 언어 선택 안 한 상태'],
  params: z.object({
    본문: z.string().min(1).max(500).describe('올릴 글 — "QA 언어 기본 글"로 시작하고 "QA MDA-TP-011"이 든 한국어 글').default('QA 언어 기본 글 QA MDA-TP-011'),
  }),
  expected: null,
});

const FN_COMPOSE_047 = defineCase({
  tcId: 'MDA-FN-COMPOSE-047',
  name: '[언어 선택 창] 화면 기기 언어가 English인 채 [언어] 버튼 선택 시 "시스템" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 기기 언어 English 상태; [새 게시물] 화면'],
  techniques: ['동등 분할'],
  held: '보류 — 디바이스 언어를 변경하는 kit 도구가 없다 (해 본 것: 20261205104257683-언어선택창.json · 글쓰기 언어 창 열기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-011',
  name: '글쓰기 — 언어 선택 창을 열어 기본 언어와 감지된 언어를 보고 언어를 고르지 않은 채 게시한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_015, UI_COMPOSE_016, FN_COMPOSE_046, FN_COMPOSE_049, FN_COMPOSE_050, FN_COMPOSE_051, FN_COMPOSE_048, FN_COMPOSE_047],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 언어창 = new 언어선택창(driver);

  await test.cleanup('올린 "QA MDA-TP-011" 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-011');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_015, async () => {
    await test.step('[언어] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.도구버튼누르기('언어');
      await verify('"언어" 제목 선택 창이 노출된다', await 언어창.제목읽기(), '언어');
      await verify('[취소] 버튼이 노출된다', await 언어창.취소버튼읽기(), '취소');
    });
  });

  await test.case(UI_COMPOSE_016, async () => {
    await test.step('[언어] 선택 창 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.도구버튼누르기('언어');
      await verify('[언어 선택 창] 화면이 노출된다', await 언어창.떴나(), true, { blocker: true });
      const 위줄들 = await 언어창.위줄들읽기();
      await verify('첫 줄에 "한국어"가 표시된다', 위줄들[0]?.글 ?? '', '한국어');
      await verify('첫 줄에 "기본값" 표시가 노출된다', 위줄들[0]?.이름 ?? '', '기본값');
      await verify('첫 줄 아래에 전체 언어 목록이 표시된다', (await 언어창.전체언어들읽기()).length > 0, true);
    });
  });

  await test.case(FN_COMPOSE_046, async () => {
    await test.step('기기 언어가 한국어인 채 [언어] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.도구버튼누르기('언어');
      const 위줄들 = await 언어창.위줄들읽기();
      await verify('"시스템" 줄이 노출되지 않는다', 위줄들.some((줄) => 줄.이름 === '시스템'), false);
    });
  });

  await test.case(FN_COMPOSE_049, async () => {
    await test.step('본문 비운 채 [언어] 버튼 선택', async () => {
      await verify('디바이스 Android 버전이 10 이상이다', (await 안드로이드버전(driver)) >= 10, true, { blocker: true });
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 남은 글자 수가 500으로 표시된다', await 글쓰기.남은글자읽기(), '500', { blocker: true });
      await 글쓰기.도구버튼누르기('언어');
      const 위줄들 = await 언어창.위줄들읽기();
      await verify('"감지된" 줄이 노출되지 않는다', 위줄들.some((줄) => 줄.이름.includes('감지된')), false);
    });
  });

  await test.case(FN_COMPOSE_050, async () => {
    await test.step('숫자만 입력한 채 [언어] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('12345 67890');
      await verify('[새 게시물] 화면 본문 입력칸에 "12345 67890"이 표시된다', await 글쓰기.본문읽기(), '12345 67890', { blocker: true });
      await 글쓰기.도구버튼누르기('언어');
      const 위줄들 = await 언어창.위줄들읽기();
      await verify('"언어를 감지할 수 없습니다" 문구가 노출된다', 위줄들.some((줄) => 줄.이름 === '언어를 감지할 수 없습니다' || 줄.글 === '언어를 감지할 수 없습니다'), true);
    });
  });

  await test.case(FN_COMPOSE_051, async ({ params: 입력 }) => {
    await test.step('언어 선택 없이 [게시] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기(입력.본문);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.게시누르기();
      await verify('게시된 글의 언어가 한국어로 저장된다', await 내글언어기다려읽기(driver, 회원, 'QA MDA-TP-011'), 'ko');
    });
  });

  await test.case(FN_COMPOSE_048, async () => {
    await test.step('본문 입력 후 [언어] 버튼 선택', async () => {
      await verify('디바이스 Android 버전이 10 이상이다', (await 안드로이드버전(driver)) >= 10, true, { blocker: true });
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('오늘은 날씨가 맑아서 산책을 했습니다');
      await verify('[새 게시물] 화면 본문 입력칸에 "오늘은 날씨가 맑아서 산책을 했습니다"가 표시된다', await 글쓰기.본문읽기(), '오늘은 날씨가 맑아서 산책을 했습니다', { blocker: true });
      await 글쓰기.도구버튼누르기('언어');
      const 위줄들 = await 언어창.위줄들읽기();
      await verify('"감지된" 줄이 노출된다', 위줄들.some((줄) => 줄.이름.includes('감지된')), true);
      const 감지줄 = 위줄들.findIndex((줄) => 줄.이름.includes('언어 감지'));
      if (감지줄 < 0) await verify.unread('감지하는 동안 "언어 감지" 줄이 비활성화 상태로 표시된다', '"언어 감지" 줄');
      await verify('감지하는 동안 "언어 감지" 줄이 비활성화 상태로 표시된다', await 언어창.위줄켜졌나(감지줄 + 1), false);
    });
  });

  await test.case(FN_COMPOSE_047, async () => {
    await test.step('기기 언어가 English인 채 [언어] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.도구버튼누르기('언어');
      const 위줄들 = await 언어창.위줄들읽기();
      await verify('"시스템" 줄이 노출된다', 위줄들.some((줄) => 줄.이름 === '시스템'), true);
    });
  });
});
