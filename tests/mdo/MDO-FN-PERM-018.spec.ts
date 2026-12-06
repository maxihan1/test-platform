import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-018',
  name: '계정 목록에서 qa_user2 선택 시 qa_user2 계정 상세 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    대상: z.string().min(1).describe('선택할 계정 아이디 — 이 서버에 있는 로컬 계정 아이디').default('qa_user2'),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 계정목록화면(page);
  const 상세 = new 계정상세화면(page);
  const 아이디 = params.대상;

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 목록.열기('?origin=local');
    await verify('계정 목록 화면 제목이 노출된다', (await 목록.틀.제목.innerText()).trim(), '계정', { blocker: true });
  });

  await test.step('계정 목록에서 qa_user2 선택', async () => {
    await 목록.아이디검색(아이디);
    await 목록.계정링크(아이디).click();
    await 상세.그려질때까지(아이디);
    await verify('qa_user2 계정 상세 화면이 노출된다', (await 상세.틀.제목.innerText()).trim(), 아이디);
  });
});
