import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입값만들기, 가입양식새로열기, 수신함떴나 } from './helpers/signup.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';
import { 시스템토스트읽기, 앞글자요소누르기 } from './helpers/onboarding.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';

const FN_ONBOARD_001 = defineCase({
  tcId: 'MDA-FN-ONBOARD-001',
  name: '[수신함 확인하기] 화면 [이메일 앱 열기] 버튼 선택 시 "이 동작을 처리할 앱이 없습니다" 토스트가 노출된다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태; [수신함 확인하기] 화면; 이메일 앱 없는 기기'],
  techniques: ['동등 분할'],
  held: '보류 — 이메일 앱이 없는 디바이스 — 테스트 디바이스에 이메일 앱이 설치되어 있다 (해 본 것: 20261205104417229-설정화면정보.json · 앱 설정 확인 1번)',
  params: z.object({
    초대링크: z.string().min(1).describe('가입 화면을 여는 초대 링크 — 횟수 · 기한이 없는 초대').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-130',
  name: '이메일 앱이 없는 기기에서 이메일 앱 열기를 누른다',
  platforms: ['android'],
  precondition: ['이메일 확인 대기 계정 로그인 상태'],
  cases: [FN_ONBOARD_001],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  const 수신함까지가기 = async (초대링크: string): Promise<boolean> => {
    if (await 수신함떴나(driver, 3_000)) return true;
    await 가입양식새로열기(driver, 초대링크);
    await 가입.모두적기(가입값만들기());
    await 가입.다음누르기();
    return 수신함떴나(driver);
  };

  await test.cleanup('치울 것 없음 — 가입한 tc_signup 계정은 실행 준비가 지운다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_ONBOARD_001, async ({ params: 값 }) => {
    await test.step('가입 양식을 끝까지 보내 [수신함 확인하기] 화면 진입', async () => {
      await verify('가입 직후 [수신함 확인하기] 화면이 노출된다', await 수신함까지가기(값.초대링크), true, { blocker: true });
    });
    await test.step('[이메일 앱 열기] 버튼 선택', async () => {
      await 앞글자요소누르기(driver, '이메일 앱 열기');
      await verify('"이 동작을 처리할 앱이 없습니다" 토스트가 노출된다', await 시스템토스트읽기(driver), '이 동작을 처리할 앱이 없습니다');
    });
  });
});
