import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-018',
  name: '[참고사항] 입력칸 placeholder "어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들" 과 [참고사항 남기기] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    안내글: z.string().describe('참고사항 입력칸 placeholder').default('어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 상세 = new 계정상세화면(page);

  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
    const 칸 = await verify('[참고사항] 입력칸 placeholder "어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들" 이 노출된다', await 상세.참고사항칸.getAttribute('placeholder'), expected.안내글);
    const 버튼 = await verify('[참고사항 남기기] 버튼이 노출된다', await 상세.참고사항남기기.isVisible(), true);
    await verify('[참고사항] 입력칸 placeholder "어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들" 과 [참고사항 남기기] 버튼이 노출된다', 칸 && 버튼, true);
  });
});
