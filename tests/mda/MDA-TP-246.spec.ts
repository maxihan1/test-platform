import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서버, 앱로그비우기, 앱로그줄기다리기 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 검색입력열기 } from './helpers/profile.helper.js';
import { 누르고진행창글읽기 } from './helpers/signup.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색입력화면 } from './pages/search.page.js';

const UI_EXPLORE_020 = defineCase({
  tcId: 'MDA-UI-EXPLORE-020',
  name: '"링크 열기..." 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['검색 입력칸에 hana_photo 프로필 주소 입력 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-246',
  name: '둘러보기 검색 — 프로필 주소를 넣고 [마스토돈에서 URL 열기]를 눌러 여는 동안 진행 창을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_EXPLORE_020],
});

test(procedure, async ({ driver }) => {
  const 검색 = new 검색입력화면(driver);
  const 주소 = `https://${서버}/@hana_photo`;

  await test.cleanup('치울 것 없음(검색 입력만 하고 프로필을 연다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_EXPLORE_020, async () => {
    await test.step('[마스토돈에서 URL 열기] 줄 선택', async () => {
      await 검색입력열기(driver);
      await 검색.검색어넣기(주소);
      await verify('검색 입력칸에 hana_photo 프로필 주소 입력 상태', await 검색.입력칸글읽기(), 주소, { blocker: true });
      await 앱로그비우기(driver);
      const 진행글 = await 누르고진행창글읽기(driver, async () => 검색.제안줄누르기('URL 열기'));
      await verify('앱 로그에 입력한 주소로 보낸 서버 요청이 남는다', await 앱로그줄기다리기(driver, [`${서버}/api/`, 'hana_photo']), true);
      if (진행글 === '') await verify.unread('"링크 열기..." 진행 창이 노출된다', '[마스토돈에서 URL 열기]를 누른 직후 진행 창이 금방 닫혀 글을 못 읽었다');
      await verify('"링크 열기..." 진행 창이 노출된다', 진행글, '링크 열기...');
      await verify('링크 열기 진행 창 문구 끝이 마침표 세 개다', 진행글.endsWith('...'), true);
    });
  });
});
