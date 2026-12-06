import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { PNG만들기, 짧은코드만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 에모지추가화면 } from './pages/custom-emoji-new.page.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';
import type { Page } from '@playwright/test';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-018',
  name: '[로컬]에서 그 에모지 [목록에서 제거] 뒤 "/api/v1/custom_emojis" 요청 시 응답 목록에 그 짧은 코드가 없다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 목록에 실린 에모지'],
  held: '보류 — 검증 실패: 제거 전 "/api/v1/custom_emojis" 응답 목록에 그 짧은 코드가 있다. 서버가 이 응답을 캐시(max-age=300)해 신규 에모지가 3번 모두 10초 안에 안 보임',
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

async function 응답코드들(page: Page): Promise<string[]> {
  const 응답 = await page.request.get('/api/v1/custom_emojis');
  if (!응답.ok()) throw new Error(`/api/v1/custom_emojis 요청 실패 — ${응답.status()}`);
  return ((await 응답.json()) as { shortcode: string }[]).map((줄) => 줄.shortcode);
}

async function 응답이될때까지(page: Page, 코드: string, 있어야: boolean, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  let 있음 = (await 응답코드들(page)).includes(코드);
  while (있음 !== 있어야 && Date.now() < 끝) {
    await new Promise((다음) => setTimeout(다음, 1000));
    있음 = (await 응답코드들(page)).includes(코드);
  }
  return 있음;
}

test(spec, async ({ page, params }) => {
  const 추가 = new 에모지추가화면(page);
  const 목록 = new 커스텀에모지화면(page);
  const 코드 = 짧은코드만들기(20);

  try {
    await test.step('케이스가 만든 목록에 실린 에모지 줄 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.에모지만들기(코드, { name: 'emoji.png', mimeType: 'image/png', buffer: PNG만들기() });
      await 목록.에모지열기(코드);
      await verify('그 에모지 행에 "목록에 실림" 이 표시된다', (await 목록.에모지줄글(코드)).includes('목록에 실림'), true, { blocker: true });
      await verify('제거 전 "/api/v1/custom_emojis" 응답 목록에 그 짧은 코드가 있다', await 응답이될때까지(page, 코드, true, 10_000), true, { blocker: true });
    });

    await test.step('[로컬]에서 그 에모지 [목록에서 제거] 뒤 "/api/v1/custom_emojis" 요청', async () => {
      await 목록.체크하고누르기(코드, '목록에서 제거');
      await verify('응답 목록에 그 짧은 코드가 없다', await 응답이될때까지(page, 코드, false, 10_000), false);
    });
  } finally {
    await 목록.에모지지우기(코드);
  }
});
