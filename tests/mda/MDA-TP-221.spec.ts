import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 굴려서찾았나 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 사람잠겼나 } from './helpers/prep-api.helper.js';
import { 남의프로필열기 } from './helpers/profile.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 탭줄로돌아가기 } from './helpers/timeline.helper.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const UI_PROFILE_038 = defineCase({
  tcId: 'MDA-UI-PROFILE-038',
  name: '동작 버튼이 [Request to follow]로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 잠긴 계정 설정 상태', '두 번째 사용자만 일반 회원을 팔로우하는 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const FN_PROFILE_023 = defineCase({
  tcId: 'MDA-FN-PROFILE-023',
  name: '두 번째 사용자 프로필 [Request to follow] 버튼 선택 시 동작 버튼이 [Cancel request]로 변경된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자 잠긴 계정 설정 상태', '두 번째 사용자만 일반 회원을 팔로우하는 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-221',
  name: '잠긴 계정 프로필에서 팔로우 요청 버튼을 보고 요청을 보낸다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_PROFILE_038, FN_PROFILE_023],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 프로필 = new 프로필화면(driver);
  const 잠긴계정 = 'lock_fan';
  const 팔로우목록 = new 팔로우목록화면(driver);

  const 내목록에보이나 = async (목록: '팔로워' | '팔로잉'): Promise<boolean> => {
    await 탭줄로돌아가기(driver);
    await 프로필.내프로필열기();
    if (목록 === '팔로워') await 프로필.팔로워누르기();
    else await 프로필.팔로잉누르기();
    await 팔로우목록.떴나();
    return 굴려서찾았나(driver, `@${잠긴계정}`, { 목록: 'list' });
  };
  const 잠긴계정만팔로우하나 = async (): Promise<boolean> => {
    await 팔로우하기(회원, 잠긴계정, false);
    const 받음 = await 내목록에보이나('팔로워');
    const 보냄 = await 내목록에보이나('팔로잉');
    return 받음 && !보냄;
  };

  await test.cleanup('일반 회원이 lock_fan 에 보낸 팔로우 요청 취소', async () => {
    await 팔로우하기(회원, 잠긴계정, false);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(UI_PROFILE_038, async () => {
    await test.step('두 번째 사용자 프로필 진입', async () => {
      await verify('두 번째 사용자 잠긴 계정 설정 상태', await 사람잠겼나(회원, 잠긴계정), true, { blocker: true });
      await verify('두 번째 사용자만 일반 회원을 팔로우하는 상태', await 잠긴계정만팔로우하나(), true, { blocker: true });
      await 남의프로필열기(driver, 잠긴계정);
      await verify('lock_fan [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('동작 버튼이 [Request to follow]로 표시된다', await 프로필.동작버튼글읽기(), 'Request to follow');
    });
  });

  await test.case(FN_PROFILE_023, async () => {
    await test.step('두 번째 사용자 프로필 [Request to follow] 버튼 선택', async () => {
      await verify('두 번째 사용자 잠긴 계정 설정 상태', await 사람잠겼나(회원, 잠긴계정), true, { blocker: true });
      await verify('두 번째 사용자만 일반 회원을 팔로우하는 상태', await 잠긴계정만팔로우하나(), true, { blocker: true });
      await 남의프로필열기(driver, 잠긴계정);
      await verify('lock_fan 프로필 동작 버튼이 [Request to follow]로 표시된다', await 프로필.동작버튼글읽기(), 'Request to follow', { blocker: true });
      await 프로필.동작버튼누르기();
      await verify('동작 버튼이 [Cancel request]로 변경된다', await 프로필.동작버튼글바뀔때까지('Request to follow'), 'Cancel request');
    });
  });
});
