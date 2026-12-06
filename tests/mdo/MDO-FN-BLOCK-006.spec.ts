import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-006',
  name: '[도메인 검사] 뒤 [도메인 추가하기] 선택 시 "이메일 도메인 차단 규칙을 생성했습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 이메일 도메인 차단 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 새이메일도메인차단화면(page);
  const 도메인 = `${고유이름('rfe')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('새 이메일 도메인 차단 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await verify('[새 이메일 도메인 차단] 제목이 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새 이메일 도메인 차단', { blocker: true });
    });

    await test.step('[도메인 검사] 뒤 [도메인 추가하기] 선택', async () => {
      await 추가.검사하기(도메인);
      await 추가.추가하기();
      await verify('"이메일 도메인 차단 규칙을 생성했습니다" 알림이 노출된다', await 추가.틀.알림.글('이메일 도메인 차단 규칙을 생성했습니다').isVisible(), true);
    });
  } finally {
    차단번호 = await 이메일도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 이메일도메인차단지우기(page, 차단번호);
  }
});
