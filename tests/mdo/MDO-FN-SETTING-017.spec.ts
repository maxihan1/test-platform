import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-017',
  name: '[새로운 사용자들에게 추천할 계정들]에 없는 사용자명 입력 후 저장 시 저장되지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 발견하기 탭'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는사용자명: z.string().min(1).describe('추천할 계정 — 서버에 없는 사용자명').default('tc_nouser_zz'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정발견하기화면(page);
  let 원래: string | undefined;

  try {
    await test.step('서버 설정 발견하기 탭 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      원래 = await 화면.추천계정칸.inputValue();
      await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    });

    await test.step('[새로운 사용자들에게 추천할 계정들]에 없는 사용자명 입력 후 저장', async () => {
      await 화면.넣기(화면.추천계정칸, params.없는사용자명);
      await 화면.저장();
      const 오류 = await verify('[새로운 사용자들에게 추천할 계정들] 오류가 노출된다', await 화면.오류칸인가(화면.추천계정칸), true);
      await 화면.열기();
      const 그대로 = await verify('[새로운 사용자들에게 추천할 계정들] 이 저장되지 않는다', await 화면.추천계정칸.inputValue(), 원래 ?? '');
      await verify('저장되지 않고 오류가 노출된다', 오류 && 그대로, true);
    });
  } finally {
    if (원래 !== undefined) {
      await 화면.열기();
      if ((await 화면.추천계정칸.inputValue()) !== 원래) {
        await 화면.넣기(화면.추천계정칸, 원래);
        await 화면.저장();
      }
    }
  }
});
