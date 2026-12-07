import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-009',
  name: '없는 글 번호 주소 진입 시 404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 글상세화면(page);

  await test.step('없는 글 번호 주소 진입', async () => {
    await 한국어화면(page);
    await 화면.열어보기('/@qa_user1/1');
    await verify('404 화면 "찾으려는 페이지가 존재하지 않습니다."가 노출된다', await 화면.문구('찾으려는 페이지가 존재하지 않습니다.').isVisible(), true);
  });
});
