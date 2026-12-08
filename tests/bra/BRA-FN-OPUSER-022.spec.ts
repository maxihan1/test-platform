import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { JSON읽기, 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-022',
  name: 'GET /opsapi/characters 를 51명이 걸리는 q 로 호출 시 캐릭터가 50명까지만 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '서버 전체 캐릭터 51명 이상'],
  techniques: ['경계값 분석'],
  held: '보류 — 서버 전체 캐릭터 51명 이상(지금 서버에 51명이 없고 캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다)',
  params: z.object({
    검색어: z.string().describe('검색어 — 비우면 전체 캐릭터가 걸린다').default(''),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  await test.step('GET /opsapi/summary 로 전체 캐릭터 수 조회', async () => {
    const { 값 } = await 목록조회(admin, '/opsapi/summary');
    await verify('전체 캐릭터가 51명 이상 반환된다', Number(값.characters ?? 0) >= 51, true, { blocker: true });
  });

  await test.step('GET /opsapi/characters 를 51명이 걸리는 q 로 호출', async () => {
    const 응답 = await admin.get(`/opsapi/characters?q=${encodeURIComponent(params.검색어)}`);
    const 목록 = await JSON읽기(응답);
    await verify('캐릭터 검색 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    await verify('캐릭터가 50명까지만 반환된다', Array.isArray(목록) ? 목록.length : -1, 50);
  });
});
