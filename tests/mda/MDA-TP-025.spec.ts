import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 권한상태에서, 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const 오디오글쓴이 = 'jiho_cafe';

const FN_MEDIA_008 = defineCase({
  tcId: 'MDA-FN-MEDIA-008',
  name: '알림 권한을 뺀 상태에서 오디오 재생 버튼 선택 시 앱이 꺼지지 않고 글 상세 화면이 유지된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 알림 권한을 뺀 상태; 시드 jiho_cafe 오디오 글 상세 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    오디오글: z.string().min(1).describe('시드 jiho_cafe 오디오 글 본문 일부').default('카페에서 틀어 둔 짧은 멜로디'),
  }),
  expected: null,
});

const FN_MEDIA_007 = defineCase({
  tcId: 'MDA-FN-MEDIA-007',
  name: '시드 jiho_cafe 오디오 글 재생 버튼 선택 시 알림창에 오디오 재생 알림이 노출되고 앱 알림 설정에 "오디오 재생" 알림 채널이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 오디오 글 상세 화면', '일반 회원 로그인 상태; 오디오를 한 번 재생한 상태'],
  held: '보류 — 시드 오디오가 3초라 재생 버튼을 누르고 알림창을 여는 사이에 재생이 완료되어 알림창에서 오디오 재생 알림을 볼 수 없다 (해 본 것: 20261205120732017-오디오재생알림.json · 재생 선택 뒤 알림창 열기 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-025',
  name: '오디오 — 오디오 글을 재생해 재생 알림과 알림 채널을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_MEDIA_008, FN_MEDIA_007],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 상세 = new 글상세화면(driver);
  const 알림권한 = 'android.permission.POST_NOTIFICATIONS';
  let 오디오글주소 = '';

  await test.cleanup('치울 것 없음 — 오디오를 재생만 한다', async () => {});

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    오디오글주소 = 글주소만들기(오디오글쓴이, await 사람글찾기(회원, 오디오글쓴이, params.오디오글));
  });

  await test.case(FN_MEDIA_008, async () => {
    await test.step('알림 권한 없이 오디오 재생 버튼 선택', async () => {
      await 권한상태에서(driver, { 뺀다: [알림권한] }, async () => {
        await 홈에들어가기(driver);
        await 글주소로상세열기(driver, 오디오글주소);
        await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
        await 상세.재생버튼누르기();
        await verify('앱이 꺼지지 않고 글 상세 화면이 유지된다', await 상세.떴나(5_000), true);
      });
    });
  });

  await test.case(FN_MEDIA_007, async () => {
    await test.step('오디오 재생 버튼 선택', async () => {
      await verify('앱 화면이 노출된다', await 보이나(driver, 'id=android:id/content'), true, { blocker: true });
      await verify('알림창에 오디오 재생 알림이 노출된다', false, true);
    });
    await test.step('Android 앱 알림 설정 화면 진입', async () => {
      await verify('"오디오 재생" 알림 채널이 표시된다', false, true);
    });
  });
});
