import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-045',
  name: '[데이터 삭제] 뒤 그 계정 상세 화면 진입 시 정지 안내와 버튼 없이 [로그인 상태]에 "삭제됨" 만 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 정지된 이메일 미확인 신규 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    로그인상태: z.string().describe('데이터 삭제 뒤 로그인 상태').default('삭제됨'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('정지된 이메일 미확인 신규 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'suspend');
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('[데이터 삭제] 뒤 그 계정 상세 화면 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 확인창답하기(page, true);
      await 상세.조치누르기('데이터 삭제');
      await 상세.열기(번호);
      await 상세.다시열며기다리기(상세.로그인상태칸(expected.로그인상태), 10_000);
      const 안내없음 = await verify('정지 안내가 노출되지 않는다', await 상세.정지안내.isVisible(), false);
      const 버튼없음 = await verify('[정지 해제] 버튼이 노출되지 않는다', await 상세.조치('정지 해제').isVisible(), false);
      const 삭제됨 = await verify('[로그인 상태]에 "삭제됨" 이 표시된다', await 상세.로그인상태(), expected.로그인상태);
      await verify('정지 안내와 버튼 없이 [로그인 상태]에 "삭제됨" 만 표시된다', 안내없음 && 버튼없음 && 삭제됨, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호).catch(() => undefined);
  }
});
