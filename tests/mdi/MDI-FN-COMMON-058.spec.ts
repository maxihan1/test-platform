import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 고유이름, 리스트만들기, 리스트지우기, 필터만들기, 필터지우기, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 구버전필터만들기, 구버전필터지우기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-058',
  name: "title 을 비워 POST /api/v1/lists 호출 시 POST /api/v1/lists 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유", "내 리스트 · 필터 · 필터 키워드 · 구버전 필터 · 컬렉션 각 1건 등록 상태"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 리스트 = '';
  let 필터 = '';
  let 키워드 = '';
  let 구버전필터 = '';
  let 컬렉션 = '';
  const 남은리스트: string[] = [];
  const 남은필터: string[] = [];
  const 남은구버전필터: string[] = [];
  const 남은번호 = async (응답: { status(): number; json(): Promise<unknown> }): Promise<string> => {
    if (응답.status() !== 200) return '';
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    return typeof 몸.id === 'string' ? 몸.id : '';
  };
  try {
    await test.step('리스트 · 필터 · 구버전 필터 · 컬렉션 만들기', async () => {
      리스트 = (await 리스트만들기(request, params.user1Password, { title: 고유이름('빈칸') })).id;
      const 새필터 = await 필터만들기(request, params.user1Password, { title: 고유이름('빈칸'), context: ['home'], keywords_attributes: [{ keyword: 'qa-빈칸' }] });
      필터 = 새필터.id;
      const 키워드들 = Array.isArray(새필터.body.keywords) ? (새필터.body.keywords as Array<Record<string, unknown>>) : [];
      키워드 = typeof 키워드들[0]?.id === 'string' ? 키워드들[0].id : '';
      구버전필터 = (await 구버전필터만들기(request, params.user1Password, { phrase: 'qa-빈칸', context: ['home'] })).id;
      컬렉션 = (await 컬렉션만들기(request, params.user1Password, { name: 고유이름('빈칸'), sensitive: false, discoverable: true })).id;
      await verify('준비한 대상 번호가 조회된다', [리스트, 필터, 키워드, 구버전필터, 컬렉션].includes(''), false, { blocker: true });
    });
    await test.step("title 을 비워 POST /api/v1/lists 호출", async () => {
      const 응답 = await request.post('/api/v1/lists', { headers: 인증머리(params.user1Password), data: { title: '' } });
      남은리스트.push(await 남은번호(응답));
      await verify("POST /api/v1/lists 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("title 을 비워 PUT /api/v1/lists/{id} 호출", async () => {
      const 응답 = await request.put(`/api/v1/lists/${리스트}`, { headers: 인증머리(params.user1Password), data: { title: '' } });
      await verify("PUT /api/v1/lists/{id} 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("title 을 비워 POST /api/v2/filters 호출", async () => {
      const 응답 = await request.post('/api/v2/filters', { headers: 인증머리(params.user1Password), data: { title: '', context: ['home'] } });
      남은필터.push(await 남은번호(응답));
      await verify("POST /api/v2/filters 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("title 을 비워 PUT /api/v2/filters/{id} 호출", async () => {
      const 응답 = await request.put(`/api/v2/filters/${필터}`, { headers: 인증머리(params.user1Password), data: { title: '' } });
      await verify("PUT /api/v2/filters/{id} 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("phrase 를 비워 POST /api/v1/filters 호출", async () => {
      const 응답 = await request.post('/api/v1/filters', { headers: 인증머리(params.user1Password), data: { phrase: '', context: ['home'] } });
      남은구버전필터.push(await 남은번호(응답));
      await verify("POST /api/v1/filters 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("phrase 를 비워 PUT /api/v1/filters/{id} 호출", async () => {
      const 응답 = await request.put(`/api/v1/filters/${구버전필터}`, { headers: 인증머리(params.user1Password), data: { phrase: '', context: ['home'] } });
      await verify("PUT /api/v1/filters/{id} 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("name 을 비워 POST /api/v1/featured_tags 호출", async () => {
      const 응답 = await request.post('/api/v1/featured_tags', { headers: 인증머리(params.user1Password), data: { name: '' } });
      await verify("POST /api/v1/featured_tags 응답 코드가 400 으로 반환된다", 응답.status(), 400);
    });
    await test.step("keyword 를 비워 POST /api/v2/filters/{filter_id}/keywords 호출", async () => {
      const 응답 = await request.post(`/api/v2/filters/${필터}/keywords`, { headers: 인증머리(params.user1Password), data: { keyword: '' } });
      await verify("POST /api/v2/filters/{filter_id}/keywords 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("keyword 를 비워 PUT /api/v2/filters/keywords/{id} 호출", async () => {
      const 응답 = await request.put(`/api/v2/filters/keywords/${키워드}`, { headers: 인증머리(params.user1Password), data: { keyword: '' } });
      await verify("PUT /api/v2/filters/keywords/{id} 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
    await test.step("name 을 비워 PATCH /api/v1/collections/{id} 호출", async () => {
      const 응답 = await request.patch(`/api/v1/collections/${컬렉션}`, { headers: 인증머리(params.user1Password), data: { name: '' } });
      await verify("PATCH /api/v1/collections/{id} 응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
  } finally {
    for (const 번호 of [리스트, ...남은리스트]) await 리스트지우기(request, params.user1Password, 번호);
    for (const 번호 of [필터, ...남은필터]) await 필터지우기(request, params.user1Password, 번호);
    for (const 번호 of [구버전필터, ...남은구버전필터]) await 구버전필터지우기(request, params.user1Password, 번호, ['qa-빈칸', '']);
    await 컬렉션지우기(request, params.user1Password, 컬렉션);
  }
});
