import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-008',
  name: '프로필 카드에 표시 이름 · @아이디 · 자기소개가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
    자기소개앞부분: z.string().min(1).describe('qa_user2 자기소개 앞부분 — 대상 계정 자기소개의 첫 글자들').default('가나다라마바사아자차'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
    const 카드 = (await 상세.프로필링크.innerText()).replace(/\s+/g, ' ');
    const 이름 = await verify('프로필 카드에 표시 이름이 노출된다', 카드.startsWith(params.대상아이디), true);
    const 아이디 = await verify('프로필 카드에 @아이디가 노출된다', 카드.includes(`@${params.대상아이디}@`), true);
    const 소개 = await verify('프로필 카드에 자기소개가 노출된다', await 상세.글자(params.자기소개앞부분).isVisible(), true);
    await verify('프로필 카드에 표시 이름 · @아이디 · 자기소개가 노출된다', 이름 && 아이디 && 소개, true);
  });
});
