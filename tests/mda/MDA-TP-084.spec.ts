import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입단계열기, 서버고르기맞추기, 서버창글들, 서버창닫혔나, 서버창확인누르기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 개인정보화면 } from './pages/privacy-policy.page.js';
import { 서버고르기화면 } from './pages/server-pick.page.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const FN_SERVER_025 = defineCase({
  tcId: 'MDA-FN-SERVER-025',
  name: '[서버 고르기] 화면 서버 입력칸에 "https://mastodon.maxihan.com/invite/qanocode0" 입력 후 [다음] 버튼 선택 시 "유효하지 않은 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 가입 경로 서버 고르기 화면'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_SERVER_019 = defineCase({
  tcId: 'MDA-FN-SERVER-019',
  name: '[서버 고르기] 화면 [당신의 개인정보] 화면 [동의합니다] 버튼 선택 시 앱 안 [계정 만들기] 화면이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; 초대 링크로 들어온 [당신의 개인정보] 화면'],
  params: z.object({
    초대링크: z.string().describe('가입 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-084',
  name: '가입 경로 — 서버 입력 칸에 초대 링크를 넣고 다음 단계로 간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SERVER_025, FN_SERVER_019],
});

test(procedure, async ({ driver }) => {
  const 서버 = new 서버고르기화면(driver);

  const 가입경로로 = async (): Promise<boolean> => {
    if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    await 서버고르기맞추기(driver, '가입');
    return 서버.가입경로떴나();
  };

  await test.cleanup('치울 것 없음', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SERVER_025, async () => {
    await test.step('서버 입력칸에 "https://mastodon.maxihan.com/invite/qanocode0" 입력 후 [다음] 버튼 선택', async () => {
      await verify('[서버 고르기] 화면이 노출된다', await 가입경로로(), true, { blocker: true });
      await 서버.서버칸적기('https://mastodon.maxihan.com/invite/qanocode0');
      if (!(await 될때까지(driver, async () => 서버.다음켜졌나(), 5_000))) {
        const 맨위 = await 서버.맨위서버이름읽기();
        if (맨위 !== '') await 서버.서버카드누르기(맨위);
      }
      await 서버.다음누르기();
      const 창글 = await 서버창글들(driver);
      await verify('"유효하지 않은 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('유효하지 않은 초대 링크')), true);
    });
  });

  await test.case(FN_SERVER_019, async ({ params }) => {
    await test.step('[당신의 개인정보] 화면 [동의합니다] 버튼 선택', async () => {
      if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
      await 가입단계열기(driver, '당신의 개인정보', params.초대링크);
      const 개인정보 = new 개인정보화면(driver);
      await verify('[당신의 개인정보] 화면이 노출된다', await 개인정보.떴나(), true, { blocker: true });
      await 개인정보.동의누르기();
      await verify('앱 안 [계정 만들기] 화면이 노출된다', await new 계정만들기화면(driver).떴나(), true);
    });
  });
});
