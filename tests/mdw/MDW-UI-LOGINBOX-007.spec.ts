import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공개글주소 } from './helpers/post-find.helper.js';
import { 다른서버흉내 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인안내창 } from './pages/login-box.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGINBOX-007',
  name: '적은 서버의 상호작용 화면으로 이동한다',
  precondition: ['비로그인 상태', '다른 마스토돈 서버 응답 모킹'],
  params: z.object({
    서버주소: z.string().min(3).describe('로그인 안내 창에 적을 서버 주소 — 실제로 없는 도메인').default('mdw-other.example'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 글보기화면(page);
  const 안내창 = new 로그인안내창(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('글 답장 버튼으로 로그인 안내 창 진입', async () => {
      await 한국어화면(page);
      풀기 = await 다른서버흉내(page, params.서버주소);
      await 상세.열기(await 공개글주소(page, 'hana_photo', '남산 야경'));
      await 상세.답장.click();
      await 안내창.제목.waitFor();
      await verify('서버 주소 칸이 노출된다', await 안내창.서버주소칸.isVisible(), true, { blocker: true });
    });

    await test.step('서버 주소 입력 후 [이동] 선택', async () => {
      await 안내창.서버로이동(params.서버주소);
      await verify('적은 서버의 상호작용 화면으로 이동한다', 안내창.지금주소(), `https://${params.서버주소}/authorize_interaction`);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
