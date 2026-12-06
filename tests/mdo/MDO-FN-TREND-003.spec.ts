import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 유행해시태그화면 } from './pages/trends-tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TREND-003',
  name: '아무것도 선택하지 않고 [허용] 선택 시 "아무 것도 선택 되지 않아" 로 시작하는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 유행하는 해시태그 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    안내머리: z.string().describe('선택 없음 안내 첫머리').default('아무 것도 선택 되지 않아'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 유행해시태그화면(page);

  await test.step('유행하는 해시태그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[유행하는 해시태그] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '유행하는 해시태그', { blocker: true });
  });

  await test.step('아무것도 선택하지 않고 [허용] 선택', async () => {
    await 화면.모두체크해제();
    await 확인창답하기(page, true);
    await 화면.아무것도선택안하고누르기('허용');
    const 안내 = (await 화면.틀.알림.모두.allInnerTexts()).join(' ').trim();
    await verify('"아무 것도 선택 되지 않아" 로 시작하는 안내가 노출된다', 안내.startsWith(expected.안내머리), true);
  });
});
