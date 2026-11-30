import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { 둘이판들어가기, 심긴수늘때까지, 폭탄쿨타임이찰때까지 } from './helpers/case-menu.helper.js';
import { 기절재기, 둘이끝읽기 } from './helpers/duo.helper.js';
import { 메인메뉴로, 지금장면, 판에들어가기 } from './helpers/flow.helper.js';
import { 심긴식물 } from './helpers/stage.helper.js';
import { 인원수선택창 } from './pages/player-count.page.js';

const 고양이기절 = defineCase({
  tcId: 'CGP-FN-661',
  name: '다른 고양이 쪽으로 폭탄을 던지면 그 고양이도 기절한다',
  platforms: ['windows'],
  precondition: ['둘이 하는 판이다'],
  held: '보류 — 둘째 고양이를 넣으려면 패드가 있어야 하는데 이 케이스는 패드 없이 도는 윈도우 케이스다 (해 본 것: 20261130004344989-둘이캐릭터선택으로.json · 패드 없이 2P 참가 1번 — Pad.L 거절)',
  params: null,
  expected: null,
});

const 고기떨굼 = defineCase({
  tcId: 'CGP-FN-662',
  name: '고양이가 폭탄에 기절하면 고기 일부를 떨어뜨린다',
  platforms: ['windows'],
  precondition: ['둘이 하는 판이다'],
  held: '보류 — 둘째 고양이를 넣으려면 패드가 있어야 하는데 이 케이스는 패드 없이 도는 윈도우 케이스다 (해 본 것: 20261130004344989-둘이캐릭터선택으로.json · 패드 없이 2P 참가 1번 — Pad.L 거절)',
  params: null,
  expected: null,
});

const 같은등수 = defineCase({
  tcId: 'CGP-FN-818',
  name: '두 고양이가 같은 총점으로 판을 끝내면 등수가 같다',
  platforms: ['windows'],
  precondition: ['둘이 하는 판에서 두 고양이의 총점이 같다'],
  held: '보류 — 둘째 고양이를 넣으려면 패드가 있어야 하는데 이 케이스는 패드 없이 도는 윈도우 케이스다 (해 본 것: 20261130004344989-둘이캐릭터선택으로.json · 패드 없이 2P 참가 1번 — Pad.L 거절)',
  params: null,
  expected: null,
});

const 패드A = defineCase({
  tcId: 'CGP-FN-819',
  name: 'switch 패드에서는 A 를 누르면 메뉴가 확인된다',
  platforms: ['windows'],
  precondition: ['switch 패드가 이어져 있다'],
  held: '보류 — 패드로 누르는 케이스인데 패드를 쓰는 케이스는 버튼 그림 케이스 하나로 정했다 (해 본 것: 20261130004344989-둘이캐릭터선택으로.json · 패드 없이 2P 참가 1번 — Pad.L 거절)',
  params: null,
  expected: null,
});

const 패드Y = defineCase({
  tcId: 'CGP-FN-820',
  name: 'switch 패드는 Y 를 두 번 누르면 식물이 심긴다',
  platforms: ['windows'],
  precondition: ['switch 패드가 이어져 있다'],
  held: '보류 — 패드로 누르는 케이스인데 패드를 쓰는 케이스는 버튼 그림 케이스 하나로 정했다 (해 본 것: 20261130004344989-둘이캐릭터선택으로.json · 패드 없이 2P 참가 1번 — Pad.L 거절)',
  params: null,
  expected: null,
});

const 패드R = defineCase({
  tcId: 'CGP-FN-821',
  name: 'switch 패드는 R 을 누르면 폭탄을 던진다',
  platforms: ['windows'],
  precondition: ['switch 패드가 이어져 있다'],
  held: '보류 — 패드로 누르는 케이스인데 패드를 쓰는 케이스는 버튼 그림 케이스 하나로 정했다 (해 본 것: 20261130004344989-둘이캐릭터선택으로.json · 패드 없이 2P 참가 1번 — Pad.L 거절)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-040',
  name: '패드와 둘이 하는 판 — 보류',
  platforms: ['windows'],
  precondition: ['게임을 켜 메인 메뉴에 있다'],
  cases: [고양이기절, 고기떨굼, 같은등수, 패드A, 패드Y, 패드R],
});

test(procedure, async ({ game }) => {
  await test.cleanup('판에서 나와 메인 메뉴로 돌아간다', async () => {
    await 메인메뉴로(game);
  });

  await test.case(고양이기절, async () => {
    await test.step('둘이 하는 판을 준비한다', async () => {
      await 메인메뉴로(game);
      await verify('둘이 하는 판이 열려 있다', await 둘이판들어가기(game), 'BossRoom3', { blocker: true });
    });
    await test.step('다른 고양이 쪽으로 폭탄을 던진다', async () => {
      const 값 = await 기절재기(game, 4, 5);
      await verify('다른 고양이 쪽으로 폭탄을 던지면 그 고양이도 기절한다', 값.재절2.기절봄, 'true');
    });
  });

  await test.case(고기떨굼, async () => {
    await test.step('고기를 가진 다른 고양이를 폭탄으로 기절시킨다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3') throw new Error('둘이 하는 판이 열려 있지 않습니다');
      const 값 = await 기절재기(game, 4, 5);
      await verify('고양이가 폭탄에 기절하면 고기 일부를 떨어뜨린다', 값.재절2.떨굼 >= 1, true);
    });
  });

  await test.case(같은등수, async () => {
    await test.step('두 고양이가 같은 점수로 판을 끝낸다', async () => {
      const 끝 = await 둘이끝읽기(game, 50);
      await verify('두 고양이가 같은 총점으로 판을 끝내면 등수가 같다', 끝.재등?.같음 ?? '읽지 못함', 'true');
    });
  });

  await test.case(패드A, async () => {
    await test.step('메인 메뉴에서 패드 A 를 누른다', async () => {
      await 메인메뉴로(game);
      await game.key('Pad.A');
      await verify('switch 패드에서는 A 를 누르면 메뉴가 확인된다', await new 인원수선택창(game).열릴때까지(10_000), true);
    });
  });

  await test.case(패드Y, async () => {
    await test.step('식물을 심을 판을 준비한다', async () => {
      await 메인메뉴로(game);
      await 판에들어가기(game);
    });
    await test.step('스테이지에서 패드 Y 를 두 번 누른다', async () => {
      const 앞 = (await 심긴식물(game)).length;
      await game.key('Pad.Y');
      await game.key('Pad.Y');
      await verify('switch 패드는 Y 를 두 번 누르면 식물이 심긴다', (await 심긴수늘때까지(game, 앞)) - 앞, 1);
    });
  });

  await test.case(패드R, async () => {
    await test.step('스테이지에서 패드 R 을 누른다', async () => {
      if ((await 지금장면(game)) !== 'BossRoom3') throw new Error('판이 열려 있지 않습니다');
      await game.key('Pad.R');
      await verify('switch 패드는 R 을 누르면 폭탄을 던진다', (await 폭탄쿨타임이찰때까지(game)) > 0, true);
    });
  });
});
