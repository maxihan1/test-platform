import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 조치화면 } from './pages/account-action.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACTION-006',
  name: '[경고 프리셋] 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정의 조치 취하기 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    프리셋제목: z.string().describe('경고 프리셋 화면 제목').default('경고 프리셋'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 조치 = new 조치화면(page);

  await test.step('qa_user2 계정의 조치 취하기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 조치.열기(await 계정번호찾기(page, params.대상아이디), 'none');
    await verify('[경고 틀을 추가] 링크가 노출된다', await 조치.경고틀추가링크.isVisible(), true, { blocker: true });
  });

  await test.step('[경고 틀을 추가] 선택', async () => {
    await 조치.경고틀추가누르기();
    await verify('[경고 프리셋] 화면으로 이동한다', (await 조치.틀.제목.innerText()).trim(), expected.프리셋제목);
  });
});
