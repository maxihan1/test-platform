import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-063',
  name: "Accept: application/json 으로 만료된 초대 GET /invite/qaexpird 호출 시 만료된 초대의 응답 코드가 401 이고 error 가 \"이 초대는 올바르지 않습니다\" 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음", "만료된 초대 qaexpird 등록 상태", "사용 횟수를 다 쓴 초대 qausedup 등록 상태"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("Accept: application/json 으로 만료된 초대 GET /invite/qaexpird 호출", async () => {
    const 응답 = await request.get('/invite/qaexpird', { headers: { Accept: 'application/json' } });
    const 코드 = await verify('qaexpird 응답 코드가 401 로 반환된다', 응답.status(), 401);
    const 오류 = await verify('qaexpird 응답의 error 가 "이 초대는 올바르지 않습니다" 로 반환된다', (await 본문읽기(응답)).error, '이 초대는 올바르지 않습니다');
    await verify("만료된 초대의 응답 코드가 401 이고 error 가 \"이 초대는 올바르지 않습니다\" 로 반환된다", 코드 && 오류, true);
  });
  await test.step("Accept: application/json 으로 사용 횟수를 다 쓴 초대 GET /invite/qausedup 호출", async () => {
    const 응답 = await request.get('/invite/qausedup', { headers: { Accept: 'application/json' } });
    const 코드 = await verify('qausedup 응답 코드가 401 로 반환된다', 응답.status(), 401);
    const 오류 = await verify('qausedup 응답의 error 가 "이 초대는 올바르지 않습니다" 로 반환된다', (await 본문읽기(응답)).error, '이 초대는 올바르지 않습니다');
    await verify("사용 횟수를 다 쓴 초대의 응답 코드가 401 이고 error 가 \"이 초대는 올바르지 않습니다\" 로 반환된다", 코드 && 오류, true);
  });
});
