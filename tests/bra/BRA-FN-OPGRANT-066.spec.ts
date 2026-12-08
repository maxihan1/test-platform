import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 계정캐릭터찾기, 본문읽기, 지급건찾기, 지급하기, 지급회수 } from './helpers/api.helper.js';
import { 서버토큰받기, 우편지우기, 첫첨부가져가기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-066',
  name: 'POST /opsapi/grants/{id}/recall 호출 시 지급 기록의 우편 상태가 "PARTLY_RECALLED" 로 반환된다',
  apiDoc: 2,
  precondition: ['두 번째 플레이어 캐릭터에 아이템 2개 지급 후 1개만 가져간 상태'],
  params: z.object({
    p2Id: z.string().describe('두 번째 플레이어 아이디 — 지급은 이 계정의 첫 캐릭터가 받는다').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  let 지급번호 = -1;
  let 우편번호 = -1;
  let 회수함 = false;
  try {
    await test.step('받는 캐릭터 번호 조회 후 게임 서버 토큰 발급', async () => {
      캐릭터 = (await 계정캐릭터찾기(admin, params.p2Id ?? '')).번호;
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('받는 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('두 번째 플레이어 캐릭터에 체력 물약 · 사슬 갑옷 지급', async () => {
      const 응답 = await 지급하기(admin, QA지급본문(캐릭터, { items: [{ itemName: '체력 물약', quantity: 1 }, { itemName: '사슬 갑옷', quantity: 1 }], currencyAmount: 0 }));
      지급번호 = Number((await 본문읽기(응답)).id ?? -1);
      우편번호 = (await 지급건찾기(admin, 지급번호))?.mails[0]?.mailMessageId ?? -1;
      await verify('지급 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
      await verify('지급 우편 번호가 조회된다', 우편번호 > 0, true, { blocker: true });
    });

    await test.step('지급 우편의 첫 첨부 아이템 가져가기', async () => {
      const 응답 = await 첫첨부가져가기(request, 토큰, 우편번호);
      await verify('우편 저장 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
      const 건 = await 지급건찾기(admin, 지급번호);
      await verify('회수 전 우편 상태가 "PARTLY_RECALLED" 가 아니다', 건?.mails[0]?.status !== 'PARTLY_RECALLED', true, { blocker: true });
    });

    await test.step('POST /opsapi/grants/{id}/recall 호출', async () => {
      const 응답 = await 지급회수(admin, 지급번호);
      회수함 = true;
      await verify('회수 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 건 = await 지급건찾기(admin, 지급번호);
      await verify('지급 기록의 우편 상태가 "PARTLY_RECALLED" 로 반환된다', 건?.mails[0]?.status, 'PARTLY_RECALLED');
    });
  } finally {
    if (!회수함) await 지급회수(admin, 지급번호);
    await 우편지우기(request, 토큰, 우편번호);
  }
});
