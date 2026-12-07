import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 정보화면 } from './pages/about.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ABOUT-001',
  name: '[제한된 서버들] 펼침 선택 시 사유가 없는 서버 줄에 "사유를 밝히지 않음"이 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 정보화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('제한된 서버 목록 응답 모킹 후 [정보] 화면 진입', async () => {
      await 한국어화면(page);
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/instance/domain_blocks', {
        json: [{ domain: 'blocked.example', digest: '0f1e2d3c4b5a69788796a5b4c3d2e1f00f1e2d3c4b5a69788796a5b4c3d2e1f0', severity: 'suspend', comment: null }],
      });
      await 화면.열기();
      await verify('[정보] 화면 관리자 줄이 노출된다', await 화면.관리자줄.isVisible(), true, { blocker: true });
    });

    await test.step('[제한된 서버들] 펼침 선택', async () => {
      await 화면.제한된서버펼치기();
      const 떴다 = await 화면.사유없음.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('사유가 없는 서버 줄에 "사유를 밝히지 않음"이 노출된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
