import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { PNG만들기, 짧은코드만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 에모지추가화면 } from './pages/custom-emoji-new.page.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-017',
  name: '그 에모지 체크 후 [복사] 선택 시 알림 없이 [커스텀 에모지] 목록으로 돌아온다',
  platforms: ['desktop'],
  precondition: ['커스텀 에모지 화면만 볼 수 있는 역할 계정 로그인 상태 · 케이스가 만든 에모지'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    emojiRoleId: z.string().describe('커스텀 에모지 역할 아이디').optional().meta({ secret: true, account: '커스텀 에모지 화면만 볼 수 있는 역할' }),
    emojiRolePassword: z.string().describe('커스텀 에모지 역할 비밀번호').optional().meta({ secret: true, account: '커스텀 에모지 화면만 볼 수 있는 역할' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 에모지추가화면(page);
  const 목록 = new 커스텀에모지화면(page);
  const 코드 = 짧은코드만들기(20);

  try {
    await test.step('케이스가 만든 에모지를 커스텀 에모지 역할로 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.에모지만들기(코드, { name: 'emoji.png', mimeType: 'image/png', buffer: PNG만들기() });
      await 로그인하기(page, params.emojiRoleId, params.emojiRolePassword);
      await 목록.에모지열기(코드, false);
      await verify('케이스가 만든 에모지 줄이 노출된다', await 목록.에모지줄(코드).isVisible(), true, { blocker: true });
    });

    await test.step('그 에모지 체크 후 [복사] 선택', async () => {
      await 목록.체크하고누르기(코드, '복사');
      await verify('알림 없이 [커스텀 에모지] 목록으로 돌아온다', new URL(page.url()).pathname === '/admin/custom_emojis' && (await 목록.틀.알림.모두.count()) === 0, true);
    });
  } finally {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 목록.에모지지우기(코드);
  }
});
