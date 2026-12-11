import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import type { Page } from '@playwright/test';
import { 초대받은화면 } from './pages/invite.page.js';
import { 초대화면 } from './pages/invites.page.js';

async function 초대를통한팔로우켜기(초대: 초대화면): Promise<void> {
  const 켜짐 = await 초대.생성.evaluate((단추) => {
    const 칸 = [...((단추 as HTMLButtonElement).form?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [])].find((c) => [...(c.labels ?? [])].some((l) => (l.textContent ?? '').includes('초대를 통한 팔로우')));
    if (!칸) return false;
    if (!칸.checked) 칸.click();
    return 칸.checked;
  });
  if (!켜짐) throw new Error('초대 만들기 양식에서 [초대를 통한 팔로우]를 켜지 못했다');
}

export const spec = defineCase({
  tcId: 'MDW-FN-INVITE-003',
  name: '[초대를 통한 팔로우]를 켜고 만든 초대 링크로 비로그인 진입 시 "당신을 초대한 사람:" 문구와 초대한 사람 카드가 노출된다',
  precondition: ['일반 회원이 [초대를 통한 팔로우]를 켜고 만든 초대 링크'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대받은화면(page);
  let 창: Page | undefined;
  let 링크 = '';

  try {
    await test.step('일반 회원이 [초대를 통한 팔로우]를 켜고 초대 링크 만들기', async () => {
      창 = await 다른계정새창(page, params.userId, params.userPassword);
      const 초대 = new 초대화면(창);
      await 초대.열기();
      await 초대를통한팔로우켜기(초대);
      링크 = await 초대.새초대만들기();
      await verify('초대 링크가 만들어진다', 링크.includes('/invite/'), true, { blocker: true });
    });

    await test.step('비로그인으로 초대 링크 진입', async () => {
      await 한국어화면(page);
      await 화면.열기(링크);
      const 안내보임 = await 화면.문구('당신을 초대한 사람:').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 안내 = await verify('"당신을 초대한 사람:" 문구가 노출된다', 안내보임, true);
      const 카드 = await verify('초대한 사람 카드가 노출된다', await 화면.초대한사람.isVisible(), true);
      await verify('"당신을 초대한 사람:" 문구와 초대한 사람 카드가 노출된다', 안내 && 카드, true);
    });
  } finally {
    if (창) {
      if (링크) {
        const 초대 = new 초대화면(창);
        await 초대.열기();
        await 초대.초대비활성화(링크);
      }
      await 창.context().close();
    }
  }
});
