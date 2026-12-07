import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 클립보드쓰기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 기본서버눌러창글모으기, 창확인버튼읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_015 = defineCase({
  tcId: 'MDA-FN-START-015',
  name: '[시작] 화면 없는 코드 초대 문구의 기본 서버 버튼 선택 시 "유효하지 않은 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 클립보드에 "https://mastodon.maxihan.com/invite/qanocode0" 복사 상태'],
  held: '보류 — 3번 수정해 실행해도 같은 줄로 Fail("유효하지 않은 초대 링크" 안내 창이 노출된다) (해 본 것: 20261206034705851-시작-초대링크-복사.json · 시작 화면 서버 칸 길게 누르기 1번)',
  techniques: ['동등 분할'],
  params: z.object({
    없는초대링크: z.string().url().describe('클립보드에 넣을 초대 링크 — 서버에 없는 초대 코드').default('https://mastodon.maxihan.com/invite/qanocode0'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-086',
  name: '없는 코드의 초대 링크를 클립보드에 두고 기본 서버 버튼을 누른다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_015],
});

test(procedure, async ({ driver, params }) => {
  const 시작 = new 시작화면(driver);

  await test.cleanup('클립보드에 넣은 초대 링크 비우기', async () => {
    await 클립보드쓰기(driver, '-');
  });

  await test.step('클립보드에 없는 코드 초대 링크 복사 후 시작 화면 진입', async () => {
    await 클립보드쓰기(driver, params.없는초대링크);
    await 시작화면열기(driver);
  });

  await test.case(FN_START_015, async () => {
    await test.step('없는 코드 초대 문구의 기본 서버 버튼 선택', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('"유효하지 않은 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('유효하지 않은 초대 링크')), true);
      await verify('[확인] 버튼이 노출된다', await 창확인버튼읽기(driver), '확인');
    });
  });
});
