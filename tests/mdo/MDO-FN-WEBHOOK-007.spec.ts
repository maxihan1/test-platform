import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-007',
  name: '[페이로드 템플릿]에 "{{Bad Name}}" 입력 후 저장 시 웹훅이 만들어지지 않고 [페이로드 템플릿] 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 웹훅 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    템플릿: z.string().min(1).describe('페이로드 템플릿 — 쓸 수 없는 변수 이름이 든 템플릿').default('{{Bad Name}}'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새웹훅 = new 새웹훅화면(page);
  const 목록 = new 웹훅화면(page);
  const 주소 = `https://${고유이름('hook')}.example.com/tc`;

  try {
    await test.step('엔드포인트 추가 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새웹훅.열기();
      await verify('[새 웹훅] 화면 제목이 노출된다', (await 새웹훅.틀.제목.textContent())?.trim() ?? '', '새 웹훅', { blocker: true });
    });

    await test.step('[페이로드 템플릿]에 "{{Bad Name}}" 입력 후 저장', async () => {
      await 새웹훅.입력(주소, 'account.created');
      await 새웹훅.넣기(새웹훅.템플릿칸, params.템플릿);
      await 새웹훅.제출();
      const 오류 = await verify('[페이로드 템플릿] 오류가 노출된다', await 새웹훅.오류칸인가(새웹훅.템플릿칸), true);
      await 목록.열기();
      const 없음 = await verify('웹훅이 만들어지지 않는다', await 목록.웹훅링크(주소).count(), 0);
      await verify('웹훅이 만들어지지 않고 [페이로드 템플릿] 오류가 노출된다', 오류 && 없음, true);
    });
  } finally {
    await 목록.웹훅지우기(주소);
  }
});
