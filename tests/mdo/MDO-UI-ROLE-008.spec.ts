import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ROLE-008',
  name: '역할 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 역할 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    역할추가제목: z.string().describe('[역할 추가] 화면 제목').default('역할 추가'),
    기본권한수정주소: z.string().describe('[기본 권한] 카드 [수정]이 여는 주소').default('/admin/roles/-99/edit'),
    수정화면제목: z.string().describe('Admin 역할 수정 화면 제목').default('Admin 역할 수정'),
    계정목록주소: z.string().describe('역할별 계정 목록 주소 앞부분').default('/admin/accounts?role_ids='),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할목록화면(page);

  await test.step('역할 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할', { blocker: true });
  });

  await test.step('[역할 추가] 선택', async () => {
    await 화면.링크로이동(화면.역할추가);
    await verify('[역할 추가] 화면으로 이동한다', (await 화면.틀.제목.innerText()).trim(), expected.역할추가제목);
  });

  await test.step('[기본 권한] 카드 [수정] 선택', async () => {
    await 화면.열기();
    await 화면.링크로이동(await 화면.카드수정링크('기본 권한'));
    await verify('"/admin/roles/-99/edit" 기본 권한 수정 화면으로 이동한다', 화면.현재주소(), expected.기본권한수정주소);
  });

  await test.step('Admin 역할 카드 [수정] 선택', async () => {
    await 화면.열기();
    await 화면.링크로이동(await 화면.카드수정링크('Admin'));
    await verify('Admin 역할 수정 화면으로 이동한다', (await 화면.틀.제목.innerText()).trim(), expected.수정화면제목);
  });

  await test.step('Admin 역할 카드 [N명의 사용자] 선택', async () => {
    await 화면.열기();
    const 역할번호 = await 화면.역할번호('Admin');
    await 화면.링크로이동(await 화면.카드사용자링크('Admin'));
    await verify('그 역할의 [계정] 목록 화면으로 이동한다', 화면.현재주소(), `${expected.계정목록주소}${역할번호}`);
  });
});
