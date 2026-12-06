import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새유저네임규칙화면 } from './pages/username-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-037',
  name: '"일치할 단어"에 31자 입력 시 입력칸에 30자까지만 들어간다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['Owner 계정 로그인 상태 · 새 유저네임 규칙 만들기 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('일치할 단어 글자 수 — 31자 이상').default(31),
  }),
  expected: z.object({
    한도: z.number().describe('일치할 단어 입력칸 최대 글자 수').default(30),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 새유저네임규칙화면(page);

  await test.step('새 유저네임 규칙 만들기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새 유저네임 규칙 만들기] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새 유저네임 규칙 만들기', { blocker: true });
  });

  await test.step('"일치할 단어"에 31자 입력', async () => {
    await 화면.채우기('a'.repeat(params.글자수));
    await verify('입력칸에 30자까지만 들어간다', (await 화면.단어칸.inputValue()).length, expected.한도);
  });
});
