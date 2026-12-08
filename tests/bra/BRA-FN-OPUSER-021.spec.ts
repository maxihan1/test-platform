import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { JSON읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-021',
  name: 'GET /opsapi/characters 를 50명이 걸리는 q 로 호출 시 캐릭터가 50명 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '이름이 겹치는 캐릭터 50명'],
  techniques: ['경계값 분석'],
  held: '보류 — 이름이 중복인 캐릭터 50명(캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다)',
  params: z.object({
    검색어: z.string().describe('캐릭터 50명의 이름에 겹치는 검색어'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  await test.step('GET /opsapi/characters 를 50명이 걸리는 q 로 호출', async () => {
    const 응답 = await admin.get(`/opsapi/characters?q=${encodeURIComponent(params.검색어)}`);
    const 목록 = await JSON읽기(응답);
    await verify('캐릭터 검색 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    await verify('캐릭터가 50명 반환된다', Array.isArray(목록) ? 목록.length : -1, 50);
  });
});
