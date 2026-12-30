import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 예약모두지우기, 예약여럿하기, 예약하기 } from './helpers/thread.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-116',
  name: "같은 날짜로 예약 글 25건을 POST /api/v1/statuses 로 작성 후 26번째 작성 시 같은 날짜의 25건은 예약되고 26번째는 예약되지 않는다",
  apiDoc: 1,
  precondition: ["컬렉션 주인에게 차단당한 계정 토큰 보유", "예약 글 0건"],
  params: z.object({
    blockedPassword: z.string().describe('컬렉션 주인에게 차단당한 계정 토큰').optional().meta({ secret: true, account: '컬렉션 주인에게 차단당한 계정' }),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  try {
    await test.step('남은 예약 글 정리', async () => {
      await verify('예약 글이 0건으로 조회된다', await 예약모두지우기(request, params.blockedPassword), 0, { blocker: true });
    });
    await test.step("같은 날짜로 예약 글 25건을 POST /api/v1/statuses 로 작성 후 26번째 작성", async () => {
      const 만든 = await 예약여럿하기(request, params.blockedPassword, 0, 25);
      const 됨 = await verify('같은 날짜로 25건이 예약된다', 만든, 25, { blocker: true });
      const 넘음 = await 예약하기(request, params.blockedPassword, 0);
      const 안됨 = await verify('26번째 응답이 401 · 429 가 아닌 4xx 이고 예약 번호가 없다', 넘음.id === '' && 넘음.status >= 400 && 넘음.status < 500 && ![401, 429].includes(넘음.status), true);
      await verify("같은 날짜의 25건은 예약되고 26번째는 예약되지 않는다", 됨 && 안됨, true);
    });
    await test.step("다른 날짜로 전체 300건까지 예약 후 301번째 작성", async () => {
      let 만든 = 25;
      for (let 날 = 1; 날 < 12; 날 += 1) 만든 += await 예약여럿하기(request, params.blockedPassword, 날, 25);
      const 됨 = await verify('전체 300건이 예약된다', 만든, 300, { blocker: true });
      const 넘음 = await 예약하기(request, params.blockedPassword, 12);
      const 안됨 = await verify('301번째 응답이 401 · 429 가 아닌 4xx 이고 예약 번호가 없다', 넘음.id === '' && 넘음.status >= 400 && 넘음.status < 500 && ![401, 429].includes(넘음.status), true);
      await verify("전체 300건은 예약되고 301번째는 예약되지 않는다", 됨 && 안됨, true);
    });
  } finally {
    await 예약모두지우기(request, params.blockedPassword);
  }
});
