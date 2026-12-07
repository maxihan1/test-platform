import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-003',
  name: '감사 로그 화면 진입 시 로그 줄에 관리자 이름 · 대상이 든 문장과 시각이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 남긴 계정 조치 감사 기록'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    관리자아이디: z.string().min(1).describe('Owner 계정 아이디 — 감사 로그에 보이는 관리자 이름').default('qa_admin'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그 = new 감사로그화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('계정 조치 감사 기록 남기기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'silence');
      await verify('제한 조치를 남긴 계정 번호가 있다', 계정.번호 !== '', true, { blocker: true });
    });

    await test.step('감사 로그 화면 진입', async () => {
      await 로그.열기();
      const 찾을글 = new RegExp(`${params.관리자아이디} 님이 .*${계정?.아이디 ?? ''}`);
      const 줄 = 로그.기록(찾을글);
      const 문장 = await verify('로그 줄에 관리자 이름 · 대상이 든 문장이 표시된다', await 줄.first().isVisible(), true);
      const 시각 = await verify('로그 줄에 시각이 표시된다', 문장 && (await 로그.기록시각글(찾을글)) !== '', true);
      await verify('로그 줄에 관리자 이름 · 대상이 든 문장과 시각이 표시된다', 문장 && 시각, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
