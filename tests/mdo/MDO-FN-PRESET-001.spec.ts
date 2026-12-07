import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 경고프리셋화면 } from './pages/warning-presets.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PRESET-001',
  name: '"/admin/warning_presets" 주소 진입 시 [경고 프리셋] 화면에 [제목] · [프리셋 텍스트] 입력칸 · [새로 추가] 버튼과 목록이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 경고프리셋화면(page);

  await test.step('"/admin/warning_presets" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[경고 프리셋] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '경고 프리셋', { blocker: true });
    const 확인1 = await verify('[제목] 입력칸이 노출된다', await 화면.제목칸.isVisible(), true);
    const 확인2 = await verify('[프리셋 텍스트] 입력칸이 노출된다', await 화면.텍스트칸.isVisible(), true);
    const 확인3 = await verify('[새로 추가] 버튼이 노출된다', await 화면.새로추가버튼.isVisible(), true);
    const 확인4 = await verify('경고 프리셋 목록이 노출된다', (await 화면.삭제들.count()) > 0, true);
    await verify('[경고 프리셋] 화면에 [제목] · [프리셋 텍스트] 입력칸 · [새로 추가] 버튼과 목록이 노출된다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
