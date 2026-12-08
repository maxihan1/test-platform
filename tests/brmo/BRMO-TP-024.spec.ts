import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 공지올리기, 점검설정, QA공지지우기 } from './helpers/game-state.helper.js';
import { 공지수, 점검켜짐 } from './helpers/ops-wait.helper.js';
import { 메인메뉴로 } from './helpers/scene.helper.js';
import { 로그인화면 } from './pages/login.page.js';

const 공지제목 = '[QA] 공지 시험';

const 띠숨김 = defineCase({
  tcId: 'BRMO-FN-NOTICE-010',
  name: '로그인 화면 공지 0건 · 점검 꺼짐 상태에서 로그인 화면 공지 띠 영역 대기 시 공지 띠가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 공지 0건 · 점검 꺼짐 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 띠생김 = defineCase({
  tcId: 'BRMO-FN-NOTICE-011',
  name: '로그인 화면 공지 0건에서 [QA] 공지 1건 올림 상태에서 공지를 다시 읽을 때까지 대기 시 공지 띠가 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 공지 0건에서 [QA] 공지 1건 올림 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 읽기실패 = defineCase({
  tcId: 'BRMO-FN-NOTICE-012',
  name: '로그인 화면 공지 띠 노출 · 공지 읽기 실패 상태에서 다음 공지 읽기까지 대기 시 공지 띠에 바로 전 공지가 그대로 노출된다',
  platforms: ['android'],
  precondition: ['로그인 화면 · 공지 띠 노출 · 공지 읽기 실패 상태'],
  techniques: ['동등 분할'],
  held: '보류 — 공지 읽기 요청을 실패시키는 길이 가이드에 없다',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-024',
  name: '공지와 점검이 없을 때 로그인 화면 띠가 숨는지 보고, 공지를 하나 올려 띠가 생기는 것을 본다',
  platforms: ['android'],
  precondition: ['로그인 화면'],
  cases: [띠숨김, 띠생김, 읽기실패],
});

test(procedure, async ({ game, admin }) => {
  const 화면 = new 로그인화면(game);

  await test.cleanup('[QA] 공지 지우기', async () => {
    await QA공지지우기(admin);
  });

  await test.step('로그인 화면 진입 후 공지 · 점검 비우기', async () => {
    await 메인메뉴로(game);
    await 로그인화면.기다리기(game);
    await QA공지지우기(admin);
    await 점검설정(admin, false);
  });

  await test.case(띠숨김, async () => {
    await test.step('로그인 화면 공지 띠 영역 대기', async () => {
      await QA공지지우기(admin);
      await verify('로그인 화면이 노출된다', await 화면.떴나(), true, {
        blocker: true,
      });
      await verify('운영 API 공지가 0건으로 조회된다', await 공지수(admin), 0, {
        blocker: true,
      });
      await verify('운영 API 점검이 꺼짐으로 조회된다', await 점검켜짐(admin), false, { blocker: true });
      const 숨음 = await game.waitFor(로그인화면.공지띠, { gone: true, timeoutMs: 70_000 }).then(
        () => true,
        () => false,
      );
      await verify('공지 띠가 노출되지 않는다', 숨음, true);
    });
  });

  await test.case(띠생김, async () => {
    await test.step('공지를 다시 읽을 때까지 대기', async () => {
      await QA공지지우기(admin);
      await verify('운영 API 공지가 0건으로 조회된다', await 공지수(admin), 0, {
        blocker: true,
      });
      await 공지올리기(admin, 공지제목, 'QA 본문');
      const 띠 = (await 화면.공지띠뜰때까지(공지제목, 90_000)) ?? '';
      await verify('공지 띠가 노출된다', 띠.includes(공지제목), true);
    });
  });

  await test.case(읽기실패, async () => {
    await test.step('다음 공지 읽기까지 대기', async () => {
      const 앞글 = (await 화면.공지띠뜰때까지(공지제목, 90_000)) ?? '';
      await verify('로그인 화면 공지 띠에 [QA] 공지가 노출된다', 앞글.includes(공지제목), true, { blocker: true });
      const 뒤글 = await 화면.공지띠바뀔때까지(앞글, 70_000);
      await verify('공지 띠에 바로 전 공지가 그대로 노출된다', 뒤글, 앞글);
    });
  });
});
