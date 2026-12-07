import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TAG-004',
  name: '#가을 해시태그 상세 진입 시 통계 타일이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['대시보드 보기 없이 분류 관리만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    taxoRoleId: z.string().describe('분류 관리 역할 아이디').optional().meta({ secret: true, account: '대시보드 보기 없이 분류 관리만 가진 역할' }),
    taxoRolePassword: z.string().describe('분류 관리 역할 비밀번호').optional().meta({ secret: true, account: '대시보드 보기 없이 분류 관리만 가진 역할' }),
    태그이름: z.string().min(1).describe('열어 볼 해시태그 이름 — 서버에 있는 해시태그').default('가을'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 해시태그목록화면(page);
  const 상세 = new 해시태그상세화면(page);

  await test.step('#가을 해시태그 상세 진입', async () => {
    await 로그인하기(page, params.taxoRoleId, params.taxoRolePassword);
    await 상세.열기(await 목록.태그번호(params.태그이름));
    await verify('[표시되는 이름] 입력칸이 노출된다', await 상세.표시이름칸.isVisible(), true, { blocker: true });
    await verify('통계 타일이 노출되지 않는다', await 상세.고유한사용.isVisible(), false);
  });
});
