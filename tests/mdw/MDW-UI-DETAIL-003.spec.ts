import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글타래가운데글 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-DETAIL-003',
  name: '위에 상위 글, 아래에 답글이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  let 글들: { 가운데: string; 위: string; 아래: string } | null = null;

  await test.step('일반 회원 로그인 후 글타래 찾기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    글들 = await 글타래가운데글(page, 'seoyeon_books');
    await verify('seoyeon_books 글타래 가운데 글이 조회된다', 글들 !== null, true, { blocker: true });
  });

  await test.step('seoyeon_books 글타래 가운데 글 상세 진입', async () => {
    if (!글들) throw new Error('글타래가 없다');
    const { 가운데, 위, 아래 } = 글들;
    await 화면.열기(가운데);
    await 화면.문구(아래).waitFor();
    const 중심 = await 화면.위치(화면.게시일시);
    const 상위 = await verify('위에 상위 글이 노출된다', (await 화면.위치(화면.문구(위))) < 중심, true);
    const 답글 = await verify('아래에 답글이 노출된다', (await 화면.위치(화면.문구(아래))) > 중심, true);
    await verify('위에 상위 글, 아래에 답글이 노출된다', 상위 && 답글, true);
  });
});
