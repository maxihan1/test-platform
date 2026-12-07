import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TAG-003',
  name: '#가을 해시태그 상세 진입 시 통계 타일 [고유한 사용] · [총 사용] · [다른 서버들] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    태그이름: z.string().min(1).describe('열어 볼 해시태그 이름 — 서버에 있는 해시태그').default('가을'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 해시태그목록화면(page);
  const 상세 = new 해시태그상세화면(page);

  await test.step('#가을 해시태그 상세 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 상세.열기(await 목록.태그번호(params.태그이름));
    await verify('[표시되는 이름] 입력칸이 노출된다', await 상세.표시이름칸.isVisible(), true, { blocker: true });
    const 고유 = await verify('[고유한 사용] 통계 타일이 노출된다', await 상세.고유한사용.waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
    const 총 = await verify('[총 사용] 통계 타일이 노출된다', await 상세.총사용.isVisible(), true);
    const 서버 = await verify('[다른 서버들] 통계 타일이 노출된다', await 상세.다른서버들.isVisible(), true);
    await verify('통계 타일 [고유한 사용] · [총 사용] · [다른 서버들] 이 노출된다', 고유 && 총 && 서버, true);
  });
});
