import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-003',
  name: 'GET /opsapi/summary 호출 시 users · characters · suspended · chatMuted · maintenance · noticesShowing · grantsToday · unclaimedGrantMails 칸이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/summary 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/summary');
    await verify('요약 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    const 계정 = await verify('users 가 숫자로 반환된다', typeof 값.users, 'number');
    const 캐릭터 = await verify('characters 가 숫자로 반환된다', typeof 값.characters, 'number');
    const 정지 = await verify('suspended 가 숫자로 반환된다', typeof 값.suspended, 'number');
    const 채팅 = await verify('chatMuted 가 숫자로 반환된다', typeof 값.chatMuted, 'number');
    const 점검 = await verify('maintenance 가 참 거짓 값으로 반환된다', typeof 값.maintenance, 'boolean');
    const 공지 = await verify('noticesShowing 이 숫자로 반환된다', typeof 값.noticesShowing, 'number');
    const 지급 = await verify('grantsToday 가 숫자로 반환된다', typeof 값.grantsToday, 'number');
    const 우편 = await verify('unclaimedGrantMails 가 숫자로 반환된다', typeof 값.unclaimedGrantMails, 'number');
    await verify(
      'users · characters · suspended · chatMuted · maintenance · noticesShowing · grantsToday · unclaimedGrantMails 칸이 반환된다',
      계정 && 캐릭터 && 정지 && 채팅 && 점검 && 공지 && 지급 && 우편,
      true,
    );
  });
});
