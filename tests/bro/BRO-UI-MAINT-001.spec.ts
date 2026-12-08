import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-MAINT-001',
  name: '[점검 켜기] 스위치 · 안내 칸 · 시작 · 끝 칸 · 허용 계정 칸(안내 글 "예 1, 2") · 안내 "점검 중에는 비밀번호가 맞아도 로그인 응답이 503(MAINTENANCE)입니다. 이미 접속한 유저는 게임 서버가 처리합니다." · [저장] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('점검 화면 진입', async () => {
    await 화면.열기();
    await verify('[점검] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 스위치 = await verify('[점검 켜기] 스위치가 노출된다', await 화면.켜기스위치.isVisible(), true);
    const 안내칸 = await verify('안내 칸이 노출된다', await 화면.안내칸.isVisible(), true);
    const 시작 = await verify('시작 칸이 노출된다', await 화면.시작칸.isVisible(), true);
    const 끝 = await verify('끝 칸이 노출된다', await 화면.끝칸.isVisible(), true);
    const 허용 = await verify('허용 계정 칸이 노출된다', await 화면.허용계정칸.isVisible(), true);
    const 허용안내 = await verify('허용 계정 칸 안내 글이 "예 1, 2"로 표시된다', await 화면.허용계정안내글(), '예 1, 2');
    const 안내 = await verify('안내 "점검 중에는 비밀번호가 맞아도 로그인 응답이 503(MAINTENANCE)입니다. 이미 접속한 유저는 게임 서버가 처리합니다."가 노출된다', await 화면.안내글.isVisible(), true);
    const 저장 = await verify('[저장] 버튼이 노출된다', await 화면.저장버튼.isVisible(), true);
    await verify('[점검 켜기] 스위치 · 안내 칸 · 시작 · 끝 칸 · 허용 계정 칸(안내 글 "예 1, 2") · 안내 "점검 중에는 비밀번호가 맞아도 로그인 응답이 503(MAINTENANCE)입니다. 이미 접속한 유저는 게임 서버가 처리합니다." · [저장] 버튼이 노출된다', 스위치 && 안내칸 && 시작 && 끝 && 허용 && 허용안내 && 안내 && 저장, true);
  });
});
