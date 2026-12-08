import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입단계열기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 계정만들기화면 } from './pages/signup.page.js';

const 초대링크 = 'https://mastodon.maxihan.com/invite/qajoinmt';

const UI_SIGNUP_009 = defineCase({
  tcId: 'MDA-UI-SIGNUP-009',
  name: '"계정 만들기" 제목이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_010 = defineCase({
  tcId: 'MDA-UI-SIGNUP-010',
  name: '[이름] 입력칸이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_011 = defineCase({
  tcId: 'MDA-UI-SIGNUP-011',
  name: '사용자명 입력칸 오른쪽에 "@mastodon.maxihan.com" 이 표시된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_012 = defineCase({
  tcId: 'MDA-UI-SIGNUP-012',
  name: '[이메일] 입력칸이 노출된다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_SIGNUP_013 = defineCase({
  tcId: 'MDA-UI-SIGNUP-013',
  name: '가입 사유 입력칸이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그아웃 상태; [계정 만들기] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-090',
  name: '가입 양식 — 화면 모양을 보고 입력 규칙에 따라 다음 버튼이 켜지고 꺼지는 것을 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [UI_SIGNUP_009, UI_SIGNUP_010, UI_SIGNUP_011, UI_SIGNUP_012, UI_SIGNUP_013],
});

test(procedure, async ({ driver }) => {
  const 가입 = new 계정만들기화면(driver);

  await test.cleanup('치울 것 없음 — 가입을 보내지 않는다', async () => {});

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
  });

  await test.case(UI_SIGNUP_009, async () => {
    await test.step('[계정 만들기] 화면 진입', async () => {
      await 가입단계열기(driver, '계정 만들기', 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await verify('"계정 만들기" 제목이 노출된다', await 가입.제목읽기(), '계정 만들기');
    });
  });

  await test.case(UI_SIGNUP_010, async () => {
    await test.step('[계정 만들기] 화면 이름 입력칸 영역 진입', async () => {
      await 가입단계열기(driver, '계정 만들기', 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await verify('[이름] 입력칸이 노출된다', await 가입.칸보이나('이름'), true);
    });
  });

  await test.case(UI_SIGNUP_011, async () => {
    await test.step('[계정 만들기] 화면 사용자명 입력칸 영역 진입', async () => {
      await 가입단계열기(driver, '계정 만들기', 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await verify('사용자명 입력칸 오른쪽에 "@mastodon.maxihan.com" 이 표시된다', await 가입.도메인읽기(), '@mastodon.maxihan.com');
    });
  });

  await test.case(UI_SIGNUP_012, async () => {
    await test.step('[계정 만들기] 화면 입력칸 목록 진입', async () => {
      await 가입단계열기(driver, '계정 만들기', 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await verify('[이메일] 입력칸이 노출된다', await 가입.칸보이나('이메일'), true);
      await verify('[암호] 입력칸이 노출된다', await 가입.칸보이나('암호'), true);
      await verify('[암호 확인] 입력칸이 노출된다', await 가입.칸보이나('암호 확인'), true);
    });
  });

  await test.case(UI_SIGNUP_013, async () => {
    await test.step('[계정 만들기] 화면 전체 스크롤', async () => {
      await 가입단계열기(driver, '계정 만들기', 초대링크);
      await verify('[계정 만들기] 화면이 노출된다', await 가입.떴나(), true, { blocker: true });
      await 가입.끝까지굴리기();
      await verify('가입 사유 입력칸이 노출되지 않는다', await 가입.가입사유칸보이나(), false);
      await verify('[생년월일] 입력칸이 노출되지 않는다', await 가입.생년월일칸보이나(), false);
    });
  });
});
