import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 계정설정열기, 웹화면주소읽기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 앱으로돌아오기 } from './helpers/system.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';

const UI_ACCOUNT_006 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-006',
  name: '앱 안 웹 화면에 "https://mastodon.maxihan.com/settings/delete" 주소가 표시된다',
  platforms: ['android'],
  precondition: ['일회용 · 계정 삭제 계정 로그인 상태; [계정 설정] 화면'],
  held: '보류 — 디바이스 실행 4회 내내 Fail(앱 안 웹 화면에 "https://mastodon.maxihan.com/settings/delete" 주소가 표시된다) (해 본 것: 20261206040203423-설정-계정삭제-필터-크롬.json · 계정 삭제 · 스포일러 스위치 · 링크 열기 각 1번)',
  params: z.object({
    loginId: z.string().describe('일회용 · 계정 삭제 아이디').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
    loginPassword: z.string().describe('일회용 · 계정 삭제 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-165',
  name: '일회용 계정으로 계정 삭제를 눌러 앱 안 웹 화면을 본다',
  platforms: ['android'],
  precondition: ['일회용 · 계정 삭제 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  cases: [UI_ACCOUNT_006],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 계정설정 = new 계정설정화면(driver);

  await test.cleanup('치울 것 없음(계정 삭제 웹 화면을 열어 보기만 하고 앱으로 돌아온다)', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_ACCOUNT_006, async () => {
    await test.step('[계정 삭제] 선택', async () => {
      await 계정설정열기(driver, 회원.아이디);
      await verify('[계정 설정] 화면이 노출된다', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.항목까지굴리기('계정 삭제');
      await 계정설정.계정삭제누르기();
      const 주소 = await 웹화면주소읽기(driver, 'https://mastodon.maxihan.com/settings/delete');
      await verify('앱 안 웹 화면에 "https://mastodon.maxihan.com/settings/delete" 주소가 표시된다', 주소.startsWith('https://mastodon.maxihan.com/settings/delete'), true);
      await driver.back();
      if ((await driver.getCurrentPackage()) !== 꾸러미) await 앱으로돌아오기(driver, 계정설정화면.앵커);
      else if (!(await 뜰때까지(driver, 계정설정화면.앵커, 15_000))) throw new Error('앱 안 웹 화면에서 뒤로 간 뒤 15000ms 안에 [계정 설정] 화면이 안 보인다');
    });
  });
});
