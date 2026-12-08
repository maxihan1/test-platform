import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뒤로보냈다오기, 뜰때까지, 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입단계열기, 가입칸비었나, 확인창보이나, 키보드내리기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 개인정보화면 } from './pages/privacy-policy.page.js';
import { type 가입칸, 계정만들기화면 } from './pages/signup.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';
const 유효값 = { 사용자명: 'tc_signup_form', 이메일: 'tc_signup@maxihan.com', 암호: 'qa_pass_01', '암호 확인': 'qa_pass_01' } as const;
const 모든칸: 가입칸[] = ['이름', '사용자명', '이메일', '암호', '암호 확인'];

const FN_SIGNUP_024 = defineCase({
  tcId: 'MDA-FN-SIGNUP-024',
  name: '[계정 만들기] 화면 앱을 5초 내렸다 올리기 시 입력한 사용자명 · 이메일 값이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_025 = defineCase({
  tcId: 'MDA-FN-SIGNUP-025',
  name: '[계정 만들기] 화면 화면을 가로로 돌렸다 세로로 되돌리기 시 입력한 사용자명 · 이메일 값이 그대로 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_022 = defineCase({
  tcId: 'MDA-FN-SIGNUP-022',
  name: '[계정 만들기] 화면 값 입력 상태에서 기기 뒤로 가기 선택 시 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면; 사용자명과 이메일, 두 암호 칸에 유효 값 입력 상태'],
  params: z.object({}),
  expected: null,
});

const FN_SIGNUP_023 = defineCase({
  tcId: 'MDA-FN-SIGNUP-023',
  name: '[계정 만들기] 화면 [당신의 개인정보] 화면 [동의합니다] 버튼 다시 선택 시 [계정 만들기] 화면 입력칸이 모두 빈 칸으로 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면에 값 입력 후 뒤로 가기로 나온 상태'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-093',
  name: '가입 양식 — 값을 넣고 내렸다 올리기 · 회전 · 뒤로 가기 뒤 값을 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_024, FN_SIGNUP_025, FN_SIGNUP_022, FN_SIGNUP_023],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);
  const 개인정보 = new 개인정보화면(driver);

  async function 유효값채운양식(): Promise<void> {
    await 가입단계열기(driver, '계정 만들기', 초대링크);
    await 가입.모두적기(유효값);
  }

  async function 뒤로가서개인정보떴나(): Promise<boolean> {
    await 키보드내리기(driver);
    await driver.back();
    return 개인정보.떴나(10_000);
  }

  await test.cleanup('치울 것 없음 — 가입을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_024, async () => {
    await test.step('내렸다 올리기 전 [계정 만들기] 화면 네 칸에 유효 값 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
    });
    await test.step('앱을 5초 내렸다 올리기', async () => {
      await 뒤로보냈다오기(driver, 5);
      await 가입.떴나(15_000);
      await verify('입력한 사용자명 · 이메일 값이 그대로 표시된다', `${await 가입.칸읽기('사용자명')} · ${await 가입.칸읽기('이메일')}`, `${유효값.사용자명} · ${유효값.이메일}`);
    });
  });

  await test.case(FN_SIGNUP_025, async () => {
    await test.step('회전 전 [계정 만들기] 화면 네 칸에 유효 값 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
    });
    await test.step('화면을 가로로 돌렸다 세로로 되돌리기', async () => {
      await 폰상태에서(driver, { 방향: '가로' }, async () => {
        await 뜰때까지(driver, 계정만들기화면.사용자명칸, 15_000);
      });
      await 가입.떴나(15_000);
      await verify('입력한 사용자명 · 이메일 값이 그대로 표시된다', `${await 가입.칸읽기('사용자명')} · ${await 가입.칸읽기('이메일')}`, `${유효값.사용자명} · ${유효값.이메일}`);
    });
  });

  await test.case(FN_SIGNUP_022, async () => {
    await test.step('뒤로 가기 전 [계정 만들기] 화면 네 칸에 유효 값 입력', async () => {
      await 유효값채운양식();
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
    });
    await test.step('값 입력 상태에서 기기 뒤로 가기 선택', async () => {
      await 키보드내리기(driver);
      await driver.back();
      await verify('확인 창이 노출되지 않는다', await 확인창보이나(driver), false);
      await verify('[당신의 개인정보] 화면으로 이동한다', await 개인정보.떴나(10_000), true);
    });
  });

  await test.case(FN_SIGNUP_023, async () => {
    await test.step('[계정 만들기] 화면에 값 입력 후 뒤로 가기', async () => {
      await 유효값채운양식();
      await verify('[당신의 개인정보] 화면이 노출된다', await 뒤로가서개인정보떴나(), true, { blocker: true });
    });
    await test.step('[당신의 개인정보] 화면 [동의합니다] 버튼 다시 선택', async () => {
      await 개인정보.동의해서가입열기();
      const 빈칸들: boolean[] = [];
      for (const 칸 of 모든칸) 빈칸들.push(await 가입칸비었나(driver, 칸));
      await verify('[계정 만들기] 화면 입력칸이 모두 빈 칸으로 표시된다', 빈칸들.every(Boolean), true);
    });
  });
});
