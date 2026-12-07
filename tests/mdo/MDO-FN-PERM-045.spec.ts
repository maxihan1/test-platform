import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버규칙화면 } from './pages/rules-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-045',
  name: '사이드바 [이용 약관] 메뉴 선택 시 사이드바에 [이용 약관] 메뉴가 노출되고 선택 뒤 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['규칙 관리만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    rulesOnlyId: z.string().describe('규칙 관리 역할 아이디').optional().meta({ secret: true, account: '규칙 관리만 가진 역할' }),
    rulesOnlyPassword: z.string().describe('규칙 관리 역할 비밀번호').optional().meta({ secret: true, account: '규칙 관리만 가진 역할' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버규칙화면(page);

  await test.step('서버 규칙 화면 진입', async () => {
    await 로그인하기(page, params.rulesOnlyId, params.rulesOnlyPassword);
    await 화면.열기();
    await verify('서버 규칙 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '서버 규칙', { blocker: true });
  });

  await test.step('사이드바 [이용 약관] 메뉴 선택', async () => {
    const 메뉴 = await verify('사이드바에 [이용 약관] 메뉴가 노출된다', await 화면.사이드바메뉴보임('관리', '이용 약관'), true);
    await 화면.틀.사이드바.묶음메뉴선택('관리', '이용 약관');
    await 화면.틀.제목.waitFor();
    const 금지 = await verify('선택 뒤 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
    await verify('사이드바에 [이용 약관] 메뉴가 노출되고 선택 뒤 403 화면이 노출된다', 메뉴 && 금지, true);
  });
});
