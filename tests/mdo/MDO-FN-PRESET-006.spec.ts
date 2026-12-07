import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 경고프리셋화면 } from './pages/warning-presets.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PRESET-006',
  name: '"프리셋 텍스트"에 공백만 입력 후 [새로 추가] 선택 시 입력한 경고 프리셋이 만들어지지 않고 비웠을 때처럼 막힌다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 경고 프리셋 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 경고프리셋화면(page);
  const 제목 = `자동 테스트 프리셋 ${고유이름('p')}`;

  try {
    await test.step('경고 프리셋 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      await verify('[경고 프리셋] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '경고 프리셋', { blocker: true });
    });

    await test.step('"프리셋 텍스트"에 공백만 입력 후 [새로 추가] 선택', async () => {
      await 화면.입력(제목, '   ');
      await 화면.제출();
      const 오류 = await verify('비웠을 때처럼 [프리셋 텍스트] 오류가 노출된다', await 화면.오류칸인가(화면.텍스트칸), true);
      await 화면.열기();
      const 없음 = await verify('입력한 경고 프리셋이 만들어지지 않는다', await 화면.프리셋링크(제목).count(), 0);
      await verify('입력한 경고 프리셋이 만들어지지 않고 비웠을 때처럼 막힌다', 오류 && 없음, true);
    });
  } finally {
    await 화면.프리셋지우기(제목);
  }
});
