import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  고기,
  고기가줄때까지,
  고양이수,
  기절이켜질때까지,
  둘이첫맵에들어가기,
  둘이캐릭터선택에들어가기,
  바닥고기수,
  이P,
  이P식물칸열렸나,
  이P식물칸열릴때까지,
  이름표점색읽기,
  일P,
  일P기절풀릴때까지,
  일P를이P앞에세우기,
  쿨타임돌때까지,
  판이끝날때까지,
  폭탄쿨타임,
  폭탄쿨타임끝날때까지,
} from './helpers/duo-case.helper.js';
import { 지금장면 } from './helpers/flow.helper.js';
import { 결과창 } from './pages/result.page.js';

const 패드확인 = defineCase({
  tcId: 'CGP-FN-559',
  name: '2P 가 패드 A 를 누르면 2P 자리에 식물 칸 셋이 열린다',
  platforms: ['windows-switch'],
  precondition: ['키보드 1P 와 switch 패드 2P 가 참가해 캐릭터 선택 화면에 있다'],
  params: null,
  expected: null,
});

const 이름표색 = defineCase({
  tcId: 'CGP-FN-109',
  name: '1P 와 2P 의 이름표 그림과 미니맵 점 그림을 읽으면 1P 이름표와 1P 미니맵 점이 같은 색이다',
  platforms: ['windows-switch'],
  precondition: ['1P 와 2P 가 첫 맵 스테이지에 들어와 있다'],
  params: null,
  expected: null,
});

const 패드폭탄 = defineCase({
  tcId: 'CGP-FN-565',
  name: '2P 가 패드 R 을 누르면 2P 폭탄 쿨타임이 0 보다 커진다',
  platforms: ['windows-switch'],
  precondition: ['2P 폭탄 쿨타임이 0 이다'],
  params: null,
  expected: null,
});

const 고양이기절 = defineCase({
  tcId: 'CGP-FN-046',
  name: '2P 가 1P 쪽으로 패드 R 을 누르면 1P 고양이에 기절 효과가 켜진다',
  platforms: ['windows-switch'],
  precondition: ['1P 고양이가 2P 고양이 앞 4칸에 서 있다'],
  params: null,
  expected: null,
});

const 기절고기 = defineCase({
  tcId: 'CGP-FN-049',
  name: '2P 가 고기를 가진 1P 쪽으로 패드 R 을 다시 누르면 1P 고기 일부가 바닥 고기로 떨어진다',
  platforms: ['windows-switch'],
  precondition: ['고기를 가진 1P 고양이가 2P 고양이 앞 4칸에 서 있다'],
  params: null,
  expected: null,
});

