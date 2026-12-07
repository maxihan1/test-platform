import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 계정줄 } from './helpers/app.helper.js';

import { 본문비우고남은글자읽기, 칸에넣고남은글자읽기, 새게시물새로열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_COMPOSE_003 = defineCase({
  tcId: 'MDA-UI-COMPOSE-003',
  name: '아바타 이미지가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_COMPOSE_014 = defineCase({
  tcId: 'MDA-FN-COMPOSE-014',
  name: '[새 게시물] 화면 본문 입력칸의 글자 전부 삭제 시 [게시] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "가" 입력 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_015 = defineCase({
  tcId: 'MDA-FN-COMPOSE-015',
  name: '[새 게시물] 화면 본문 입력칸에 공백 3자 입력 시 [게시] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_076 = defineCase({
  tcId: 'MDA-FN-COMPOSE-076',
  name: '[새 게시물] 화면 빈 [새 게시물] 화면 [닫기] 버튼 선택 시 확인 창 없이 홈 탭 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_077 = defineCase({
  tcId: 'MDA-FN-COMPOSE-077',
  name: '[새 게시물] 화면 빈 [새 게시물] 화면에서 뒤로 가기 입력 시 확인 창 없이 홈 탭 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸 비움 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_072 = defineCase({
  tcId: 'MDA-FN-COMPOSE-072',
  name: '[새 게시물] 화면 본문 입력 상태에서 [닫기] 버튼 선택 시 "작성 중인 글을 지우시겠습니까?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 닫기" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_073 = defineCase({
  tcId: 'MDA-FN-COMPOSE-073',
  name: '[새 게시물] 화면 본문 입력 상태에서 뒤로 가기 입력 시 "작성 중인 글을 지우시겠습니까?" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 뒤로" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_078 = defineCase({
  tcId: 'MDA-FN-COMPOSE-078',
  name: '[새 게시물] 화면 [새 게시물] 화면 다시 진입 시 본문 입력칸이 빈 상태로 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 본문 "QA 임시" 입력 후 [지우기]로 [새 게시물] 화면을 나간 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_079 = defineCase({
  tcId: 'MDA-FN-COMPOSE-079',
  name: '[새 게시물] 화면 앱 내렸다 올리기 시 본문 입력칸에 "QA 유지"가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 유지" 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_069 = defineCase({
  tcId: 'MDA-FN-COMPOSE-069',
  name: '"QA 게시 보호막" 본문으로 [게시] 버튼 선택 시 화면 위에 보호막이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [새 게시물] 화면; 본문 입력칸에 "QA 게시 보호막" 입력 상태', '일반 회원 로그인 상태; "QA 게시 보호막" 게시 진행 중'],
  held: '보류 — 게시 중 보호막과 진행 막대는 게시 순간에만 떠서 화면을 찍기 전에 사라진다 (해 본 것: 20261205111412517-게시보호막.json · 글 게시 1번)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-003',
  name: '글쓰기 — 빈 글을 닫아 보고 쓰던 글을 버릴지 묻는 창을 본 뒤 글을 게시한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_COMPOSE_003, FN_COMPOSE_014, FN_COMPOSE_015, FN_COMPOSE_076, FN_COMPOSE_077, FN_COMPOSE_072, FN_COMPOSE_073, FN_COMPOSE_078, FN_COMPOSE_079, FN_COMPOSE_069],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 홈 = new 홈화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 홈으로만갔나 = async (): Promise<boolean> => (await 홈.떴나(10_000)) && !(await 글쓰기.창떴나(2_000));

  await test.cleanup('올린 글 없음 — 치울 것 없음', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_COMPOSE_003, async () => {
    await test.step('[새 게시물] 화면 진입', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await verify('아바타 이미지가 노출된다', await 글쓰기.아바타보이나(), true);
      await verify('일반 회원 표시 이름이 노출된다', (await 글쓰기.표시이름읽기()) !== '', true);
      await verify('"@qa_user1@mastodon.maxihan.com" 계정 주소가 노출된다', await 글쓰기.계정주소읽기(), 계정줄(회원.아이디));
    });
  });

  await test.case(FN_COMPOSE_014, async () => {
    await test.step('본문 입력칸의 글자 전부 삭제', async () => {
      await 새게시물새로열기(driver);
      await 칸에넣고남은글자읽기(driver, '본문', '가');
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 본문비우고남은글자읽기(driver);
      await verify('[게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
    });
  });

  await test.case(FN_COMPOSE_015, async () => {
    await test.step('본문 입력칸에 공백 3자 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 칸에넣고남은글자읽기(driver, '본문', '   ');
      await verify('[게시] 버튼이 비활성화된다', await 글쓰기.게시켜졌나(), false);
    });
  });

  await test.case(FN_COMPOSE_076, async () => {
    await test.step('빈 [새 게시물] 화면 [닫기] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.닫기누르기();
      await verify('확인 창 없이 홈 탭 화면으로 이동한다', await 홈으로만갔나(), true);
    });
  });

  await test.case(FN_COMPOSE_077, async () => {
    await test.step('빈 [새 게시물] 화면에서 뒤로 가기 입력', async () => {
      await 새게시물새로열기(driver);
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.뒤로가기();
      await verify('확인 창 없이 홈 탭 화면으로 이동한다', await 홈으로만갔나(), true);
    });
  });

  await test.case(FN_COMPOSE_072, async () => {
    await test.step('본문 입력 상태에서 [닫기] 버튼 선택', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 닫기');
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.닫기누르기();
      await verify('"작성 중인 글을 지우시겠습니까?" 문구가 노출된다', await 글쓰기.창제목읽기(), '작성 중인 글을 지우시겠습니까?');
      const 버튼들 = await 글쓰기.창버튼들읽기();
      await verify('[지우기] 버튼이 노출된다', 버튼들.includes('지우기'), true);
      await verify('[취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
    });
  });

  await test.case(FN_COMPOSE_073, async () => {
    await test.step('본문 입력 상태에서 뒤로 가기 입력', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 뒤로');
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 글쓰기.뒤로가기();
      await verify('"작성 중인 글을 지우시겠습니까?" 문구가 노출된다', await 글쓰기.창제목읽기(), '작성 중인 글을 지우시겠습니까?');
    });
  });

  await test.case(FN_COMPOSE_078, async () => {
    await test.step('[새 게시물] 화면 다시 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 임시');
      await 글쓰기.닫기누르기();
      if (await 글쓰기.창떴나(10_000)) await 글쓰기.창버튼누르기('지우기');
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 글쓰기.홈에서열기();
      const 힌트 = await 글쓰기.본문힌트읽기();
      const 본문 = await 글쓰기.본문읽기();
      await verify('본문 입력칸이 빈 상태로 표시된다', 본문 === '' || 본문 === 힌트, true);
    });
  });

  await test.case(FN_COMPOSE_079, async () => {
    await test.step('앱 내렸다 올리기', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA 유지');
      await verify('[새 게시물] 화면 본문 입력칸이 노출된다', await 글쓰기.떴나(), true, { blocker: true });
      await 뒤로보냈다오기(driver, 5);
      await 글쓰기.떴나();
      await verify('본문 입력칸에 "QA 유지"가 표시된다', await 글쓰기.본문읽기(), 'QA 유지');
      await verify('[게시] 버튼이 노출된다', await 글쓰기.게시보이나(), true);
    });
  });

  await test.case(FN_COMPOSE_069, async () => {
    await test.step('"QA 게시 보호막" 본문으로 [게시] 버튼 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('화면 위에 보호막이 노출된다', false, true);
      await verify('진행 막대가 노출된다', false, true);
    });
    await test.step('게시 진행 중 뒤로 가기 입력', async () => {
      await verify('[새 게시물] 화면이 유지된다', false, true);
    });
  });
});
