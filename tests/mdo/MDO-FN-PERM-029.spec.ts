import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 팔로우추천화면 } from './pages/follow-recommendations-nav-perm.page.js';
import { 해시태그화면 } from './pages/tags-nav-perm.page.js';
import { 유행해시태그화면 } from './pages/trends-tags-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-029',
  name: '"/admin/tags" · "/admin/trends/tags" · "/admin/follow_recommendations" 주소 차례로 진입 시 세 화면이 모두 403 없이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
    해시태그제목: z.string().describe('"/admin/tags" 화면 제목').default('해시태그'),
    유행제목: z.string().describe('"/admin/trends/tags" 화면 제목').default('유행하는 해시태그'),
    추천제목: z.string().describe('"/admin/follow_recommendations" 화면 제목').default('팔로우 추천'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  await test.step('"/admin/tags" · "/admin/trends/tags" · "/admin/follow_recommendations" 주소 차례로 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    const 화면1 = new 해시태그화면(page);
    await 화면1.열기();
    await verify('"/admin/tags" 화면 제목이 노출된다', await 화면1.틀.제목.isVisible(), true, { blocker: true });
    const 제목1 = await verify('"/admin/tags" 화면 제목이 기대한 화면 이름과 일치한다', (await 화면1.틀.제목.innerText()).trim(), expected.해시태그제목);
    const 문구1 = await verify('"/admin/tags" 화면에 403 문구가 노출되지 않는다', await 화면1.오류.문구(expected.권한없음문구).isVisible(), false);
    const 결과1 = await verify('"/admin/tags" 화면이 403 없이 노출된다', 제목1 && 문구1, true);
    const 화면2 = new 유행해시태그화면(page);
    await 화면2.열기();
    const 제목2 = await verify('"/admin/trends/tags" 화면 제목이 기대한 화면 이름과 일치한다', (await 화면2.틀.제목.innerText()).trim(), expected.유행제목);
    const 문구2 = await verify('"/admin/trends/tags" 화면에 403 문구가 노출되지 않는다', await 화면2.오류.문구(expected.권한없음문구).isVisible(), false);
    const 결과2 = await verify('"/admin/trends/tags" 화면이 403 없이 노출된다', 제목2 && 문구2, true);
    const 화면3 = new 팔로우추천화면(page);
    await 화면3.열기();
    const 제목3 = await verify('"/admin/follow_recommendations" 화면 제목이 기대한 화면 이름과 일치한다', (await 화면3.틀.제목.innerText()).trim(), expected.추천제목);
    const 문구3 = await verify('"/admin/follow_recommendations" 화면에 403 문구가 노출되지 않는다', await 화면3.오류.문구(expected.권한없음문구).isVisible(), false);
    const 결과3 = await verify('"/admin/follow_recommendations" 화면이 403 없이 노출된다', 제목3 && 문구3, true);
    await verify('세 화면이 모두 403 없이 노출된다', 결과1 && 결과2 && 결과3, true);
  });
});
