import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 기기표시 } from './helpers/data.helper.js';
import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지만들기, 제목으로공지정리 } from './helpers/ops-api.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-019',
  name: '공지 표 [QA] 공지 [켜기] 스위치 끄기 시 토스트가 노출되고 3초 뒤 닫힌다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = `[QA] BRO-FN-COMMON-019 토스트 ${await 기기표시(page)}`;
  await test.cleanup('[QA] 공지 지우기', async () => {
    await 제목으로공지정리(page, 제목);
  });
  await test.step('켜진 [QA] 공지 1건 등록', async () => {
    await 공지만들기(page, { title: 제목, body: '토스트 시간 확인용', enabled: true });
  });
  await test.step('공지 화면 진입', async () => {
    await page.clock.install();
    await 화면.열기();
    await verify('[QA] 공지 [켜기] 스위치가 켜진 상태로 표시된다', await 화면.켜기스위치(제목).isChecked(), true, { blocker: true });
  });
  await test.step('공지 표에서 [QA] 공지 [켜기] 스위치 끄기', async () => {
    await page.clock.pauseAt(Date.now() + 1_000);
    await 화면.켜기스위치(제목).click();
    const 떴다 = await verify('토스트가 노출된다', await 화면.알림.글('공지를 껐습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
    await page.clock.runFor(2_900);
    const 남음 = await verify('토스트가 2.9초 동안 노출된다', (await 화면.알림.모두.allInnerTexts()).join(', '), '공지를 껐습니다');
    await page.clock.runFor(100);
    const 닫힘 = await verify('토스트가 3초 뒤 닫힌다', await 화면.알림.모두.count(), 0);
    await verify('토스트가 노출되고 3초 뒤 닫힌다', 떴다 && 남음 && 닫힘, true);
  });
});
