import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 경고프리셋편집화면 } from './pages/warning-preset-edit.page.js';
import { 경고프리셋화면 } from './pages/warning-presets.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PRESET-004',
  name: '목록의 그 프리셋 제목 선택 시 "경고 프리셋 편집" 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 경고 프리셋'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    화면제목: z.string().describe('편집 화면 제목').default('경고 프리셋 편집'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 경고프리셋화면(page);
  const 편집 = new 경고프리셋편집화면(page);
  const 제목 = `자동 테스트 프리셋 ${고유이름('p')}`;

  try {
    await test.step('경고 프리셋 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.프리셋만들기(제목, '자동 테스트 경고 문구');
      await verify('케이스가 만든 경고 프리셋 제목이 노출된다', await 화면.프리셋링크(제목).isVisible(), true, { blocker: true });
    });

    await test.step('목록의 그 프리셋 제목 선택', async () => {
      await 화면.프리셋열기(제목);
      await verify('"경고 프리셋 편집" 화면이 노출된다', (await 편집.틀.제목.textContent())?.trim() ?? '', expected.화면제목);
    });
  } finally {
    await 화면.프리셋지우기(제목);
  }
});
