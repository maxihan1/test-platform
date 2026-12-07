import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { IP규칙화면 } from './pages/ip-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-022',
  name: 'IP 규칙 화면에서 없는 IP 검색 시 "아무 것도 없습니다!" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 일치하는 IP 규칙 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는IP: z.string().min(1).describe('찾을 IP — IP 규칙 목록에 없는 주소').default('203.0.113.254'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new IP규칙화면(page);

  await test.step('IP 규칙 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.열기();
    await verify('[IP 규칙들] 제목이 노출된다', ((await 목록.틀.제목.textContent()) ?? '').trim(), 'IP 규칙들', { blocker: true });
  });

  await test.step('IP 규칙 화면에서 없는 IP 검색', async () => {
    await 목록.검색(params.없는IP);
    await verify('"아무 것도 없습니다!" 문구가 노출된다', await 목록.없음문구.isVisible(), true);
  });
});
