import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-001',
  name: '"/admin/roles" 주소 진입 시 [역할] 화면과 "사용자 역할을 통해, 사용자들이 마스토돈의 어떤 기능과 영역에 접근할 수 있을지 설정할 수 있습니다." 설명이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    제목: z.string().describe('역할 화면 제목').default('역할'),
    설명: z.string().describe('역할 화면 설명').default('사용자 역할을 통해, 사용자들이 마스토돈의 어떤 기능과 영역에 접근할 수 있을지 설정할 수 있습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할목록화면(page);

  await test.step('"/admin/roles" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    const 제목 = await verify('[역할] 화면이 노출된다', (await 화면.틀.제목.innerText()).trim(), expected.제목);
    const 설명 = await verify('"사용자 역할을 통해, 사용자들이 마스토돈의 어떤 기능과 영역에 접근할 수 있을지 설정할 수 있습니다." 설명이 노출된다', await 화면.설명글(), expected.설명);
    await verify('[역할] 화면과 "사용자 역할을 통해, 사용자들이 마스토돈의 어떤 기능과 영역에 접근할 수 있을지 설정할 수 있습니다." 설명이 노출된다', 제목 && 설명, true);
  });
});
