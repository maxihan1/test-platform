import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-005',
  name: '대시보드 화면 진입 시 [소프트웨어] 표에 Mastodon · Ruby · PostgreSQL · Redis · libvips 항목이 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    항목들: z.array(z.string()).describe('[소프트웨어] 표에 항상 노출되는 항목').default(['Mastodon', 'Ruby', 'PostgreSQL', 'Redis', 'libvips']),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
    const 이름들 = await 화면.표항목이름들('소프트웨어', 'Mastodon');
    await verify('[소프트웨어] 표에 Mastodon · Ruby · PostgreSQL · Redis · libvips 항목이 노출된다', 이름들.filter((이름) => expected.항목들.includes(이름)).sort(), [...expected.항목들].sort());
  });
});
