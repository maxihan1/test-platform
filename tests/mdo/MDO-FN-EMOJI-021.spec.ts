import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { PNG만들기, 짧은코드만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 에모지추가화면 } from './pages/custom-emoji-new.page.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-021',
  name: '[업로드] 선택 후 뒤로 가기 시 입력한 짧은 코드의 커스텀 에모지가 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 커스텀 에모지 업로드 화면 · 신규 짧은 코드 · PNG 이미지 입력'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    생긴수: z.number().describe('생긴 커스텀 에모지 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 추가 = new 에모지추가화면(page);
  const 목록 = new 커스텀에모지화면(page);
  const 코드 = 짧은코드만들기(20);

  try {
    await test.step('커스텀 에모지 업로드 화면에서 신규 짧은 코드 · PNG 이미지 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await 추가.입력(코드, { name: 'emoji.png', mimeType: 'image/png', buffer: PNG만들기() });
      await verify('[짧은 코드] 입력칸에 신규 짧은 코드가 들어간다', await 추가.짧은코드칸.inputValue(), 코드, { blocker: true });
    });

    await test.step('[업로드] 선택 후 뒤로 가기', async () => {
      await 추가.제출후뒤로가기();
      await 목록.에모지열기(코드);
      await verify('입력한 짧은 코드의 커스텀 에모지가 두 번 처리되지 않고 1건만 남는다', await 목록.에모지줄(코드).count(), expected.생긴수);
    });
  } finally {
    await 목록.에모지지우기(코드);
  }
});
