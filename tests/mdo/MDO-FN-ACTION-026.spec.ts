import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-026',
  name: '[데이터 삭제] 선택 · 확인 창 수락 뒤 그 계정 상세 진입 시 [로그인 상태]가 "정지 됨" 으로 표시되고 데이터가 완전히 삭제됐다는 안내 문구가 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태 · 정지된 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    로그인상태: z.string().describe('데이터 삭제 뒤 로그인 상태').default('정지 됨'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('정지된 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'suspend');
      await 상세.열기(계정.번호);
      await verify('Owner 계정 로그인 상태 · 정지된 신규 로컬 계정', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('[데이터 삭제] 선택 · 확인 창 수락 뒤 그 계정 상세 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 확인창답하기(page, true);
      await 상세.조치누르기('데이터 삭제');
      await 상세.열기(번호);
      await 상세.다시열며기다리기(상세.삭제안내, 15_000);
      const 상태 = await verify('[로그인 상태]가 "정지 됨" 으로 표시된다', await 상세.로그인상태(), expected.로그인상태);
      const 안내 = await verify('데이터가 완전히 삭제됐다는 안내 문구가 노출된다', await 상세.삭제안내.isVisible(), true);
      await verify('[로그인 상태]가 "정지 됨" 으로 표시되고 데이터가 완전히 삭제됐다는 안내 문구가 노출된다', 상태 && 안내, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호).catch(() => undefined);
  }
});
