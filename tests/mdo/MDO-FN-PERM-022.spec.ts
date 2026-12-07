import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-022',
  name: 'qa_user2 계정 상세 화면 진입 시 [이메일 바꾸기] · [암호 초기화] 링크가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상: z.string().min(1).describe('대상 계정 아이디 — 역할 없는 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정상세화면(page);
  let 번호 = '';

  await test.step('대상 계정 번호 조회', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, params.대상);
    await verify('대상 계정 번호가 조회된다', /^\d+$/.test(번호), true, { blocker: true });
  });

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기(번호);
    await 화면.그려질때까지(params.대상);
    await verify('대상 계정 상세 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), params.대상, { blocker: true });
    const 숨김1 = await verify('[이메일 바꾸기] 링크가 노출되지 않는다', await 화면.버튼('이메일 바꾸기').isVisible(), false);
    const 숨김2 = await verify('[암호 초기화] 링크가 노출되지 않는다', await 화면.버튼('암호 초기화').isVisible(), false);
    await verify('[이메일 바꾸기] · [암호 초기화] 링크가 노출되지 않는다', 숨김1 && 숨김2, true);
  });
});
