import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 클립보드쓰기, 클립보드읽기 } from '@platform/kit/parts';
import { z } from 'zod';

import { 초대링크복사해시작화면맞추기 } from './helpers/invite-onboard.helper.js';
import { 기본서버눌러창글모으기, 서버창닫혔나, 서버창확인누르기, 창확인버튼읽기 } from './helpers/signup.helper.js';
import { 시작화면열기 } from './helpers/start.helper.js';
import { 시작화면 } from './pages/start.page.js';

const FN_START_022 = defineCase({
  tcId: 'MDA-FN-START-022',
  name: '[시작] 화면 만료된 초대 문구의 기본 서버 버튼 선택 시 "만료된 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['클립보드에 만료된 초대 링크 복사 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    만료링크: z.string().min(1).describe('클립보드에 넣을 초대 링크 — 기간이 끝난 초대 링크').default('https://mastodon.maxihan.com/invite/qaexpird'),
  }),
  expected: null,
});

const FN_START_023 = defineCase({
  tcId: 'MDA-FN-START-023',
  held: '보류 — 남은 Fail(MDA-FN-START-022 에 Blocked — 이 앱은 기본 서버 버튼에 초대 문구를 보여 주지 않아 앞 케이스가 기획서와 다름으로 Fail 했고, 이 케이스도 같은 전제 확인에 걸려 디바이스에서 한 번도 실행되지 못했다)',
  name: '[시작] 화면 없는 코드 초대 문구의 기본 서버 버튼 선택 시 "유효하지 않은 초대 링크" 안내 창이 노출된다',
  platforms: ['android'],
  precondition: ['클립보드에 "https://mastodon.maxihan.com/invite/qanocode0" 복사 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    없는링크: z.string().min(1).describe('클립보드에 넣을 초대 링크 — 서버에 없는 코드의 초대 링크').default('https://mastodon.maxihan.com/invite/qanocode0'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-188',
  name: '시작 화면 — 만료되거나 없는 초대 링크를 복사한 채 기본 서버 버튼을 눌러 안내 창을 본다',
  platforms: ['android'],
  precondition: ['로그아웃 상태'],
  cases: [FN_START_022, FN_START_023],
});

test(procedure, async ({ driver }) => {
  const 초대문구 = ' 참여를 위해 초대하기';

  await test.cleanup('클립보드에 남은 초대 링크 비우기', async () => {
    await 클립보드쓰기(driver, '-');
  });

  await test.step('시작 화면 진입', async () => {
    await 시작화면열기(driver);
    await verify('로그아웃 상태', await new 시작화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_START_022, async ({ params: 값 }) => {
    await test.step('만료된 초대 문구의 기본 서버 버튼 선택', async () => {
      await verify('기본 서버 버튼에 초대 문구가 표시된다', (await 초대링크복사해시작화면맞추기(driver, 값.만료링크)).includes(초대문구), true, { blocker: true });
      await verify('클립보드에 만료된 초대 링크 복사 상태', await 클립보드읽기(driver), 값.만료링크, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('"만료된 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('만료된 초대 링크')), true);
      await verify('[확인] 버튼이 노출된다', await 창확인버튼읽기(driver), '확인');
      if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    });
  });

  await test.case(FN_START_023, async ({ params: 값 }) => {
    await test.step('없는 코드 초대 문구의 기본 서버 버튼 선택', async () => {
      await verify('기본 서버 버튼에 초대 문구가 표시된다', (await 초대링크복사해시작화면맞추기(driver, 값.없는링크)).includes(초대문구), true, { blocker: true });
      await verify('클립보드에 "https://mastodon.maxihan.com/invite/qanocode0" 복사 상태', await 클립보드읽기(driver), 값.없는링크, { blocker: true });
      const 창글 = await 기본서버눌러창글모으기(driver);
      await verify('"유효하지 않은 초대 링크" 안내 창이 노출된다', 창글.some((글) => 글.includes('유효하지 않은 초대 링크')), true);
      await verify('[확인] 버튼이 노출된다', await 창확인버튼읽기(driver), '확인');
      if (!(await 서버창닫혔나(driver, 1_000))) await 서버창확인누르기(driver);
    });
  });
});
