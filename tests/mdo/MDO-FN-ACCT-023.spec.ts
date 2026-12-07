import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-023',
  name: 'qa_user2 계정 상세 화면 진입 시 [과거 처벌] 제목 아래 "이 계정에는" 으로 시작하는 처벌 횟수 문구와 처벌 카드가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 처벌 기록이 있는 qa_user2'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
    const 제목 = await verify('[과거 처벌] 제목이 노출된다', await 상세.처벌제목.isVisible(), true);
    const 문구 = await verify('"이 계정에는" 으로 시작하는 처벌 횟수 문구가 노출된다', await 상세.처벌횟수문구.isVisible(), true);
    const 카드 = await verify('처벌 카드가 노출된다', await 상세.처벌카드들.first().isVisible(), true);
    await verify('[과거 처벌] 제목 아래 "이 계정에는" 으로 시작하는 처벌 횟수 문구와 처벌 카드가 노출된다', 제목 && 문구 && 카드, true);
  });
});
