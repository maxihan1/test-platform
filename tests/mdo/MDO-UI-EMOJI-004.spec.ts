import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-EMOJI-004',
  name: '도구 줄에 [변경 사항을 저장] · [목록에 추가] · [목록에서 제거] 와 분류 선택이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 커스텀 에모지 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 커스텀에모지화면(page);

  await test.step('커스텀 에모지 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[커스텀 에모지] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '커스텀 에모지', { blocker: true });
  });

  await test.step('[위치] [로컬] 선택', async () => {
    await 화면.로컬열기();
    const 저장 = await verify('도구 줄에 [변경 사항을 저장] 버튼이 노출된다', await 화면.표.버튼('변경 사항을 저장').isVisible(), true);
    const 추가 = await verify('도구 줄에 [목록에 추가] 버튼이 노출된다', await 화면.표.버튼('목록에 추가').isVisible(), true);
    const 제거 = await verify('도구 줄에 [목록에서 제거] 버튼이 노출된다', await 화면.표.버튼('목록에서 제거').isVisible(), true);
    const 분류 = await verify('도구 줄에 분류 선택이 노출된다', await 화면.분류선택.isVisible(), true);
    await verify('도구 줄에 [변경 사항을 저장] · [목록에 추가] · [목록에서 제거] 와 분류 선택이 노출된다', 저장 && 추가 && 제거 && 분류, true);
  });
});
