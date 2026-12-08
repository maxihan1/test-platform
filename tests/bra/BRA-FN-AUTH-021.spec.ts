import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-021',
  name: 'POST /api/login 을 소문자 필드 이름(username · password)으로 호출 시 응답 코드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 계정'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('POST /api/login 을 소문자 필드 이름(username · password)으로 호출', async () => {
    const 응답 = await request.post('/api/login', { data: { username: params.playerId ?? '', password: params.playerPassword ?? '' } });
    await verify('응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
  });
});
