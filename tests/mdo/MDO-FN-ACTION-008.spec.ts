import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름, 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 처벌상세화면 } from './pages/dispute-strike-review-fix-a.page.js';
import { 경고프리셋화면 } from './pages/warning-presets.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-008',
  name: '조치 취하기에서 [경고 틀 사용하기] 선택 후 [커스텀 경고]에 문구 입력 시 [커스텀 경고] 입력칸이 선택사항 여러 줄 입력칸으로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 경고 프리셋 1개 이상'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    경고문구: z.string().min(1).describe('커스텀 경고 문구 — 아무 글자').default('자동 테스트 커스텀 경고'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 프리셋 = new 경고프리셋화면(page);
  const 조치 = new 조치화면(page);
  const 상세 = new 계정상세화면(page);
  const 처벌 = new 처벌상세화면(page);
  const 틀제목 = 고유이름('preset');
  const 틀본문 = `자동 테스트 프리셋 ${고유이름('t')}`;
  let 계정: 만든계정 | undefined;
  let 틀만듦 = false;

  try {
    await test.step('경고 프리셋을 만든 뒤 신규 로컬 계정 조치 취하기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 프리셋.프리셋만들기(틀제목, 틀본문);
      틀만듦 = true;
      계정 = await 로컬계정만들기(page);
      await 조치.열기(계정.번호);
      await verify('[조치 취하기] 버튼이 노출된다', await 조치.조치취하기.isVisible(), true, { blocker: true });
    });

    await test.step('조치 취하기에서 [경고 틀 사용하기] 선택 후 [커스텀 경고]에 문구 입력', async () => {
      const 고를틀 = (await 조치.경고틀항목들().allInnerTexts()).map((t) => t.trim()).find((t) => t.startsWith(`${틀제목} - `)) ?? '';
      await 조치.경고틀고르기(고를틀);
      await 조치.커스텀경고쓰기(params.경고문구);
      const 모양 = await 조치.커스텀경고모양();
      const 여러줄 = await verify('[커스텀 경고] 입력칸이 여러 줄 입력칸으로 노출된다', 모양.태그, 'textarea');
      const 선택 = await verify('[커스텀 경고] 입력칸이 선택사항으로 노출된다', 모양.필수, false);
      await verify('[커스텀 경고] 입력칸이 선택사항 여러 줄 입력칸으로 노출된다', 여러줄 && 선택, true);
    });

    await test.step('[경고 보내기]로 조치 적용 후 처벌 상세 진입', async () => {
      await 조치.유형고르기('경고 보내기');
      await 조치.알림끄기();
      await 조치.제출();
      await 상세.열기(계정?.번호 ?? '');
      await 상세.처벌상세열기();
      await verify('처벌 상세에 프리셋 본문 뒤로 빈 줄을 두고 커스텀 경고가 이어 붙는다', (await 처벌.본문글()).includes(`${틀본문}\n\n${params.경고문구}`), true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
    if (틀만듦) await 프리셋.프리셋지우기(틀제목);
  }
});
