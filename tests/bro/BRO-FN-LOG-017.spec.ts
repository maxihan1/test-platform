import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기, 점검설정 } from './helpers/ops-api.helper.js';
import { 기록화면 } from './pages/logs.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOG-017',
  name: '기록 화면 점검 안내 "QA 점검 기록" · 허용 계정 비움으로 꺼진 채 저장 후 진입 시 맨 위 점검 줄이 작업 "OFF" · 대상 "점검" · 내용 "QA 점검 기록 · 허용 계정 없음"으로 표시된다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 기록화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 안내 = `QA 점검 기록 BRO-FN-LOG-017 ${await 기기표시(page)}`;
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('기록 화면 진입', async () => {
    await 화면.열기();
    await verify('머리줄에 점검 배지가 노출되지 않는다', await 화면.머리.점검배지.isVisible(), false, { blocker: true });
  });
  await test.step('안내 "QA 점검 기록" · 허용 계정 비움으로 꺼진 채 저장 후 기록 화면 진입', async () => {
    await 점검설정(page, { enabled: false, message: 안내, allowedAccountIds: [] });
    await 화면.조건열기({ q: 안내 });
    const 맨위 = await 화면.맨위줄();
    const 메뉴 = await verify('맨 위 점검 줄 메뉴가 "점검"로 표시된다', 맨위['메뉴'] ?? '', '점검');
    const 작업 = await verify('맨 위 점검 줄 작업이 "OFF"로 표시된다', 맨위['작업'] ?? '', 'OFF');
    const 대상 = await verify('맨 위 점검 줄 대상이 "점검"로 표시된다', 맨위['대상'] ?? '', '점검');
    const 내용 = await verify('맨 위 점검 줄 내용이 "QA 점검 기록 · 허용 계정 없음"로 표시된다', 맨위['내용'] ?? '', `${안내} · 허용 계정 없음`);
    await verify('맨 위 점검 줄이 작업 "OFF" · 대상 "점검" · 내용 "QA 점검 기록 · 허용 계정 없음"으로 표시된다', 메뉴 && 작업 && 대상 && 내용, true);
  });
});
