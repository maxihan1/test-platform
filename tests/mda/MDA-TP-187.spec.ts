import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 클립보드쓰기, 클립보드읽기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 서버 } from './helpers/app.helper.js';
import { 초대링크복사해시작화면맞추기 } from './helpers/invite-onboard.helper.js';
import { 누르고진행창글읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 서버규칙화면 } from './pages/server-rules.page.js';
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

const FN_START_020 = defineCase({
  tcId: 'MDA-FN-START-020',
  held: '보류 — 남은 Fail(MDA-FN-START-017 에 Blocked — 이 앱은 기본 서버 버튼에 초대 문구를 보여 주지 않아 앞 케이스가 기획서와 다름으로 Fail 했고, 이 케이스도 같은 전제 확인에 걸려 디바이스에서 한 번도 실행되지 못했다)',
  name: '[시작] 화면 기본 서버 버튼 다시 선택 시 진행 창에 "서버 정보 받아오는 중…" 이 표시된다',
  platforms: ['android'],
  precondition: ['클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태', '[시작] 화면'],
  params: z.object({}),
  expected: null,
});

const FN_START_019 = defineCase({
  tcId: 'MDA-FN-START-019',
  held: '보류 — 남은 Fail(MDA-FN-START-017 에 Blocked — 이 앱은 기본 서버 버튼에 초대 문구를 보여 주지 않아 앞 케이스가 기획서와 다름으로 Fail 했고, 이 케이스도 같은 전제 확인에 걸려 디바이스에서 한 번도 실행되지 못했다)',
  name: '[시작] 화면 초대 문구가 든 기본 서버 버튼 선택 시 진행 창이 노출된다',
  platforms: ['android'],
  precondition: ['클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태', '[시작] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-187',
  name: '시작 화면 — 초대 링크를 복사한 채 앱을 켜 기본 서버 버튼 문구를 보고 눌러 서버 규칙으로 간다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_017, FN_START_020, FN_START_019],
});

test(procedure, async ({ driver, params }) => {
  const 시작 = new 시작화면(driver);
  const 규칙 = new 서버규칙화면(driver);
  const 초대링크 = params.초대링크;
  const 초대문구 = ' 참여를 위해 초대하기';
  const 앱로그비우기 = async (): Promise<void> => {
    await driver.getLogs('logcat');
  };
  const 앱로그에있나 = async (조각: string): Promise<boolean> => (await driver.getLogs('logcat')).some((줄) => JSON.stringify(줄).includes(조각));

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

  await test.case(FN_START_020, async () => {
    await test.step('기본 서버 버튼 다시 선택', async () => {
      await verify('기본 서버 버튼에 초대 문구가 표시된다', (await 초대링크복사해시작화면맞추기(driver, 초대링크)).includes(초대문구), true, { blocker: true });
      await verify('클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태', await 클립보드읽기(driver), 초대링크, { blocker: true });
      await verify('[시작] 화면', await 시작.떴나(), true, { blocker: true });
      await 앱로그비우기();
      const 진행창글 = await 누르고진행창글읽기(driver, () => 시작.기본서버버튼누르기());
      await 규칙.떴나(20_000);
      await verify('앱 로그에 mastodon.maxihan.com 서버 정보 요청이 남는다', await 앱로그에있나(`${서버}/api/`), true);
      if (진행창글 === '') await verify.unread('진행 창에 "서버 정보 받아오는 중…" 이 표시된다', '누른 직후 진행 창 "서버 정보 받아오는 중…" 이 금방 닫혀 글을 못 읽었다');
      await verify('진행 창에 "서버 정보 받아오는 중…" 이 표시된다', 진행창글 === '서버 정보 받아오는 중…', true);
    });
  });

  await test.case(FN_START_019, async () => {
    await test.step('초대 문구가 든 기본 서버 버튼 선택', async () => {
      await verify('기본 서버 버튼에 초대 문구가 표시된다', (await 초대링크복사해시작화면맞추기(driver, 초대링크)).includes(초대문구), true, { blocker: true });
      await verify('클립보드에 "https://mastodon.maxihan.com/invite/qajoinmt" 복사 상태', await 클립보드읽기(driver), 초대링크, { blocker: true });
      await verify('[시작] 화면', await 시작.떴나(), true, { blocker: true });
      await 앱로그비우기();
      const 진행창글 = await 누르고진행창글읽기(driver, () => 시작.기본서버버튼누르기());
      const 규칙뜸 = await 규칙.떴나(20_000);
      await verify('앱 로그에 mastodon.maxihan.com 서버 정보 요청이 남는다', await 앱로그에있나(`${서버}/api/`), true);
      await verify('[서버 규칙] 화면으로 이동한다', 규칙뜸, true);
      if (진행창글 === '') await verify.unread('진행 창이 노출된다', '누른 직후 진행 창이 금방 닫혀 못 읽었다');
      await verify('진행 창이 노출된다', 진행창글 !== '', true);
    });
  });

});
