import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, type 만든해시태그, 해시태그만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TAG-006',
  name: '[표시 이름]을 다른 글자로 바꿔 저장 시 저장되지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 해시태그'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 해시태그목록화면(page);
  const 상세 = new 해시태그상세화면(page);
  let 태그: 만든해시태그 | undefined;

  try {
    await test.step('케이스가 만든 해시태그 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      태그 = await 해시태그만들기(page);
      await 상세.열기(await 목록.태그번호(태그.이름));
      await verify('케이스가 만든 해시태그 제목이 노출된다', (await 상세.틀.제목.textContent())?.trim() ?? '', `#${태그.이름}`, { blocker: true });
    });

    await test.step('[표시 이름]을 다른 글자로 바꿔 저장', async () => {
      const 이름 = 태그?.이름 ?? '';
      await 상세.표시이름바꾸기(`${이름}x`);
      await 상세.저장();
      const 오류 = await verify('해시태그 설정 오류가 노출된다', await 상세.틀.알림.오류.isVisible(), true);
      await 상세.열기(await 목록.태그번호(이름));
      const 그대로 = await verify('[표시되는 이름] 이 바뀌지 않는다', await 상세.표시이름칸.inputValue(), 이름);
      await verify('저장되지 않고 오류가 노출된다', 오류 && 그대로, true);
    });
  } finally {
    if (태그 !== undefined) await 글지우기(page, 태그.글번호);
  }
});
