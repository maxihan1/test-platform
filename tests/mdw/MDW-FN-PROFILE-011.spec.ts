import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 내사용자명, 개인메모쓰기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-011',
  name: 'hana_photo 에 개인 메모 저장 후 프로필 진입 시 "개인 메모 (나에게만 보입니다)" 제목이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
  });

  await test.step('신규 가입 계정 로그인 확인', async () => {
    await verify('신규 가입 계정의 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('hana_photo 에 개인 메모 저장 후 프로필 진입', async () => {
    await 개인메모쓰기(page, 'hana_photo', '개인 메모 1건');
    await 화면.관계까지열기('hana_photo');
    await verify('"개인 메모 (나에게만 보입니다)" 제목이 노출된다', await 나타났나(화면.메모제목), true);
  });
});
