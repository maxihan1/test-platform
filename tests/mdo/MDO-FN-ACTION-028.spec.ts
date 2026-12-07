import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-028',
  name: '[거부] 뒤 계정 목록에서 그 아이디 검색 시 그 계정이 검색 결과에 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 승인 대기 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('승인 대기 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page, { 승인대기: true });
      await 상세.열기(계정.번호);
      await verify('그 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 계정.아이디, { blocker: true });
    });

    await test.step('[거부] 뒤 계정 목록에서 그 아이디 검색', async () => {
      const 아이디 = 계정?.아이디 ?? '';
      const 목록 = new 계정목록화면(page);
      await 확인창답하기(page, true);
      await 상세.조치누르기('거부');
      await 목록.열기('?origin=local');
      await 목록.아이디검색(아이디);
      await 목록.틀.제목.waitFor();
      await 목록.줄없어질때까지(`@${아이디}`, 10_000);
      await verify('그 계정이 검색 결과에 표시되지 않는다', await 목록.표.줄(`@${아이디}`).count(), 0);
    });
  } finally {
    if (계정 !== undefined) {
      const 남은번호 = await 계정번호찾기(page, 계정.아이디).catch(() => null);
      if (남은번호 !== null) await 계정지우기(page, 남은번호);
    }
  }
});
