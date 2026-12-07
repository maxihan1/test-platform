import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정정보화면 } from './pages/settings-about.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-005',
  name: '[확장된 설명] 칸 아래 [서버 규칙 관리] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정정보화면(page);

  await test.step('서버 설정 정보 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 설명 = await verify('[확장된 설명] 칸이 노출된다', await 화면.확장된설명칸.isVisible(), true);
    const 링크 = await verify('[서버 규칙 관리] 링크가 노출된다', await 화면.서버규칙관리.isVisible(), true);
    await verify('[확장된 설명] 칸 아래 [서버 규칙 관리] 링크가 노출된다', 설명 && 링크 && (await 화면.아래에있나(화면.확장된설명칸, 화면.서버규칙관리)), true);
  });
});
