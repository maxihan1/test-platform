import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { PNG만들기, 짧은코드만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 에모지추가화면 } from './pages/custom-emoji-new.page.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-008',
  name: '[짧은 코드]에 129자 입력 · PNG 선택 후 [업로드] 선택 시 에모지가 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 커스텀 에모지 추가 화면'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('짧은 코드 글자 수 — 129 이상').default(129),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 에모지추가화면(page);
  const 목록 = new 커스텀에모지화면(page);
  const 코드 = 짧은코드만들기(params.글자수);

  try {
    await test.step('새 커스텀 에모지 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await verify('[새 커스텀 에모지 추가] 화면 제목이 노출된다', (await 추가.틀.제목.textContent())?.trim() ?? '', '새 커스텀 에모지 추가', { blocker: true });
    });

    await test.step('[짧은 코드]에 129자 입력 · PNG 선택 후 [업로드] 선택', async () => {
      await 추가.입력(코드, { name: 'emoji.png', mimeType: 'image/png', buffer: PNG만들기() });
      await 추가.제출();
      const 오류 = await verify('커스텀 에모지 오류가 노출된다', await 추가.틀.알림.오류.isVisible(), true);
      await 목록.에모지열기(코드);
      const 없음 = await verify('에모지가 만들어지지 않는다', await 목록.에모지줄(코드).count(), 0);
      await verify('에모지가 만들어지지 않고 오류가 노출된다', 오류 && 없음, true);
    });
  } finally {
    await 목록.에모지지우기(코드);
  }
});
