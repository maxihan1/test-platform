import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행해시태그화면 } from './pages/trends-tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TREND-004',
  name: '대기 중 #가을 체크 후 [허용] 선택 · 확인 창 취소 시 "정말로" 로 시작하는 확인 창이 노출되고 취소 뒤 #가을이 대기 중으로 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 유행하는 해시태그 화면'],
  held: '보류 — 검증 실패: 대기 중 #가을 줄이 노출된다. 유행 태그는 서버가 주기적으로 계산해 케이스가 대기 중 태그를 만들 수 없고, 시드 #가을이 대기 목록에 없음',
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    태그이름: z.string().min(1).describe('열어 볼 해시태그 이름 — 서버에 있는 해시태그').default('가을'),
  }),
  expected: z.object({
    창머리: z.string().describe('확인 창 첫머리').default('정말로'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 유행해시태그화면(page);

  await test.step('유행하는 해시태그 대기 목록 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.대기목록열기();
    await verify('대기 중 #가을 줄이 노출된다', await 화면.태그줄(params.태그이름).isVisible(), true, { blocker: true });
  });

  await test.step('대기 중 #가을 체크 후 [허용] 선택 · 확인 창 취소', async () => {
    await 화면.모두체크해제();
    await 화면.줄체크하기(params.태그이름);
    const 창글 = await 화면.누르고확인창취소('허용');
    const 창 = await verify('"정말로" 로 시작하는 확인 창이 노출된다', 창글.startsWith(expected.창머리), true);
    await 화면.대기목록열기();
    const 남음 = await verify('취소 뒤 #가을이 대기 중으로 남는다', await 화면.태그줄(params.태그이름).isVisible(), true);
    await verify('"정말로" 로 시작하는 확인 창이 노출되고 취소 뒤 #가을이 대기 중으로 남는다', 창 && 남음, true);
  });
});
