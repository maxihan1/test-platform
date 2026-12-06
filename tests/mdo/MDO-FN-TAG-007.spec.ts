import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, type 만든해시태그, 해시태그만들기 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그상세화면 } from './pages/tag-detail.page.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TAG-007',
  name: '체크박스 하나를 바꿔 [변경 사항을 저장] 선택 시 "해시태그 설정이 성공적으로 갱신되었습니다" 알림이 노출되고 감사 로그에 기록이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 해시태그'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    성공문구: z.string().describe('저장 성공 알림').default('해시태그 설정이 성공적으로 갱신되었습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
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

    await test.step('체크박스 하나를 바꿔 [변경 사항을 저장] 선택', async () => {
      await 상세.검색허용바꾸기();
      await 상세.저장();
      const 알림 = await verify('"해시태그 설정이 성공적으로 갱신되었습니다" 저장 알림이 노출된다', await 상세.틀.알림.글(expected.성공문구).isVisible(), true);
      const 기록 = await verify('감사 로그에 기록이 표시된다', (await 상세.감사기록줄(태그?.이름 ?? '').count()) > 0, true);
      await verify('"해시태그 설정이 성공적으로 갱신되었습니다" 알림이 노출되고 감사 로그에 기록이 표시된다', 알림 && 기록, true);
    });
  } finally {
    if (태그 !== undefined) await 글지우기(page, 태그.글번호);
  }
});
