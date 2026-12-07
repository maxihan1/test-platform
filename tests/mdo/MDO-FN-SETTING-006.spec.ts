import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-006',
  name: '[서버 설명]에 200자 입력 시 입력칸에 200자가 모두 들어간다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 브랜딩 탭'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('서버 설명에 넣을 글자 수 — 1~200').default(200),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정브랜딩화면(page);

  await test.step('서버 설정 브랜딩 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설명] 입력칸이 노출된다', await 화면.서버설명칸.isVisible(), true, { blocker: true });
  });

  await test.step('[서버 설명]에 200자 입력', async () => {
    await 화면.넣기(화면.서버설명칸, '가'.repeat(params.글자수));
    await verify('입력칸에 200자가 모두 들어간다', (await 화면.서버설명칸.inputValue()).length, params.글자수);
  });
});
