import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정보존기한화면 } from './pages/settings-content-retention.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-019',
  name: '서버 설정 콘텐츠 보존기한 탭 진입 시 [미디어 캐시 유지 기한] 일 수 입력칸과 최소 14일 권장 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정보존기한화면(page);

  await test.step('서버 설정 콘텐츠 보존기한 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 확인1 = await verify('[미디어 캐시 유지 기한] 일 수 입력칸이 노출된다', await 화면.미디어캐시칸.isVisible(), true);
    const 확인2 = await verify('최소 14일 권장 안내가 노출된다', await 화면.최소14일안내.isVisible(), true);
    await verify('[미디어 캐시 유지 기한] 일 수 입력칸과 최소 14일 권장 안내가 노출된다', 확인1 && 확인2, true);
  });
});
