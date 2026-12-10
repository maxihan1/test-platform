import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꾸러미 } from './helpers/app.helper.js';
import { 계정설정열기, 웹화면주소읽기 } from './helpers/profile.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 계정설정화면 } from './pages/account-settings.page.js';
import { 홈화면 } from './pages/home.page.js';

const UI_ACCOUNT_008 = defineCase({
  tcId: 'MDA-UI-ACCOUNT-008',
  name: '앱 안 웹 화면에 "https://mastodon.maxihan.com/settings/delete" 주소가 표시된다',
  platforms: ['android'],
  precondition: ['[계정 설정] 화면'],
  params: z.object({
    deleteId: z.string().describe('일회용 · 계정 삭제 계정 아이디').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
    deletePassword: z.string().describe('일회용 · 계정 삭제 계정 비밀번호').optional().meta({ secret: true, account: '일회용 · 계정 삭제' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-230',
  name: '계정 삭제 계정으로 계정 설정의 계정 삭제를 연다',
  platforms: ['android'],
  precondition: ['일회용 · 계정 삭제 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('deleteId', 'deletePassword'),
  keepAppData: true,
  cases: [UI_ACCOUNT_008],
});

test(procedure, async ({ driver, params }) => {
  const 삭제계정 = 계정꺼내기(params.deleteId, params.deletePassword);
  const 계정설정 = new 계정설정화면(driver);
  const 삭제주소 = 'https://mastodon.maxihan.com/settings/delete';

  await test.cleanup('치울 것 없음 — 웹 화면 주소만 보고 계정 삭제는 진행하지 않는다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일회용 · 계정 삭제 계정 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_ACCOUNT_008, async () => {
    await test.step('[계정 삭제] 선택', async () => {
      await 계정설정열기(driver, 삭제계정.아이디);
      await verify('[계정 설정] 화면', await 계정설정.떴나(), true, { blocker: true });
      await 계정설정.계정삭제누르기();
      const 주소 = await 웹화면주소읽기(driver, 삭제주소);
      await verify('앱 안 웹 화면에 "https://mastodon.maxihan.com/settings/delete" 주소가 표시된다', 주소.startsWith(삭제주소), true);
      await driver.activateApp(꾸러미);
    });
  });
});
