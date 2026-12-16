import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-USER-001',
  name: '[검색] 칸(안내 글 "아이디 · 이메일 · 계정 번호 · 캐릭터 이름") · 표 열 [번호] · [아이디] · [이메일] · [캐릭터] · [상태] · 행 버튼 [정지] · [채팅 금지] · [상세]가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('유저 · 제재 화면 진입', async () => {
    await 화면.열기();
    await verify('[유저 · 제재] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 칸 = await verify('[검색] 칸이 노출된다', await 화면.검색칸.isVisible(), true);
    const 안내 = await verify('[검색] 칸 안내 글 "아이디 · 이메일 · 계정 번호 · 캐릭터 이름"이 표시된다', await 화면.검색칸.getAttribute('placeholder'), '아이디 · 이메일 · 계정 번호 · 캐릭터 이름');
    const 열 = await verify('표 열 [번호] · [아이디] · [이메일] · [캐릭터] · [상태]가 노출된다', await 화면.열이름글(화면.유저열이름들), '번호, 아이디, 이메일, 캐릭터, 상태');
    const 정지 = await verify('행 버튼 [정지]가 노출된다', await 화면.첫줄버튼('정지').isVisible(), true);
    const 채팅 = await verify('행 버튼 [채팅 금지]가 노출된다', await 화면.첫줄버튼('채팅 금지').isVisible(), true);
    const 상세 = await verify('행 버튼 [상세]가 노출된다', await 화면.첫줄버튼('상세').isVisible(), true);
    await verify('[검색] 칸(안내 글 "아이디 · 이메일 · 계정 번호 · 캐릭터 이름") · 표 열 [번호] · [아이디] · [이메일] · [캐릭터] · [상태] · 행 버튼 [정지] · [채팅 금지] · [상세]가 노출된다', 칸 && 안내 && 열 && 정지 && 채팅 && 상세, true);
  });
});
