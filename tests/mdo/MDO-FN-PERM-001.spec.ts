import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정, 로컬계정만들기 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-001',
  name: '그 계정 상세 화면 진입 시 Moderator 에게 [경고] · [제한] · [정지] 조치 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
    });

    await test.step('그 계정 상세 화면 진입', async () => {
      const 번호 = 계정?.번호 ?? '';
      const 아이디 = 계정?.아이디 ?? '';
      await 로그인하기(page, params.modId, params.modPassword);
      await 상세.열기(번호);
      await 상세.그려질때까지(아이디);
      await verify('그 계정 상세 화면 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), 아이디, { blocker: true });
      const 경고 = await verify('[경고] 조치 버튼이 노출된다', await 상세.버튼('경고').isVisible(), true);
      const 제한 = await verify('[제한] 조치 버튼이 노출된다', await 상세.버튼('제한').isVisible(), true);
      const 정지 = await verify('[정지] 조치 버튼이 노출된다', await 상세.버튼('정지').isVisible(), true);
      await verify('Moderator 에게 [경고] · [제한] · [정지] 조치 버튼이 노출된다', 경고 && 제한 && 정지, true);
    });
  } finally {
    if (계정 !== undefined) {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 계정지우기(page, 계정.번호);
    }
  }
});
