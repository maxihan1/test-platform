import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기, 글지우기, 내글지우기, type 올린글 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-DETAIL-001',
  name: '단추 이름이 [모두 접기]로 변경된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-UI-DETAIL-001 경고 글';
  let 글: 올린글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 내 글 게시', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      글 = await 글올리기(page, 머리, { 내용경고: 'MDW-UI-DETAIL-001 경고' });
      await 화면.열기(글.url);
      await verify('내 글 상세 화면이 노출된다', await 화면.중심글.isVisible(), true, { blocker: true });
    });

    await test.step('내용 경고 글 상세 머리말 [모두 펼치기] 선택', async () => {
      await 화면.모두펼치기누르기();
      const 바뀜 = await 화면.모두접기.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('단추 이름이 [모두 접기]로 변경된다', 바뀜, true);
    });

  } finally {
    if (글) await 글지우기(page, 글.id);
  }
});
