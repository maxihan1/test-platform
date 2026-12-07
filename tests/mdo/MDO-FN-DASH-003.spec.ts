import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';
import { 서버규칙화면 } from './pages/rules-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-003',
  name: '대시보드 화면 진입 시 제목 아래 "아직 서버 규칙을 정하지 않았습니다." 경고와 [서버 규칙 관리] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 규칙 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  const 규칙 = new 서버규칙화면(page);

  await test.step('서버 규칙 0건 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 규칙.열기();
    await verify('서버 규칙이 0건 표시된다', await 규칙.규칙들.count(), 0, { blocker: true });
  });

  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    const 경고 = await verify('"아직 서버 규칙을 정하지 않았습니다." 경고가 노출된다', await 화면.서버규칙경고.isVisible(), true);
    const 링크 = await verify('[서버 규칙 관리] 링크가 노출된다', await 화면.서버규칙관리.isVisible(), true);
    await verify('제목 아래 "아직 서버 규칙을 정하지 않았습니다." 경고와 [서버 규칙 관리] 링크가 노출된다', 경고 && 링크, true);
  });
});
