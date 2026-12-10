import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 서버자기소개, 서버표시이름 } from './helpers/mastodon-api.helper.js';
import { 프로필글바꾸기 } from './helpers/prep-api.helper.js';
import { 프로필편집열기 } from './helpers/profile.helper.js';
import { 누르고진행창글읽기 } from './helpers/signup.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 자기소개편집화면 } from './pages/bio-edit.page.js';
import { 표시이름편집화면 } from './pages/display-name-edit.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

const UI_PROFEDIT_014 = defineCase({
  tcId: 'MDA-UI-PROFEDIT-014',
  name: '표시 이름을 저장하는 동안 "저장 중..." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['[프로필 편집] 화면'],
  params: z.object({
    loginId: z.string().describe('프로필 고쳐도 되는 계정 아이디').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
    loginPassword: z.string().describe('프로필 고쳐도 되는 계정 비밀번호').optional().meta({ secret: true, account: '프로필 고쳐도 되는 계정' }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-247',
  name: '프로필 편집 — 표시 이름과 자기소개를 바꿔 저장하는 동안 저장 중 문구를 본다',
  platforms: ['android'],
  precondition: ['프로필 고쳐도 되는 계정 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFEDIT_014],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 편집 = new 프로필편집화면(driver);
  const 이름화면 = new 표시이름편집화면(driver);
  const 소개화면 = new 자기소개편집화면(driver);
  const 원래: { 표시이름?: string; 자기소개?: string } = {};

  await test.cleanup('바꾼 표시 이름 · 자기소개를 처음 값으로 되돌리기', async () => {
    if (원래.표시이름 !== undefined || 원래.자기소개 !== undefined) await 프로필글바꾸기(회원, 원래);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('프로필 고쳐도 되는 계정 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
    원래.표시이름 = await 서버표시이름(회원);
    원래.자기소개 = await 서버자기소개(회원);
  });

  await test.case(UI_PROFEDIT_014, async () => {
    await test.step('[Display name] 변경 후 [저장] 버튼 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면', await 편집.떴나(), true, { blocker: true });
      const 넣을이름 = 원래.표시이름 === 'QA 저장 247' ? 'QA 저장 247 2' : 'QA 저장 247';
      await 편집.표시이름줄누르기();
      await verify('[표시 이름 편집] 화면이 노출된다', await 이름화면.떴나(), true, { blocker: true });
      await 이름화면.이름넣기(넣을이름);
      const 진행글 = await 누르고진행창글읽기(driver, async () => 이름화면.저장누르기());
      const 저장됨 = await 될때까지(driver, async () => (await 서버표시이름(회원)) === 넣을이름, 15_000);
      await verify('서버의 프로필 고쳐도 되는 계정 표시 이름이 입력한 이름으로 저장된다', 저장됨, true);
      if (진행글 === '') await verify.unread('표시 이름을 저장하는 동안 "저장 중..." 문구가 노출된다', '[저장] 버튼을 누른 직후 진행 창이 금방 닫혀 글을 못 읽었다');
      await verify('표시 이름을 저장하는 동안 "저장 중..." 문구가 노출된다', 진행글, '저장 중...');
      await verify('표시 이름 저장 진행 창 문구 끝이 마침표 세 개다', 진행글.endsWith('...'), true);
    });
    await test.step('자기소개 변경 후 [저장] 버튼 선택', async () => {
      await 프로필편집열기(driver);
      await verify('[프로필 편집] 화면이 노출된다', await 편집.떴나(), true, { blocker: true });
      const 넣을소개 = 원래.자기소개 === 'QA 자기소개 247' ? 'QA 자기소개 247 2' : 'QA 자기소개 247';
      await 편집.자기소개줄누르기();
      await verify('[자기소개 편집] 화면이 노출된다', await 소개화면.떴나(), true, { blocker: true });
      await 소개화면.소개넣기(넣을소개);
      const 진행글 = await 누르고진행창글읽기(driver, async () => 소개화면.저장누르기());
      const 저장됨 = await 될때까지(driver, async () => (await 서버자기소개(회원)) === 넣을소개, 15_000);
      await verify('서버의 프로필 고쳐도 되는 계정 자기소개가 입력한 글로 저장된다', 저장됨, true);
      if (진행글 === '') await verify.unread('자기소개를 저장하는 동안 "저장 중..." 문구가 노출된다', '[저장] 버튼을 누른 직후 진행 창이 금방 닫혀 글을 못 읽었다');
      await verify('자기소개를 저장하는 동안 "저장 중..." 문구가 노출된다', 진행글, '저장 중...');
      await verify('자기소개 저장 진행 창 문구 끝이 마침표 세 개다', 진행글.endsWith('...'), true);
    });
  });
});
