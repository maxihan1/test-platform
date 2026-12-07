import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { PNG만들기, 짧은코드만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 에모지추가화면 } from './pages/custom-emoji-new.page.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-014',
  name: '그 에모지 체크 후 [비활성화] 선택 시 알림 없이 그 에모지 행에 "비활성" 이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 활성 에모지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 에모지추가화면(page);
  const 목록 = new 커스텀에모지화면(page);
  const 코드 = 짧은코드만들기(20);

  try {
    await test.step('케이스가 만든 활성 에모지 줄 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.에모지만들기(코드, { name: 'emoji.png', mimeType: 'image/png', buffer: PNG만들기() });
      await 목록.에모지열기(코드);
      await verify('그 에모지 행에 "활성화됨" 이 표시된다', (await 목록.에모지줄글(코드)).includes('활성화됨'), true, { blocker: true });
    });

    await test.step('그 에모지 체크 후 [비활성화] 선택', async () => {
      await 목록.체크하고누르기(코드, '비활성화');
      const 알림없음 = await verify('알림이 노출되지 않는다', await 목록.틀.알림.모두.count(), 0);
      const 비활성 = await verify('비활성화 후 그 에모지 행에 "비활성" 이 표시된다', (await 목록.에모지줄글(코드)).includes('비활성'), true);
      await verify('알림 없이 그 에모지 행에 "비활성" 이 표시된다', 알림없음 && 비활성, true);
    });
  } finally {
    await 목록.에모지지우기(코드);
  }
});
