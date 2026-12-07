import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정, 로컬계정만들기 } from './helpers/signup.helper.js';
import { 계정조치화면 } from './pages/account-action-nav-perm.page.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-020',
  name: '그 계정 조치 취하기에서 [동결] 선택 후 [조치 취하기] 선택 시 그 계정 [로그인 상태]가 "동결됨" 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · 케이스가 만든 신규 로컬 계정'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    상태: z.string().describe('조치 뒤 [로그인 상태] 문구').default('동결됨'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
    });

    await test.step('그 계정 조치 취하기에서 [동결] 선택 후 [조치 취하기] 선택', async () => {
      const 번호 = 계정?.번호 ?? '';
      const 조치 = new 계정조치화면(page);
      await 로그인하기(page, params.modId, params.modPassword);
      await 조치.열기(번호, 'none');
      await verify('조치 취하기 화면 제목이 노출된다', await 조치.조치취하기버튼.isVisible(), true, { blocker: true });
      await 조치.조치취하기('동결');
      await 상세.열기(번호);
      await verify('그 계정 [로그인 상태]가 "동결됨" 으로 표시된다', await 상세.로그인상태글(), expected.상태);
    });
  } finally {
    if (계정 !== undefined) {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 계정지우기(page, 계정.번호);
    }
  }
});