const 같은총점 = defineCase({
  tcId: 'CGP-FN-556',
  name: '판이 끝난 뒤 두 고양이의 총점과 등수를 읽으면 총점이 같은 1P 와 2P 의 등수가 같다',
  platforms: ['windows-switch'],
  precondition: ['1P 와 2P 가 악마를 처치하지 않은 채 판이 끝났다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-046',
  name: '둘이 하는 판 — 패드 확인 · 이름표 색 · 폭탄 · 같은 총점',
  platforms: ['windows-switch'],
  precondition: ['키보드 1P 와 switch 패드 2P 가 같이 한다'],
  cases: [패드확인, 이름표색, 패드폭탄, 고양이기절, 기절고기, 같은총점],
});

test(procedure, async ({ game }) => {
  await test.case(패드확인, async () => {
    await test.step('키보드 1P 와 switch 패드 2P 가 참가해 캐릭터 선택으로 간다', async () => {
      await 둘이캐릭터선택에들어가기(game);
      await verify('2P 식물 칸이 아직 닫혀 있다', await 이P식물칸열렸나(game), false, { blocker: true });
    });
    await test.step('2P 가 패드 A 를 누른다', async () => {
      await game.key('Pad.A');
      await verify('2P 자리에 식물 칸 셋이 열린다', await 이P식물칸열릴때까지(game), true);
    });
  });

  await test.case(이름표색, async () => {
    let 색 = { 일P이름표: '', 일P점: '', 이P이름표: '', 이P점: '' };
    await test.step('1P 와 2P 가 식물을 고르고 첫 맵에 들어간다', async () => {
      await 둘이첫맵에들어가기(game);
      await verify('첫 맵에 고양이 둘이 있다', (await 지금장면(game)) === 'BossRoom3' && (await 고양이수(game)) === 2, true, { blocker: true });
    });
    await test.step('1P 와 2P 의 이름표 그림과 미니맵 점 그림을 읽는다', async () => {
      색 = await 이름표점색읽기(game);
    });
    await test.step('이름표와 미니맵 점 색을 비교한다', async () => {
      await verify('1P 이름표와 1P 미니맵 점이 같은 색이다', 색.일P점, 색.일P이름표);
      await verify('2P 이름표와 2P 미니맵 점이 같은 색이다', 색.이P점, 색.이P이름표);
    });
  });

  await test.case(패드폭탄, async () => {
    await test.step('2P 폭탄 쿨타임이 0 이 될 때까지 기다린다', async () => {
      await 폭탄쿨타임끝날때까지(game, 이P);
      await verify('2P 폭탄 쿨타임이 0 이다', (await 폭탄쿨타임(game, 이P)) <= 0, true, { blocker: true });
    });
    await test.step('2P 가 패드 R 을 누른다', async () => {
      await game.key('Pad.R');
      await verify('2P 폭탄 쿨타임이 0 보다 커진다', (await 쿨타임돌때까지(game, 이P)) > 0, true);
    });
  });

  await test.case(고양이기절, async () => {
    await test.step('1P 고양이를 2P 고양이 앞 4칸에 세운다', async () => {
      await 일P기절풀릴때까지(game);
      await 일P를이P앞에세우기(game);
      await 폭탄쿨타임끝날때까지(game, 이P);
    });
    await test.step('2P 가 1P 쪽으로 패드 R 을 누른다', async () => {
      await game.key('Pad.R');
      await verify('1P 고양이에 기절 효과가 켜진다', await 기절이켜질때까지(game), true);
    });
  });

  await test.case(기절고기, async () => {
    let 고기앞 = NaN;
    let 바닥앞 = NaN;
    await test.step('고기를 가진 1P 고양이를 다시 2P 고양이 앞 4칸에 세운다', async () => {
      await 일P기절풀릴때까지(game);
      await 일P를이P앞에세우기(game);
      await 폭탄쿨타임끝날때까지(game, 이P);
      고기앞 = await 고기(game, 일P);
      바닥앞 = await 바닥고기수(game);
      if (!(고기앞 > 0)) throw new Error(`1P 고기가 ${고기앞} 이라 떨어뜨릴 고기가 없습니다`);
    });
    await test.step('2P 가 고기를 가진 1P 쪽으로 패드 R 을 다시 누른다', async () => {
      await game.key('Pad.R');
      const 고기뒤 = await 고기가줄때까지(game, 일P, 고기앞);
      const 바닥뒤 = await 바닥고기수(game);
      const 줄었다 = await verify('1P 고기가 기절 전보다 줄어든다', 고기뒤 < 고기앞, true);
      const 남았다 = await verify('1P 고기가 다 떨어지지 않고 남는다', 고기뒤 > 0, true);
      const 떨어졌다 = await verify('바닥 고기가 늘어난다', 바닥뒤 > 바닥앞, true);
      await verify('1P 고기 일부가 바닥 고기로 떨어진다', 줄었다 && 남았다 && 떨어졌다, true);
    });
  });

  await test.case(같은총점, async () => {
    const 결과 = new 결과창(game);
    let 점수: string[] = [];
    let 등수: string[] = [];
    await test.step('아무도 악마를 처치하지 않은 채 판이 끝나기를 기다린다', async () => {
      if (!(await 판이끝날때까지(game, 100_000))) throw new Error('100초 안에 판이 끝나 끝 연출이 뜨지 않았습니다');
    });
    await test.step('판이 끝난 뒤 두 고양이의 총점과 등수를 읽는다', async () => {
      점수 = await 결과.끝연출점수들();
      등수 = await 결과.끝연출등수들();
      if (점수.length !== 2 || 점수[0] !== 점수[1]) throw new Error(`두 고양이 총점이 같지 않아 같은 총점 조건이 안 됐습니다 (총점 ${점수.join(' · ')})`);
      await verify('총점이 같은 1P 와 2P 의 등수가 같다', 등수[1], 등수[0]);
    });
  });
});
