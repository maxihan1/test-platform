import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 경고프리셋화면 } from './pages/warning-presets.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PRESET-009',
  name: '[새로 추가] 선택 후 뒤로 가기 시 입력한 경고 프리셋이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 경고 프리셋 화면 · 신규 제목 · 프리셋 텍스트 입력'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    생긴수: z.number().describe('생긴 경고 프리셋 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 경고프리셋화면(page);
  const 제목 = `자동 테스트 프리셋 ${고유이름('p')}`;

  try {
    await test.step('경고 프리셋 화면에서 신규 제목 · 프리셋 텍스트 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await 화면.입력(제목, '자동 테스트 경고 문구');
      await verify('[제목] 입력칸에 신규 제목이 들어간다', await 화면.제목칸.inputValue(), 제목, { blocker: true });
    });

    await test.step('[새로 추가] 선택 후 뒤로 가기', async () => {
      await 화면.제출후뒤로가기();
      await 화면.열기();
      await verify('입력한 경고 프리셋이 두 번 처리되지 않고 1건만 남는다', await 화면.프리셋링크(제목).count(), expected.생긴수);
    });
  } finally {
    await 화면.프리셋지우기(제목);
  }
});
