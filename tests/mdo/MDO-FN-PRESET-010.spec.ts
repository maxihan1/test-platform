import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 경고프리셋편집화면 } from './pages/warning-preset-edit.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PRESET-010',
  name: '"/admin/warning_presets/<존재하지 않는 번호>/edit" 주소 진입 시 오류 화면으로 깨지지 않고 페이지가 없다는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는번호: z.string().min(1).describe('경고 프리셋 번호 — 서버에 없는 번호').default('999999999'),
  }),
  expected: z.object({
    없음문구: z.string().describe('없는 페이지 안내').default('찾으려는 페이지가 존재하지 않습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 경고프리셋편집화면(page);

  await test.step('"/admin/warning_presets/<존재하지 않는 번호>/edit" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(params.없는번호);
    await verify('화면 제목이 노출된다', await 화면.오류.제목.isVisible(), true, { blocker: true });
    await verify('오류 화면으로 깨지지 않고 페이지가 없다는 안내가 노출된다', await 화면.오류.문구(expected.없음문구).isVisible(), true);
  });
});
