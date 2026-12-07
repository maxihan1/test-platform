import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-009',
  name: '조치 취하기에서 [경고 보내기] 선택 후 [조치 취하기] 선택 시 계정 상세 [과거 처벌]에 처벌 카드 1건이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    처벌수: z.number().describe('경고 뒤 처벌 카드 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  const 조치 = new 조치화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('조치 취하기에서 [경고 보내기] 선택 후 [조치 취하기] 선택', async () => {
      const 번호 = 계정?.번호 ?? '';
      await 조치.열기(번호);
      await 조치.유형고르기('경고 보내기');
      await 조치.제출();
      await 상세.열기(번호);
      await verify('계정 상세 [과거 처벌]에 처벌 카드 1건이 표시된다', await 상세.처벌카드들.count(), expected.처벌수);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
