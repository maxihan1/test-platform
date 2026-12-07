import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정화면 } from './pages/settings-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-034',
  name: '서버 설정 6개 탭 주소 차례로 진입 시 여섯 화면이 모두 403 으로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  await test.step('서버 설정 6개 탭 주소 차례로 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    const 화면1 = new 서버설정화면(page);
    await 화면1.열기('branding');
    await verify('"/admin/settings/branding" 화면 제목이 노출된다', await 화면1.틀.제목.isVisible(), true, { blocker: true });
    const 결과1 = await verify('"/admin/settings/branding" 화면이 403 으로 노출된다', await 화면1.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면2 = new 서버설정화면(page);
    await 화면2.열기('about');
    const 결과2 = await verify('"/admin/settings/about" 화면이 403 으로 노출된다', await 화면2.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면3 = new 서버설정화면(page);
    await 화면3.열기('registrations');
    const 결과3 = await verify('"/admin/settings/registrations" 화면이 403 으로 노출된다', await 화면3.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면4 = new 서버설정화면(page);
    await 화면4.열기('discovery');
    const 결과4 = await verify('"/admin/settings/discovery" 화면이 403 으로 노출된다', await 화면4.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면5 = new 서버설정화면(page);
    await 화면5.열기('content_retention');
    const 결과5 = await verify('"/admin/settings/content_retention" 화면이 403 으로 노출된다', await 화면5.오류.문구(expected.권한없음문구).isVisible(), true);
    const 화면6 = new 서버설정화면(page);
    await 화면6.열기('appearance');
    const 결과6 = await verify('"/admin/settings/appearance" 화면이 403 으로 노출된다', await 화면6.오류.문구(expected.권한없음문구).isVisible(), true);
    await verify('여섯 화면이 모두 403 으로 노출된다', 결과1 && 결과2 && 결과3 && 결과4 && 결과5 && 결과6, true);
  });
});
