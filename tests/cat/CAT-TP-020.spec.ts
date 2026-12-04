import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import {
  던질거리에악마가올때까지,
  보스가나올때까지,
  보스마법까지기다리기,
  보스5칸앞으로가기,
  보스이름,
  식물키우기,
  자리에심기,
  종류식물,
  폭탄던져기절보기,
  폭탄쿨이풀릴때까지,
} from './helpers/combat.helper.js';
import { 눈사람보스나올때까지, 눈사람웨이브넘기기 } from './helpers/observe.helper.js';
import { 캐릭터, 판들어가기 } from './helpers/select.helper.js';
import { 결과창 } from './pages/ending.page.js';
import { 무적켜기 } from './helpers/game-call.helper.js';

const 보스기절없음 = defineCase({
  tcId: 'CAT-FN-CHAR-009',
  name: '소심한 눈사람 판 보스 쪽으로 Q 키 입력 시 보스가 기절 상태로 변경되지 않는다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 보스 웨이브 · 보스 5칸 앞'],
  params: null,
  expected: null,
});

const 보스마법 = defineCase({
  tcId: 'CAT-FN-PLANT-042',
  name: '소심한 눈사람 판 보스 마법까지 대기 시 마법을 맞은 식물이 기절 상태로 변경된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 보스 웨이브 · 불 꽃 1개'],
  params: null,
  expected: null,
});

const 보스점수 = defineCase({
  tcId: 'CAT-FN-STAGE-006',
  name: '소심한 눈사람 판 보스 처치 후 결과 창 진입 시 보스 칸 점수가 10 으로 표시된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 보스 웨이브'],
  held: '보류 — 보스 · 중간 보스를 플레이로 처치해 결과 창 점수를 볼 길이 없음. 소심한 눈사람에서 웨이브를 넘겨도 보스가 스테이지에 안 나왔고 앞 실행에서는 보스 체력 1500 에 근접 피해 20 안팎이었음 (해 본 것: `20261204044540799-보스처치해보기.json` · 남은 적 삭제(ClearLiveMonsters)와 넘기기 7번 뒤 보스 검색 1번(보스 없음 — 삭제가 보스까지 삭제했을 수 있음) · `20261204044653451-보스처치해보기.json` · 넘기기만 6번(웨이브 번호 0 → 7) 뒤 보스 검색 1번(보스 없음) · 다른 칸: 해당 없음(점수는 결과 창 칸이고 처치가 있어야 생김) · 행동 뒤 결과: 보스가 안 나와 공격하지 못함 · 같은 순간 계산: 해당 없음(처치 뒤 점수 하나라 같이 읽을 값이 없음) · 다른 장면: 중간 보스는 가을 밤의 허수아비(B2_MiddleBoss_Wave4) · 고양이 마을(B1_MiddleBoss) 풀에만 있고 플레이로 처치할 길이 없는 것은 같음)',
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-020',
  name: '소심한 눈사람 보스 웨이브로 넘겨 보스에 폭탄을 던지고 보스 마법을 본다',
  platforms: ['windows'],
  precondition: [],
  cases: [보스마법, 보스기절없음, 보스점수],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵: '소심한 눈사람' });
  });

  await test.case(보스마법, async () => {
    let 식물: string | null = null;
    await test.step('불 꽃 심고 보스 웨이브까지 넘기기', async () => {
      await 무적켜기(game);
      await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [300]);
      await 자리에심기(game, 13, 30, 'RedFlower');
      await 식물키우기(game, 'RedFlower', 5);
      await 눈사람웨이브넘기기(game, 4);
      await verify('보스 웨이브에 보스가 노출된다', (await 눈사람보스나올때까지(game)) !== null, true, { blocker: true });
      식물 = (await 종류식물(game, 'RedFlower'))?.주소 ?? null;
      await verify('불 꽃이 1개 표시된다', 식물 !== null, true, { blocker: true });
    });
    await test.step('보스 마법까지 대기', async () => {
      await verify('마법을 맞은 식물이 기절 상태로 변경된다', 식물 !== null && (await 보스마법까지기다리기(game, 식물, 90)), true);
    });
  });

  await test.case(보스기절없음, async () => {
    let 보스: string | null = null;
    await test.step('보스 웨이브까지 넘기기', async () => {
      await verify('보스 웨이브에 보스가 노출된다', (await 보스가나올때까지(game, 30)) !== null, true, { blocker: true });
    });
    await test.step('보스 5칸 앞 대기', async () => {
      await 보스5칸앞으로가기(game);
      await verify('폭탄 쿨타임이 0 으로 표시된다', await 폭탄쿨이풀릴때까지(game), true, { blocker: true });
      for (let i = 0; i < 6 && 보스 === null; i++) {
        await 보스5칸앞으로가기(game);
        보스 = await 던질거리에악마가올때까지(game, 5, 15, 보스이름);
      }
      await verify('보스가 5칸 앞에 노출된다', 보스 !== null, true, { blocker: true });
    });
    await test.step('보스 쪽으로 Q 키 입력', async () => {
      await verify('보스가 기절 상태로 변경되지 않는다', 보스 !== null && (await 폭탄던져기절보기(game, 보스)), false);
    });
  });

  await test.case(보스점수, async () => {
    await test.step('보스 처치 후 결과 창 진입', async () => {
      await verify('보스 웨이브에 보스가 노출된다', (await 보스가나올때까지(game, 30)) !== null, true, { blocker: true });
      const 결과 = await 결과창.지금(game);
      await verify('보스 칸 점수가 10 으로 표시된다', await 결과.내줄값('보스'), '10');
    });
    await test.step('중간 보스 처치 후 결과 창 진입', async () => {
      const 결과 = await 결과창.지금(game);
      await verify('중간 보스 칸 점수가 5 로 표시된다', await 결과.내줄값('중간 보스'), '5');
    });
  });
});
