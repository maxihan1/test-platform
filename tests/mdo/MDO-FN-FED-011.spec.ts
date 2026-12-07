import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-011',
  name: '[도메인]에 "not a domain" 입력 후 [차단 추가] 선택 시 "올바른 도메인 네임이 아닙니다" 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 새로운 도메인 차단 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    도메인: z.string().min(1).describe('도메인 칸 입력 — 도메인 형식이 아닌 글자').default('not a domain'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 도메인차단추가화면(page);
  let 차단번호: string | null = null;

  try {
    await test.step('새로운 도메인 차단 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await verify('[새로운 도메인 차단] 제목이 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단', { blocker: true });
    });

    await test.step('[도메인]에 "not a domain" 입력 후 [차단 추가] 선택', async () => {
      await 추가.채우기(params.도메인);
      await 추가.차단추가누르기();
      await verify('"올바른 도메인 네임이 아닙니다" 오류가 노출된다', await 추가.오류문구('올바른 도메인 네임이 아닙니다').isVisible(), true);
    });
  } finally {
    차단번호 = await 도메인차단번호찾기(page, params.도메인.toLowerCase());
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
