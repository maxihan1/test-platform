import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-016',
  name: '필드 내용에 "example.com" 입력 후 저장 시 [내용] 칸 아래 "링크를 추가하려면 https://을 앞에 추가하세요." 경고가 노출되고 저장 뒤 프로필 필드에 "example.com"이 링크 없이 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 로그인 후 [프로필 편집] 화면 진입', async () => {
    사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    await 편집.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 편집.제목.isVisible(), true, { blocker: true });
  });

  await test.step('필드 내용에 "example.com" 입력 후 저장', async () => {
    await 편집.필드창열기();
    await 편집.칸채우기(편집.라벨칸, '웹사이트');
    await 편집.칸채우기(편집.내용칸, 'example.com');
    await 편집.라벨칸.click();
    const 경고 = await 나타났나(편집.창문구('링크를 추가하려면 https://을 앞에 추가하세요.'));
    await 편집.창저장();
    await 화면.내프로필열기(사용자명);
    const 링크없이표시 = (await 화면.필드링크주소()) === null && (await 나타났나(화면.배지('example.com')));
    await verify('[내용] 칸 아래 "링크를 추가하려면 https://을 앞에 추가하세요." 경고가 노출되고 저장 뒤 프로필 필드에 "example.com"이 링크 없이 표시된다', 경고 && 링크없이표시, true);
  });
});
