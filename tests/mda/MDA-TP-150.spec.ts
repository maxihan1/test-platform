import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자 } from './helpers/app.helper.js';
import { 프라이버시설정열기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버검색포함 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 프라이버시설정화면 } from './pages/privacy-settings.page.js';

const UI_ACCOUNT_002 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-002',
  name: '[탐색 알고리즘에서 프로필과 게시물 우선 노출] 스위치가 노출된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [계정 설정] 화면'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

const FN_ACCOUNT_001 = defineCase({
  tcId: 'MDA-FN-ACCOUNT-001',
  name: '[프라이버시와 노출 범위] 화면 [공개 게시물을 검색 결과에 포함시키기] 스위치 전환 시 서버 계정 설정의 검색 포함 값이 바꾼 스위치 상태와 같게 저장된다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태; [프라이버시와 노출 범위] 화면'],
  params: z.object({}),
  expected: null,
});

const 검색포함 = '공개 게시물을 검색 결과에 포함시키기';
const 계정설정의프라이버시줄 = 목록안글자('프라이버시와 노출 범위');

export const procedure = defineProcedure({
  procId: 'MDA-TP-150',
  name: '노출 범위 스위치를 보고 바꿔 서버에 저장한다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_ACCOUNT_002, FN_ACCOUNT_001],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프라이버시 = new 프라이버시설정화면(driver);
  let 처음값: boolean | null = null;

  await test.cleanup('바꾼 [공개 게시물을 검색 결과에 포함시키기] 스위치 되돌리기', async () => {
    if (처음값 === null) return;
    await 프라이버시설정열기(driver, 회원.아이디);
    if ((await 프라이버시.스위치켜졌나(검색포함)) !== 처음값) await 프라이버시.스위치누르기(검색포함);
    await driver.back();
    await 뜰때까지(driver, 계정설정의프라이버시줄, 10_000);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ACCOUNT_002, async () => {
    await test.step('[프라이버시와 노출 범위] 화면 진입', async () => {
      await 프라이버시설정열기(driver, 회원.아이디);
      await verify('[프라이버시와 노출 범위] 화면이 노출된다', await 프라이버시.떴나(), true, { blocker: true });
      await verify('[탐색 알고리즘에서 프로필과 게시물 우선 노출] 스위치가 노출된다', await 프라이버시.스위치있나('탐색 알고리즘에서 프로필과 게시물 우선 노출'), true);
      await verify('[공개 게시물을 검색 결과에 포함시키기] 스위치가 노출된다', await 프라이버시.스위치있나(검색포함), true);
    });
  });

  await test.case(FN_ACCOUNT_001, async () => {
    await test.step('[공개 게시물을 검색 결과에 포함시키기] 스위치 전환', async () => {
      await 프라이버시설정열기(driver, 회원.아이디);
      await verify('[프라이버시와 노출 범위] 화면이 노출된다', await 프라이버시.떴나(), true, { blocker: true });
      const 이전 = await 프라이버시.스위치켜졌나(검색포함);
      처음값 = 이전;
      await verify('[공개 게시물을 검색 결과에 포함시키기] 스위치가 서버 값과 같게 표시된다', await 서버검색포함(회원), 이전, { blocker: true });
      await 프라이버시.스위치누르기(검색포함);
      await 될때까지(driver, async () => (await 프라이버시.스위치켜졌나(검색포함)) === !이전, 5_000);
      await driver.back();
      await 뜰때까지(driver, 계정설정의프라이버시줄, 10_000);
      await verify('서버 계정 설정의 검색 포함 값이 바꾼 스위치 상태와 같게 저장된다', await 될때까지(driver, async () => (await 서버검색포함(회원)) === !이전, 15_000), true);
    });
  });
});
