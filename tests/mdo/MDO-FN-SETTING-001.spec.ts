import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-001',
  name: '"/admin/settings" 주소 진입 시 "/admin/settings/branding" 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    도착주소: z.string().describe('도착 화면 주소').default('/admin/settings/branding'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버설정브랜딩화면(page);

  await test.step('"/admin/settings" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('/admin/settings');
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    await verify('"/admin/settings/branding" 화면으로 이동한다', new URL(page.url()).pathname, expected.도착주소);
  });
});
