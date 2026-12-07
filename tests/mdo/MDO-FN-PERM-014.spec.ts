import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';
import { 서버설정화면 } from './pages/settings-nav-perm.page.js';
import { 웹훅화면 } from './pages/webhooks-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-014',
  name: '"/admin/roles" · "/admin/settings/branding" · "/admin/webhooks" 주소 차례로 진입 시 세 화면이 모두 403 없이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
    역할제목: z.string().describe('"/admin/roles" 화면 제목').default('역할'),
    설정제목: z.string().describe('"/admin/settings/branding" 화면 제목').default('서버 설정'),
    웹훅제목: z.string().describe('"/admin/webhooks" 화면 제목').default('웹훅'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  await test.step('"/admin/roles" · "/admin/settings/branding" · "/admin/webhooks" 주소 차례로 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    const 화면1 = new 역할목록화면(page);
    await 화면1.열기();
    await verify('"/admin/roles" 화면 제목이 노출된다', await 화면1.틀.제목.isVisible(), true, { blocker: true });
    const 제목1 = await verify('"/admin/roles" 화면 제목이 기대한 화면 이름과 일치한다', (await 화면1.틀.제목.innerText()).trim(), expected.역할제목);
    const 문구1 = await verify('"/admin/roles" 화면에 403 문구가 노출되지 않는다', await 화면1.오류.문구(expected.권한없음문구).isVisible(), false);
    const 결과1 = await verify('"/admin/roles" 화면이 403 없이 노출된다', 제목1 && 문구1, true);
    const 화면2 = new 서버설정화면(page);
    await 화면2.열기('branding');
    const 제목2 = await verify('"/admin/settings/branding" 화면 제목이 기대한 화면 이름과 일치한다', (await 화면2.틀.제목.innerText()).trim(), expected.설정제목);
    const 문구2 = await verify('"/admin/settings/branding" 화면에 403 문구가 노출되지 않는다', await 화면2.오류.문구(expected.권한없음문구).isVisible(), false);
    const 결과2 = await verify('"/admin/settings/branding" 화면이 403 없이 노출된다', 제목2 && 문구2, true);
    const 화면3 = new 웹훅화면(page);
    await 화면3.열기();
    const 제목3 = await verify('"/admin/webhooks" 화면 제목이 기대한 화면 이름과 일치한다', (await 화면3.틀.제목.innerText()).trim(), expected.웹훅제목);
    const 문구3 = await verify('"/admin/webhooks" 화면에 403 문구가 노출되지 않는다', await 화면3.오류.문구(expected.권한없음문구).isVisible(), false);
    const 결과3 = await verify('"/admin/webhooks" 화면이 403 없이 노출된다', 제목3 && 문구3, true);
    await verify('세 화면이 모두 403 없이 노출된다', 결과1 && 결과2 && 결과3, true);
  });
});
