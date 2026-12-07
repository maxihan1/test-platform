import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-019',
  name: '"API에 발견 된 서버들의 목록 발행 추천함" 체크박스가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 발견하기 탭'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정발견하기화면(page);

  await test.step('서버 설정 발견하기 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    await verify('"API에 발견 된 서버들의 목록 발행 추천함" 체크박스가 노출된다', await 화면.서버목록발행체크.isVisible(), true);
  });
});
