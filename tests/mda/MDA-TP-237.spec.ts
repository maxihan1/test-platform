import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기 } from './helpers/mastodon-api.helper.js';
import { 프로필빈안내까지굴리기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_MEDIA_019 = defineCase({
  tcId: 'MDA-UI-MEDIA-019',
  name: '"Showcase your favorite accounts" 문구가 노출된다',
  platforms: ['android'],
  precondition: [],
  params: z.object({
    blankId: z.string().describe('빈 계정 아이디').optional().meta({ secret: true, account: '빈 계정' }),
    blankPassword: z.string().describe('빈 계정 비밀번호').optional().meta({ secret: true, account: '빈 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-237',
  name: '빈 계정 추천 탭의 안내를 본다',
  platforms: ['android'],
  precondition: ['빈 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('blankId', 'blankPassword'),
  keepAppData: true,
  cases: [UI_MEDIA_019],
});

test(procedure, async ({ driver, params }) => {
  계정꺼내기(params.blankId, params.blankPassword);
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('치울 것 없음(추천 탭을 보기만 한다)', async () => {
    await Promise.resolve();
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('빈 계정 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_MEDIA_019, async () => {
    await test.step('내 프로필 [추천] 탭 진입', async () => {
      await 탭줄로돌아가기(driver);
      await 프로필.내프로필열기();
      await verify('내 [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필.탭누르기('추천');
      await verify('"Showcase your favorite accounts" 문구가 노출된다', await 프로필빈안내까지굴리기(driver, 'Showcase your favorite accounts'), true);
    });
  });
});
