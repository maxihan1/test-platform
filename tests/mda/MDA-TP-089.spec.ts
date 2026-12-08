import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 폰상태에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 가입단계열기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 개인정보화면 } from './pages/privacy-policy.page.js';
import { 서버규칙화면 } from './pages/server-rules.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';

const FN_SIGNUP_002 = defineCase({
  tcId: 'MDA-FN-SIGNUP-002',
  name: '[당신의 개인정보] 화면 통신 끊긴 채 [동의합니다] 버튼 선택 시 서버 개인정보처리방침 링크가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [서버 규칙] 화면; 통신 끊김 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-089',
  name: '통신을 끊고 개인정보 화면에 들어가 서버 방침 링크를 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_SIGNUP_002],
});

test(procedure, async ({ driver }) => {
  const 규칙 = new 서버규칙화면(driver);
  const 개인정보 = new 개인정보화면(driver);

  await test.cleanup('치울 것 없음 — 가입을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(FN_SIGNUP_002, async () => {
    await test.step('[서버 규칙] 화면 진입', async () => {
      await 가입단계열기(driver, '서버 규칙', 초대링크);
      await verify('[서버 규칙] 화면이 노출된다', await 규칙.떴나(), true, { blocker: true });
    });
    await test.step('통신 끊긴 채 [동의합니다] 버튼 선택', async () => {
      const 제목들 = await 폰상태에서(driver, { 네트워크: '끊김' }, async () => {
        await 규칙.동의누르기();
        if (!(await 개인정보.떴나(20_000))) return undefined;
        return 개인정보.링크제목들();
      });
      if (제목들 === undefined) {
        await verify.unread('서버 개인정보처리방침 링크가 노출되지 않는다', '[당신의 개인정보] 화면이 안 떠 링크 목록을 못 읽음');
        return;
      }
      await verify('서버 개인정보처리방침 링크가 노출되지 않는다', 제목들.some((제목) => 제목.includes('개인정보처리방침')), false);
    });
  });
});
