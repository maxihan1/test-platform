import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다시판에들어가기, 된때, 일시정지열어두기, 판시간변화초 } from './helpers/case-stage.helper.js';
import { 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { 일시정지가이드창 } from './pages/pause-guide.page.js';
import { 스테이지화면 } from './pages/stage.page.js';

const 일시정지버튼 = defineCase({
  tcId: 'CGP-FN-726',
  name: '스테이지에서 Esc 를 누르면 일시정지 창에 「돌아가기」 · 「게임 가이드」 · 「환경설정」 · 「로비」 · 「메인메뉴」 버튼이 보인다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 열려 있다'],
  params: null,
  expected: z.object({
    버튼들: z.string().describe('일시정지 창 버튼').default('돌아가기 · 게임 가이드 · 환경설정 · 로비 · 메인메뉴'),
  }),
});

const 시간멈춤 = defineCase({
  tcId: 'CGP-FN-778',
  name: '일시정지 창을 띄워 두면 그동안 판 시간이 멈춘다',
  platforms: ['windows'],
  precondition: ['스테이지 일시정지 창이 떠 있다'],
  params: null,
  expected: z.object({
    변한시간: z.number().describe('일시정지 창이 뜬 동안 판 시간이 변한 초').default(0),
  }),
});

const 버튼반응 = defineCase({
  tcId: 'CGP-FN-736',
  name: '스테이지 일시정지 창에서 「돌아가기」를 누르면 창이 닫히고 스테이지가 이어진다',
  platforms: ['windows'],
  precondition: ['스테이지 일시정지 창이 떠 있다'],
  params: null,
  expected: z.object({
    캐릭터선택: z.string().describe('「로비」 뒤 장면 이름').default('CharSelectLocal'),
    메인메뉴: z.string().describe('「메인메뉴」 뒤 장면 이름').default('MainMenu'),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-013',
  name: '스테이지 일시정지 창',
  platforms: ['windows'],
  precondition: [],
  cases: [일시정지버튼, 시간멈춤, 버튼반응],
});

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(일시정지버튼, async ({ expected }) => {
    await test.step('첫 맵 스테이지를 연다', async () => {
      await 다시판에들어가기(game);
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('스테이지에서 Esc 를 친다', async () => {
      const 글 = await 판.일시정지열기().then((창) => 창.보이는단추글들().then((글들) => 글들.join(' · ')), () => '');
      await verify('스테이지에서 Esc 를 누르면 일시정지 창에 「돌아가기」 · 「게임 가이드」 · 「환경설정」 · 「로비」 · 「메인메뉴」 버튼이 보인다', 글, expected.버튼들);
    });
  });

  await test.case(시간멈춤, async ({ expected }) => {
    await test.step('일시정지 창이 떠 있는지 확인하고 닫혔으면 연다', async () => {
      await 일시정지열어두기(game);
    });
    await test.step('일시정지 창이 뜬 채로 판 시간을 잰다', async () => {
      const 변화 = await 판시간변화초(game, 3);
      await verify('일시정지 창을 띄워 두면 그동안 판 시간이 멈춘다', Math.round(변화 * 10) / 10, expected.변한시간);
    });
  });

  await test.case(버튼반응, async ({ expected }) => {
    await test.step('「돌아가기」를 누를 일시정지 창을 준비한다', async () => {
      await 일시정지열어두기(game);
    });
    await test.step('스테이지 일시정지 창에서 「돌아가기」를 누른다', async () => {
      const 창 = await 일시정지열어두기(game);
      await 창.누르기('돌아가기');
      const 닫힘 = await 창.닫혔나(5_000);
      const 변화 = await 판시간변화초(game, 1.5);
      await verify('스테이지 일시정지 창에서 「돌아가기」를 누르면 창이 닫히고 스테이지가 이어진다', Number.isNaN(변화) ? 닫힘 : 닫힘 && 변화 > 0, true);
    });
    await test.step('「게임 가이드」를 누를 일시정지 창을 준비한다', async () => {
      await 일시정지열어두기(game);
    });
    await test.step('스테이지 일시정지 창에서 「게임 가이드」를 누른다', async () => {
      const 가이드 = await (await 일시정지열어두기(game)).게임가이드열기().then(() => true, () => false);
      await verify('스테이지 일시정지 창 대신 게임 가이드 창이 뜬다', 가이드, true);
      await new 일시정지가이드창(game).닫기().catch(() => undefined);
    });
    await test.step('「환경설정」을 누를 일시정지 창을 준비한다', async () => {
      await 일시정지열어두기(game);
    });
    await test.step('스테이지 일시정지 창에서 「환경설정」을 누른다', async () => {
      const 환경설정 = await (await 일시정지열어두기(game)).환경설정열기().then((창) => 창, () => undefined);
      await verify('스테이지 일시정지 창 대신 「환경설정」 창이 뜬다', 환경설정 !== undefined && (await 환경설정.떴나(2_000)), true);
      await 환경설정?.닫기().catch(() => undefined);
    });
    await test.step('「로비」를 누를 일시정지 창을 준비한다', async () => {
      await 일시정지열어두기(game);
    });
    await test.step('스테이지 일시정지 창에서 「로비」를 누른다', async () => {
      await (await 일시정지열어두기(game)).누르기('로비');
      await 된때(async () => (await 지금장면(game)) === expected.캐릭터선택, 30);
      await verify('스테이지에서 캐릭터 선택으로 간다', await 지금장면(game).catch(() => ''), expected.캐릭터선택);
    });
    await test.step('「메인메뉴」를 누를 첫 맵 스테이지와 일시정지 창을 준비한다', async () => {
      await 판에들어가기(game);
      await 일시정지열어두기(game);
    });
    await test.step('스테이지 일시정지 창에서 「메인메뉴」를 누른다', async () => {
      await (await 일시정지열어두기(game)).누르기('메인메뉴');
      await 된때(async () => (await 지금장면(game)) === expected.메인메뉴, 30);
      await verify('스테이지에서 메인 메뉴로 간다', await 지금장면(game).catch(() => ''), expected.메인메뉴);
    });
  });
});
