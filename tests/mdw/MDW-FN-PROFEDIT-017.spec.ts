import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-017',
  name: '필드 창에서 라벨과 내용을 입력하고 저장하지 않고 닫기 시 "저장되지 않은 변경사항이 있습니다. 정말로 폐기하시겠습니까?" 확인 창이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('신규 가입 계정 로그인 후 [프로필 편집] 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 편집.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 편집.제목.isVisible(), true, { blocker: true });
  });

  await test.step('필드 창에서 라벨과 내용을 입력하고 저장하지 않고 닫기', async () => {
    await 편집.필드창열기();
    await 편집.칸채우기(편집.라벨칸, '바꾼 라벨');
    await 편집.칸채우기(편집.내용칸, '바꾼 내용');
    await 편집.창닫기();
    const 창글 = (await 나타났나(편집.확인창)) ? ((await 편집.확인창.textContent()) ?? '') : '';
    await verify('"저장되지 않은 변경사항이 있습니다. 정말로 폐기하시겠습니까?" 확인 창이 노출된다', 창글, '저장되지 않은 변경사항이 있습니다. 정말로 폐기하시겠습니까?');
  });
});
