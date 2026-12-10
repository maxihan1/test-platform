import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 클립보드쓰기, 클립보드읽기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 초대링크복사해시작화면맞추기 } from './helpers/invite-onboard.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_017 = defineCase({
  tcId: 'MDA-FN-START-017',
  name: '[시작] 화면 클립보드에 초대 링크가 든 채 앱 실행 시 기본 서버 버튼에 " 참여를 위해 초대하기" 가 든 문구가 표시된다',
  platforms: ['android'],
  precondition: ['클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태'],
  params: z.object({
    초대링크: z.string().min(1).describe('클립보드에 넣을 초대 링크 — 이 서버에서 쓸 수 있는 초대 링크').default('https://mastodon.maxihan.com/invite/qajoinmt'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-187',
  name: '시작 화면 — 초대 링크를 복사한 채 앱을 켜 기본 서버 버튼 문구를 보고 눌러 서버 규칙으로 간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_017],
});

test(procedure, async ({ driver, params }) => {
  const 시작 = new 시작화면(driver);
  const 초대링크 = params.초대링크;
  const 초대문구 = ' 참여를 위해 초대하기';

  await test.cleanup('클립보드에 남은 초대 링크 비우기', async () => {
    await 클립보드쓰기(driver, '-');
  });

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await 시작.떴나(), true, { blocker: true });
  });

  await test.case(FN_START_017, async () => {
    await test.step('클립보드에 초대 링크가 든 채 앱 실행', async () => {
      await verify('[시작] 화면 [다른 서버 선택하기] 버튼이 노출된다', await 시작.떴나(), true, { blocker: true });
      const 버튼글 = await 초대링크복사해시작화면맞추기(driver, 초대링크);
      await verify('클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태', await 클립보드읽기(driver), 초대링크, { blocker: true });
      await verify('기본 서버 버튼에 " 참여를 위해 초대하기" 가 든 문구가 표시된다', 버튼글.includes(초대문구), true);
    });
  });

});
