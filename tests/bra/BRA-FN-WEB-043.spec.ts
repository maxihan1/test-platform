import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 일회용계정, 웹로그인, 일회용계정만들기, 주소경로, 화면글, 화면받기 } from './helpers/web.helper.js';
import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-043',
  name: '캐릭터 없는 일회용 계정 대시보드 GET /Account/Dashboard 호출 시 "No characters found." 문구가 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 웹 로그인 상태', '캐릭터 없는 계정'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request, admin }) => {
  let 계정: 일회용계정 = { 가입상태: 0, 아이디: '', 비밀번호: '', 이메일: '', 계정번호: -1 };

  await test.step('일회용 계정 가입 후 웹 로그인', async () => {
    계정 = await 일회용계정만들기(request, admin);
    const 로그인 = await 웹로그인(request, 계정.아이디, 계정.비밀번호);
    await verify('일회용 계정 웹 로그인 뒤 이동 주소가 /Account/Dashboard 로 반환된다', 주소경로(로그인.위치), '/Account/Dashboard', { blocker: true });
  });

  await test.step('일회용 계정 캐릭터 수 조회', async () => {
    const { 값 } = await 목록조회(admin, `/opsapi/users/${계정.계정번호}`);
    await verify('일회용 계정 캐릭터가 0개로 조회된다', (값.characters as unknown[] | undefined)?.length, 0, { blocker: true });
  });

  await test.step('GET /Account/Dashboard 호출', async () => {
    const 결과 = await 화면받기(request, '/Account/Dashboard');
    await verify('"No characters found." 문구가 반환된다', 화면글(결과.html).includes('No characters found.'), true);
  });
});
