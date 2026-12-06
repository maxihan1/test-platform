import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TAG-001',
  name: '[게시물] 선택 목록에 [모두] · [검토함] · [검토 요청] · [검토되지 않음] · [유행에 오를 수 있음] · [유행에 오를 수 없음] · [사용 가능] · [사용 불가] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그목록화면(page);

  await test.step('해시태그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[해시태그] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '해시태그', { blocker: true });
    const 확인1 = await verify('[게시물] 선택 목록에 [모두] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('모두'), true);
    const 확인2 = await verify('[게시물] 선택 목록에 [검토함] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('검토함'), true);
    const 확인3 = await verify('[게시물] 선택 목록에 [검토 요청] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('검토 요청'), true);
    const 확인4 = await verify('[게시물] 선택 목록에 [검토되지 않음] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('검토되지 않음'), true);
    const 확인5 = await verify('[게시물] 선택 목록에 [유행에 오를 수 있음] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('유행에 오를 수 있음'), true);
    const 확인6 = await verify('[게시물] 선택 목록에 [유행에 오를 수 없음] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('유행에 오를 수 없음'), true);
    const 확인7 = await verify('[게시물] 선택 목록에 [사용 가능] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('사용 가능'), true);
    const 확인8 = await verify('[게시물] 선택 목록에 [사용 불가] 선택지가 노출된다', (await 화면.선택지글(화면.게시물선택)).includes('사용 불가'), true);
    await verify('[게시물] 선택 목록에 [모두] · [검토함] · [검토 요청] · [검토되지 않음] · [유행에 오를 수 있음] · [유행에 오를 수 없음] · [사용 가능] · [사용 불가] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6 && 확인7 && 확인8, true);
  });
});
