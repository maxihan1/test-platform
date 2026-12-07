import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 캐릭터계정번호 } from './helpers/ops-query.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-030',
  name: '유저 · 제재 화면 소지 아이템 5종 캐릭터 계정 상세 패널 진입 시 [소지 아이템]에 앞 4종과 "외 1종"이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['소지 아이템 5종 캐릭터'],
  held: '보류 — 소지 아이템 4종 · 5종인 캐릭터를 만들 길이 없다',
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
    캐릭터이름: z.string().describe('소지 아이템 5종 캐릭터 이름'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('상세 패널 진입', async () => {
    await 화면.열기({ id: await 캐릭터계정번호(page, params.캐릭터이름) });
    await verify('캐릭터 줄이 노출된다', await 화면.캐릭터줄들.first().isVisible(), true, { blocker: true });

    const 글 = await 화면.캐릭터칸글(params.캐릭터이름, '소지 아이템');
    const 앞 = await verify('[소지 아이템]에 앞 4종이 표시된다', (글.split(' 외 ')[0] ?? '').split(', ').length, 4);
    const 외 = await verify('[소지 아이템]에 "외 1종"이 표시된다', 글.endsWith(' 외 1종'), true);
    await verify('[소지 아이템]에 앞 4종과 "외 1종"이 표시된다', 앞 && 외, true);
  });
});
