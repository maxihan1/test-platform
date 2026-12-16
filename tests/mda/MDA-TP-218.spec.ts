import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 서버 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람번호 } from './helpers/mastodon-api.helper.js';
import { 알림글읽기 } from './helpers/post-history.helper.js';
import { 검색입력열기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색입력화면 } from './pages/search.page.js';

const FN_EXPLORE_032 = defineCase({
  tcId: 'MDA-FN-EXPLORE-032',
  name: '검색 입력 화면 "https://mastodon.maxihan.com/qa-none-path" 입력 후 [마스토돈에서 URL 열기] 선택 시 "이 링크는 앱에서 지원하지 않습니다." 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['검색 입력 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    없는주소: z.string().url().describe('앱이 해석하지 못하는 주소 — 이 서버의 계정 · 글 · 해시태그가 아닌 경로').default('https://mastodon.maxihan.com/qa-none-path'),
  }),
  expected: null,
});

const FN_EXPLORE_033 = defineCase({
  tcId: 'MDA-FN-EXPLORE-033',
  name: '검색 입력 화면 "@qa_none_9999" 입력 후 [@qa_none_9999@mastodon.maxihan.com로 이동] 선택 시 "검색어에 대한 결과를 찾을 수 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['검색 입력 화면', '서버에 없는 계정 이름 qa_none_9999'],
  techniques: ['동등 분할'],
  params: z.object({
    없는계정: z.string().min(1).describe('서버에 없는 계정 이름 — @ 없이 · 영문 소문자 · 숫자 · 밑줄').default('qa_none_9999'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-218',
  name: '검색 입력에서 없는 주소 · 없는 계정으로 이동해 토스트를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_EXPLORE_032, FN_EXPLORE_033],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 검색 = new 검색입력화면(driver);
  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에요청있나 = async (조각: string): Promise<boolean> =>
    (await driver.getLogs('logcat')).some((줄) => {
      const 글 = JSON.stringify(줄);
      return 글.includes(`${서버}/api/`) && 글.includes(조각);
    });

  await test.cleanup('치울 것 없음(검색 입력만 한다)', async () => {
    await Promise.resolve();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_EXPLORE_032, async ({ params: 칸 }) => {
    await test.step('"https://mastodon.maxihan.com/qa-none-path" 입력 후 [마스토돈에서 URL 열기] 선택', async () => {
      await 검색입력열기(driver);
      await verify('검색 입력 화면', await 검색.떴나(), true, { blocker: true });
      await 검색.검색어넣기(칸.없는주소);
      await 앱로그비우기();
      const 알림 = await 움직이는화면에서(driver, async () => {
        await 검색.제안줄누르기('URL 열기');
        return 알림글읽기(driver);
      }, 0);
      const 경로 = new URL(칸.없는주소).pathname.replace(/^\//, '');
      await verify('앱 로그에 입력한 주소로 보낸 서버 요청이 남는다', await 앱로그에요청있나(경로), true);
      if (알림 === '') await verify.unread('"이 링크는 앱에서 지원하지 않습니다." 토스트가 노출된다', '선택 직후 뜬 토스트가 금방 사라져 글을 못 읽었다');
      else await verify('"이 링크는 앱에서 지원하지 않습니다." 토스트가 노출된다', 알림.includes('이 링크는 앱에서 지원하지 않습니다.'), true);
    });
  });

  await test.case(FN_EXPLORE_033, async ({ params: 칸 }) => {
    await test.step('"@qa_none_9999" 입력 후 [@qa_none_9999@mastodon.maxihan.com로 이동] 선택', async () => {
      await 검색입력열기(driver);
      await verify('검색 입력 화면', await 검색.떴나(), true, { blocker: true });
      const 계정없음 = await 사람번호(회원, 칸.없는계정).then(
        () => false,
        (err: unknown) => {
          if (err instanceof Error && err.message.includes('HTTP 404')) return true;
          throw err;
        },
      );
      await verify('서버에 없는 계정 이름 qa_none_9999', 계정없음, true, { blocker: true });
      await 검색.검색어넣기(`@${칸.없는계정}`);
      await 앱로그비우기();
      const 알림 = await 움직이는화면에서(driver, async () => {
        await 검색.제안줄누르기(`@${칸.없는계정}@${서버}로 이동`);
        return 알림글읽기(driver);
      }, 0);
      await verify('앱 로그에 입력한 계정 이름으로 보낸 서버 요청이 남는다', await 앱로그에요청있나(칸.없는계정), true);
      if (알림 === '') await verify.unread('"검색어에 대한 결과를 찾을 수 없습니다" 토스트가 노출된다', '선택 직후 뜬 토스트가 금방 사라져 글을 못 읽었다');
      else await verify('"검색어에 대한 결과를 찾을 수 없습니다" 토스트가 노출된다', 알림.includes('검색어에 대한 결과를 찾을 수 없습니다'), true);
    });
  });
});
