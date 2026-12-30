import { defineCase, test, verify } from '@platform/kit';

import { 본문읽기, 줄목록 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-127',
  name: "어드민 키로 다른 서버 계정에 type=disable 로 POST /api/v1/admin/accounts/{id}/action 호출 시 다른 서버 계정의 disable 조치가 4xx 로 거절된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "다른 서버에서 온 계정 1건 이상 존재"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin }) => {
  let 번호 = '';
  await test.step('다른 서버 계정 번호 조회', async () => {
    const 응답 = await admin.get('/api/v2/admin/accounts?origin=remote&limit=1');
    const 계정 = 줄목록(await 본문읽기(응답))[0];
    번호 = typeof 계정?.domain === 'string' ? String(계정.id) : '';
    await verify('domain 이 있는 다른 서버 계정이 조회된다', 번호 !== '', true, { blocker: true });
  });
  await test.step("어드민 키로 다른 서버 계정에 type=disable 로 POST /api/v1/admin/accounts/{id}/action 호출", async () => {
    const 응답 = await admin.post(`/api/v1/admin/accounts/${번호}/action`, { data: { type: 'disable', send_email_notification: false } });
    await verify("다른 서버 계정의 disable 조치가 4xx 로 거절된다", 응답.status() >= 400 && 응답.status() < 500 && ![401, 429].includes(응답.status()), true);
  });
});
