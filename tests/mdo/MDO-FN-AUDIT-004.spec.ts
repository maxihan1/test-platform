import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-004',
  name: '감사 로그에서 기록 없는 관리자와 동작으로 필터 시 "로그를 찾을 수 없습니다" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 기록 0건인 필터 조합'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    관리자: z.string().min(1).describe('필터할 관리자 — 그 동작 기록이 없는 계정').default('qa_role_emoji'),
    동작: z.string().min(1).describe('필터할 동작 — 그 관리자가 한 적 없는 동작').default('계정 정지'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그 = new 감사로그화면(page);

  await test.step('감사 로그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 로그.열기();
    await verify('감사 로그 제목이 노출된다', (await 로그.틀.제목.innerText()).trim(), '감사 로그', { blocker: true });
  });

  await test.step('감사 로그에서 기록 없는 관리자와 동작으로 필터', async () => {
    await 로그.고르기(로그.사용자선택, params.관리자);
    await 로그.고르기(로그.동작선택, params.동작);
    await verify('"로그를 찾을 수 없습니다" 문구가 노출된다', await 로그.없음문구.isVisible(), true);
  });
});
