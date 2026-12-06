import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 정보페이지화면 } from './pages/about-settings.page.js';
import { 규칙추가화면 } from './pages/rule-new.page.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-011',
  name: '정보 페이지 "/about" 진입 시 그 규칙이 서버 규칙 목록에 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 서버 규칙'],
  held: '보류 — 검증 실패: 그 규칙이 서버 규칙 목록에 표시된다. "/about" 이 읽는 "/api/v2/instance" 응답을 서버가 캐시(max-age=300)해 신규 규칙이 PC 에서 4번 모두 안 보임',
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 규칙추가화면(page);
  const 목록 = new 서버규칙화면(page);
  const 정보 = new 정보페이지화면(page);
  const 규칙 = `자동 테스트 규칙 ${고유이름('r')}`;

  try {
    await test.step('서버 규칙 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.규칙만들기(규칙);
    });

    await test.step('정보 페이지 "/about" 진입', async () => {
      await 정보.열기();
      await verify('[서버 규칙] 버튼이 노출된다', await 정보.서버규칙버튼.isVisible(), true, { blocker: true });
      await 정보.규칙펼치기();
      await verify('그 규칙이 서버 규칙 목록에 표시된다', await 정보.규칙뜰때까지(규칙), true);
    });
  } finally {
    await 목록.규칙지우기(규칙);
  }
});
