import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기, 점검설정 } from './helpers/ops-api.helper.js';
import { 점검화면 } from './pages/maintenance.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-MAINT-002',
  name: '점검 버튼 반응',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태', '점검 켜짐 상태'],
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
  await test.step('[점검 켜기] 체크 후 [저장] 버튼 선택', async () => {
    await 화면.켜기체크후저장();
    const 문구 = await verify('확인 창에 "점검을 켜면 허용 계정 말고는 게임에 로그인할 수 없습니다. 켤까요?" 문구가 노출된다', await 화면.창본문글(), '점검을 켜면 허용 계정 말고는 게임에 로그인할 수 없습니다. 켤까요?');
    const 켜기 = await verify('확인 창에 [점검 켜기] 버튼이 노출된다', await 화면.창.버튼('점검 켜기').isVisible(), true);
    const 닫기 = await verify('확인 창에 [닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    await verify('"점검을 켜면 허용 계정 말고는 게임에 로그인할 수 없습니다. 켤까요?" 확인 창이 [점검 켜기] · [닫기] 버튼과 함께 노출된다', 문구 && 켜기 && 닫기, true);
    await 화면.창닫기();
  });
  await test.step('점검 켜짐 상태로 점검 화면 진입', async () => {
    await 점검설정(page, { enabled: true, message: '[QA] BRO-UI-MAINT-002 끄기 확인 창' });
    await 화면.열기();
    await verify('저장 전 현재 상태 칩이 "점검 중"으로 표시된다', await 화면.상태칩글(), '점검 중', { blocker: true });
  });
  await test.step('[점검 켜기] 체크 해제 후 [저장] 버튼 선택', async () => {
    await 화면.켜기해제후저장();
    const 문구 = await verify('확인 창에 "점검을 끄고 로그인을 다시 열까요?" 문구가 노출된다', await 화면.창본문글(), '점검을 끄고 로그인을 다시 열까요?');
    const 끄기 = await verify('확인 창에 [점검 끄기] 버튼이 노출된다', await 화면.창.버튼('점검 끄기').isVisible(), true);
    const 닫기 = await verify('확인 창에 [닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    await verify('"점검을 끄고 로그인을 다시 열까요?" 확인 창이 [점검 끄기] · [닫기] 버튼과 함께 노출된다', 문구 && 끄기 && 닫기, true);
    await 화면.창닫기();
  });
});
