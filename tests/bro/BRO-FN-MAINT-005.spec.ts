import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-MAINT-005',
  name: '점검 화면 안내 문구 변경 후 저장 시 현재 상태 줄에 "마지막 변경 <일시> · <운영자 아이디>"가 표시된다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 점검화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('점검 화면 진입', async () => {
    await 화면.열기();
    await verify('저장 전 현재 상태 칩이 "운영 중"으로 표시된다', await 화면.상태칩글(), '운영 중', { blocker: true });
  });
  await test.step('안내 문구 변경 후 저장', async () => {
    await 화면.안내입력(`[QA] BRO-FN-MAINT-005 ${고유표시()}`);
    await 화면.저장누르기();
    await 화면.저장될때까지();
    const 줄 = await 화면.상태줄글();
    const 일시 = await verify('마지막 변경 일시가 "YYYY-MM-DD HH:mm" 형태로 표시된다', /^마지막 변경 \d{4}-\d{2}-\d{2} \d{2}:\d{2} · /.test(줄), true);
    const 운영자 = await verify('마지막 변경 운영자가 운영자 아이디로 표시된다', 줄.split(' · ').pop() ?? '', params.loginId ?? '');
    await verify('현재 상태 줄에 "마지막 변경 <일시> · <운영자 아이디>"가 표시된다', 일시 && 운영자, true);
  });
});
