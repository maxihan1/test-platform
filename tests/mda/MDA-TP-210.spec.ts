import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내글편집열기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 확인창떴나 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 공개범위시트 } from './pages/visibility-sheet.page.js';

const FN_COMPOSE_100 = defineCase({
  tcId: 'MDA-FN-COMPOSE-100',
  name: '[게시물 편집] 화면 공개 범위 버튼 선택 시 공개 범위 시트가 열리지 않고 공개 범위가 처음 값으로 유지된다',
  platforms: ['android'],
  precondition: ['[게시물 편집] 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-210',
  name: '내 글 편집 화면에서 공개 범위 버튼을 눌러 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_COMPOSE_100],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 글쓰기 = new 글쓰기화면(driver);
  const 내글 = 'QA MDA-TP-210 편집';

  await test.cleanup('일반 회원이 올린 QA MDA-TP-210 글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-210');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 내글);
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_COMPOSE_100, async () => {
    let 처음범위 = '';
    await test.step('내 글 [게시물 편집] 화면 진입', async () => {
      await 내글편집열기(driver, 내글);
      await verify('[게시물 편집] 화면', await 글쓰기.떴나(), true, { blocker: true });
      처음범위 = await 글쓰기.공개범위읽기();
      await verify('[게시물 편집] 화면 공개 범위 버튼에 공개 범위가 표시된다', 처음범위 !== '', true, { blocker: true });
    });
    await test.step('[게시물 편집] 화면 공개 범위 버튼 선택', async () => {
      await 글쓰기.공개범위누르기();
      const 시트 = await new 공개범위시트(driver).떴나(3_000);
      if (시트 || (await 확인창떴나(driver, 2_000))) await driver.back();
      await verify('공개 범위 시트가 열리지 않고 공개 범위가 처음 값으로 유지된다', !시트 && (await 글쓰기.공개범위읽기()) === 처음범위, true);
      await verify('공개 범위가 처음 값으로 유지된다', await 글쓰기.공개범위읽기(), 처음범위);
    });
  });
});
