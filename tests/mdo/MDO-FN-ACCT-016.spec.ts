import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 새창로그인, 프로필꾸미기, 확인된계정만들기 } from './helpers/account-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-016',
  name: '그 계정 상세 화면 진입 시 프로필 카드에 프로필 항목 4개가 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 프로필 항목 4개를 채운 신규 로컬 계정'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    항목수: z.number().int().min(1).max(4).describe('채울 프로필 항목 수 — 4 이하').default(4),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('프로필 항목을 채운 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 확인된계정만들기(page);
      const 창 = await 새창로그인(page, 계정.이메일, 계정.암호);
      try {
        await 프로필꾸미기(창, { 항목수: params.항목수 });
      } finally {
        await 창.context().close();
      }
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('그 계정 상세 화면 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 상세.열기(번호);
      await verify('프로필 카드에 프로필 항목 4개가 표시된다', await 상세.프로필항목들.count(), params.항목수);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
