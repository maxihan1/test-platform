import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹로그인, 주소경로, 태그글들, 화면받기 } from './helpers/web.helper.js';
import { 계정번호찾기, 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-044',
  name: 'GET /Account/Dashboard 호출 시 캐릭터 목록에 일반 회원 계정의 캐릭터 이름만 반환된다',
  apiDoc: 2,
  precondition: ['일반 회원 웹 로그인 상태'],
  params: z.object({
    playerId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    playerPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 캐릭터이름들 = '';

  await test.step('일반 회원 계정 캐릭터 이름 조회', async () => {
    const 번호 = await 계정번호찾기(admin, params.playerId ?? '');
    const { 상태, 값 } = await 목록조회(admin, `/opsapi/users/${번호}`);
    캐릭터이름들 = ((값.characters as { name: string }[] | undefined) ?? []).map((줄) => 줄.name).sort().join(', ');
    await verify('일반 회원 계정 상세 응답 코드가 200 으로 반환된다', 상태, 200, { blocker: true });
    await verify('일반 회원 계정의 캐릭터가 1건 이상 조회된다', 캐릭터이름들 !== '', true, { blocker: true });
  });

  await test.step('일반 회원 웹 로그인', async () => {
    const 로그인 = await 웹로그인(request, params.playerId ?? '', params.playerPassword ?? '');
    await verify('웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('GET /Account/Dashboard 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Dashboard');
    const 목록 = 결과.html.slice(결과.html.indexOf('Your Characters'));
    await verify('캐릭터 목록에 일반 회원 계정의 캐릭터 이름만 반환된다', 태그글들(목록, 'li').sort().join(', '), 캐릭터이름들);
  });
});
