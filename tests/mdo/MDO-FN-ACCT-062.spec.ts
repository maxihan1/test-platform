import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-062',
  name: '"참고사항"에 공백만 입력 후 [참고사항 남기기] 선택 시 입력한 계정 참고사항이 만들어지지 않고 비웠을 때처럼 막힌다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 상세 화면'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 계정상세화면(page);
  let 번호 = '';
  let 앞개수 = 0;
  let 앞주소들: string[] = [];
  await test.step('qa_user2 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 계정번호찾기(page, params.대상아이디));
    await verify('qa_user2 계정 상세 제목이 노출된다', (await 상세.틀.제목.innerText()).trim(), params.대상아이디, { blocker: true });
    번호 = 상세.번호();
    앞개수 = await 상세.삭제링크들.count();
    앞주소들 = await 상세.삭제링크주소들();
  });

  try {
    await test.step('"참고사항"에 공백만 입력 후 [참고사항 남기기] 선택', async () => {
      await 상세.참고사항쓰기('   ');
      await 상세.참고사항제출();
      const 오류 = await verify('비웠을 때처럼 오류 알림이 노출된다', await 상세.틀.알림.오류.isVisible(), true);
      await 상세.열기(번호);
      const 그대로 = await verify('입력한 계정 참고사항이 만들어지지 않는다', await 상세.삭제링크들.count(), 앞개수);
      await verify('입력한 계정 참고사항이 만들어지지 않고 비웠을 때처럼 막힌다', 오류 && 그대로, true);
    });
  } finally {
    if (번호 !== '') {
      if (상세.번호() !== 번호) await 상세.열기(번호);
      for (const 주소 of (await 상세.빈참고사항삭제주소들()).filter((주소) => !앞주소들.includes(주소))) await 상세.주소로삭제누르기(주소);
    }
  }
});
