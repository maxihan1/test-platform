import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const FN_COMPOSE_059 = defineCase({
  tcId: 'MDA-FN-COMPOSE-059',
  name: '[새 게시물] 화면 조용한 공개 글 [답장] 버튼 선택 시 공개 범위 버튼에 "조용한 공개,"로 시작하는 문구가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 게시 기본값 공개 상태; 시드 seoyeon_books 조용한 공개 글 상세 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    조용한글: z.string().min(1).describe('시드 seoyeon_books 조용한 공개 글 본문 일부 — 공개 범위가 조용한 공개인 글').default('조용한 공개로 올리는 독서 메모'),
    답글: z.string().min(1).describe('시드 jiho_cafe 답글 본문 일부 — 다른 사람 글에 단 답글').default('안개 사진 너무 좋아요'),
  }),
  expected: null,
});

const FN_COMPOSE_086 = defineCase({
  tcId: 'MDA-FN-COMPOSE-086',
  name: '[새 게시물] 화면 조용한 공개 글 [부스트] 시트의 [인용하기] 선택 시 "조용한 공개 게시물 인용하기" 창 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 seoyeon_books 조용한 공개 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const FN_COMPOSE_060 = defineCase({
  tcId: 'MDA-FN-COMPOSE-060',
  name: '[새 게시물] 화면 [조용한 공개 게시물 인용하기] 창 [무시] 버튼 선택 시 공개 범위 버튼에 "조용한 공개,"로 시작하는 문구가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 조용한 공개 글 인용 중 [조용한 공개 게시물 인용하기] 창'],
  params: z.object({}),
  expected: null,
});

const UI_COMPOSE_004 = defineCase({
  tcId: 'MDA-UI-COMPOSE-004',
  name: '원문 작성자 이름 뒤에 "님에게 답장" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 답글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_004 = defineCase({
  tcId: 'MDA-UI-THREAD-004',
  name: '글 상세 하단 답장 막대에 "님에게 답장하기" 문구가 노출되고 선택 시 답장 글쓰기 화면이 바로 열린다',
  platforms: ['android'],
  precondition: ['시드 jiho_cafe 답글 상세 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-016',
  name: '답장 · 조용한 공개 글 — 남의 글에 답장을 시작하고 조용한 공개 글을 인용해 공개 범위를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_059, FN_COMPOSE_086, FN_COMPOSE_060, UI_COMPOSE_004, UI_THREAD_004],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 상세 = new 글상세화면(driver);
  let 조용한글주소 = '';
  let 답글주소 = '';

  await test.cleanup('치울 것 없음 — 글을 게시하지 않는다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
    조용한글주소 = 글주소만들기('seoyeon_books', await 사람글찾기(회원, 'seoyeon_books', params.조용한글));
    답글주소 = 글주소만들기('jiho_cafe', await 사람글찾기(회원, 'jiho_cafe', params.답글));
  });

  await test.case(FN_COMPOSE_059, async () => {
    await test.step('시드 seoyeon_books 조용한 공개 글 상세 화면 진입', async () => {
      await 글주소로상세열기(driver, 조용한글주소);
    });
    await test.step('조용한 공개 글 [답장] 버튼 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.답장누르기(params.조용한글);
      await 상세.답장사전시트넘기기();
      await 글쓰기.떴나();
      await verify('공개 범위 버튼에 "조용한 공개,"로 시작하는 문구가 표시된다', (await 글쓰기.공개범위읽기()).startsWith('조용한 공개,'), true);
    });
  });

  await test.case(FN_COMPOSE_086, async () => {
    await test.step('조용한 공개 글 [부스트] 시트의 [인용하기] 선택', async () => {
      await 글주소로상세열기(driver, 조용한글주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.부스트누르기(params.조용한글);
      await 상세.인용하기누르기();
      await verify('"조용한 공개 게시물 인용하기" 창 제목이 노출된다', await 글쓰기.창제목읽기(), '조용한 공개 게시물 인용하기');
      await verify(
        '"조용한 공개 게시물을 인용할 때, 당신의 게시물은 트렌딩 타임라인에서 숨겨질 것입니다." 문구가 노출된다',
        await 글쓰기.창문구읽기(),
        '조용한 공개 게시물을 인용할 때, 당신의 게시물은 트렌딩 타임라인에서 숨겨질 것입니다.',
      );
      const 버튼들 = await 글쓰기.창버튼들읽기();
      await verify('[무시] 버튼이 노출된다', 버튼들.includes('무시'), true);
      await verify('[다시 알리지 않습니다] 버튼이 노출된다', 버튼들.includes('다시 알리지 않습니다'), true);
    });
  });

  await test.case(FN_COMPOSE_060, async () => {
    await test.step('[조용한 공개 게시물 인용하기] 창 진입', async () => {
      await 글주소로상세열기(driver, 조용한글주소);
      await 상세.부스트누르기(params.조용한글);
      await 상세.인용하기누르기();
    });
    await test.step('[조용한 공개 게시물 인용하기] 창 [무시] 버튼 선택', async () => {
      await verify('[조용한 공개 게시물 인용하기] 창이 노출된다', await 글쓰기.창떴나(), true, { blocker: true });
      await 글쓰기.창버튼누르기('무시');
      await 글쓰기.떴나();
      await verify('공개 범위 버튼에 "조용한 공개,"로 시작하는 문구가 표시된다', (await 글쓰기.공개범위읽기()).startsWith('조용한 공개,'), true);
    });
  });

  await test.case(UI_COMPOSE_004, async () => {
    await test.step('답장 [새 게시물] 화면 진입', async () => {
      await 글주소로상세열기(driver, 답글주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.답장누르기(params.답글);
      await 글쓰기.떴나();
      const 머리 = await 글쓰기.답장머리읽기();
      await verify('원문 작성자 이름 뒤에 "님에게 답장" 문구가 노출된다', 머리.endsWith('님에게 답장') && 머리.length > '님에게 답장'.length, true);
      await verify('원문 요약이 노출된다', (await 글쓰기.원문요약읽기()) !== '', true);
    });
  });

  await test.case(UI_THREAD_004, async () => {
    await test.step('글 상세 하단 답장 막대 영역 진입', async () => {
      await 글주소로상세열기(driver, 답글주소);
      await verify('시드 jiho_cafe 답글 상세 화면', await 상세.떴나(), true, { blocker: true });
      await verify('하단 답장 막대에 "님에게 답장하기" 문구가 노출된다', (await 상세.답장막대글읽기()).endsWith('님에게 답장하기'), true);
    });
    await test.step('하단 답장 막대 선택', async () => {
      await 상세.답장막대누르기();
      await verify('답장 글쓰기 화면이 바로 열린다', (await 글쓰기.답장머리읽기()) !== '', true);
    });
  });
});
