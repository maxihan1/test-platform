// fun QA 싱크 측정용 CAT 빠른 손동작 ③ 판 함수 — 따라가기가 부르는 판손(상태 · 설치물 · 떨어진 · 적 · 걷기 · 놓기 · 키우기 · 먹이 · 줍기 · 공격 · 아이템)과 측정용 들어가기
import { 고양이, 쉬기, 위치, 장면이름 } from '../../tests/cat/helpers/move.helper.js';
import { 악마주소들 } from '../../tests/cat/helpers/observe.helper.js';
import { 고기수 } from '../../tests/cat/helpers/plant.helper.js';
import type { GameDriver } from '@platform/kit';
import { type 점, 세계수, 출현기, 고기찾기, 방향, 수, 거리, 판인가, 결과읽기, 판열기, 웨이브수, 식물들, 자리들, 카드닫기, 카드열기, 팔방, 기력갱신, 키맞추기, 멈춤, 심기기록, 근접기록, 이동, 손상태, 식물최대체력 } from './fast-move.helper.js';
import { 받침대, 미리보기거리재기, 빠른미리보기, 다가가기, 가까운식물, 식물에닿기, 멈춰서기, 동작없음, C로먹이기 } from './fast-plant.helper.js';

export const 캐릭터번호표 = { 루미: 0, 보보: 1, 캣피: 2 } as const;

// 걷기에서 방향키를 뗀 뒤 더 미끄러진 거리 — 다음 걷기는 이만큼 일찍 뗀다(고양이마다 따로 실행되는 프로세스라 하나로 충분)
let 미끄럼 = 0;

export async function 판손(game: GameDriver, 맵: string, 새판 = true, 캐릭터번호 = 0, 식물 = ['아기별꽃', '불 꽃', '눈 버섯']) {
  if (새판 || !(await 판인가(game))) await 판열기(game, 맵, 캐릭터번호, 식물);
  if (!(await 판인가(game))) return { 못들어감: `${맵} 판 장면이 아니다 (장면 ${await 장면이름(game)})` };
  const 손 = {
    상태: async () => {
      const 지킬것 = await 수(game, 세계수, 'Lumikantle.LumikantleHP.Value');
      if (!Number.isFinite(지킬것)) return { 판안: false, 웨이브: 0, 웨이브중: false, 지킬것: 0, 재화: 0, 자리: [0, 0] as 점 };
      const 남은적 = await 수(game, 출현기, 'MonsterSpawner.MonsterNumber.Value');
      const 볼때 = 지킬것 <= 0 || !(남은적 > 0);
      const 결과 = 볼때 ? await 결과읽기(game) : '';
      const 출현중 = 볼때 ? String(await game.get(출현기, 'MonsterSpawner.IsOnSpawning').catch(() => 'false')).toLowerCase() === 'true' : true;
      // 마지막 웨이브 적이 한 번 나온 뒤 다 잡고 세계수가 남은 채 8초면 이김 — 이기면 결과 글보다 받침대 세리머니가 먼저 뜬다(EndingUI.BeginEnding). 적이 나온 뒤만 보는 것은 웨이브 글이 쉬는 시간에 먼저 넘어가도 보스 전에 이김이 안 되게
      const 웨이브 = await 웨이브수(game);
      if (손상태.웨이브전체 > 0 && 웨이브 >= 손상태.웨이브전체 && (남은적 > 0 || 출현중)) 손상태.마지막적봄 = true;
      const 다잡음 = 결과 === '' && 지킬것 > 0 && 남은적 <= 0 && !출현중 && 손상태.마지막적봄;
      if ((손상태.다잡은때 = 다잡음 ? 손상태.다잡은때 || Date.now() : 0) > 0 && Date.now() - 손상태.다잡은때 >= 8000) return { 끝: '이김' as const, 웨이브, 웨이브중: false, 남은적, 지킬것, 재화: await 고기수(game), 자리: await 위치(game), 판안: true };
      const 끝남 = 결과 === '' && (지킬것 <= 0 || (남은적 <= 0 && !출현중 && (await game.find(받침대).catch(() => null)) !== null));
      if (끝남) {
        // 웨이브 사이 받침대만 넘긴다 — 세계수가 다한 뒤 누르면 곧 뜰 결과 화면을 넘겨 짐을 못 읽는다
        if (지킬것 > 0 && Date.now() - 손상태.넘김때 > 2500) { await game.key('Return'); 손상태.넘김때 = Date.now(); }
        return { 판안: false, 웨이브, 웨이브중: false, 지킬것, 재화: await 고기수(game), 자리: await 위치(game) };
      }
      return {
        끝: 결과.includes('승') ? ('이김' as const) : 결과.includes('패') ? ('짐' as const) : undefined,
        웨이브,
        웨이브중: 출현중 || 남은적 > 0,
        남은적,
        지킬것,
        재화: await 고기수(game),
        자리: await 위치(game),
        판안: true,
      };
    },
    설치물: async () => (await 식물들(game)).map((p) => ({ 종류: p.종류, 레벨: p.레벨, 자리: p.자리, 유지: p.레벨 >= 5 ? undefined : p.유지 })),
    떨어진: async () => 자리들(game, ((await game.findAll(고기찾기).catch(() => [])) as { path: string }[]).map((x) => x.path)),
    // 죽은 적도 풀에 남아 목록에 나온다 — 체력이 남은 적만 돌려준다
    적: async () => {
      const 산: string[] = [];
      for (const 주소 of await 악마주소들(game)) if ((await 수(game, 주소, 'MonsterNetworkHP.HP.Value')) > 0) 산.push(주소);
      return 자리들(game, 산);
    },
    걷기: async (자리: 점) => {
      await 카드닫기(game);
      // 도착하면 방향키를 뗀다 — 달리던 채로 두면 관성으로 1.5 쯤 지나쳐 따라가기의 도착 확인에 걸린다(12-10 실제 플레이)
      // 지난번 미끄러진 만큼 일찍 뗀다 — 패드 스틱은 떼는 요청이 늦게 닿아 뗀 뒤 1.6 쯤 더 갔다. 다시 걸어도 같은 만큼 지나쳐 세 번 다 못 닿았다(FQS-F4-03 4인 2회 · 회마다 6~11건)
      // 일찍 떼는 거리는 1.5(따라가기 닿음거리)까지만 — 덜 미끄러진 걸음이 먼 데서 닿았다고 하지 않게
      const 한걸음 = async (한도ms: number, 가까이: number): Promise<{ 닿: boolean; 미끄러짐: number }> => {
        const 닿 = await 이동(game, 자리, 가까이, 한도ms, 1.5);
        const 뗀곳 = await 위치(game);
        await 키맞추기(game, []);
        await 쉬기(300);
        return { 닿, 미끄러짐: 거리(뗀곳, await 위치(game)) };
      };
      const 첫 = await 한걸음(8000, Math.min(1.5, Math.max(0.6, 미끄럼)));
      if (첫.닿) 미끄럼 = 첫.미끄러짐;
      let 닿음 = 첫.닿;
      // 그래도 1.2 넘게 떨어졌으면 짧게 다시 걷는다. 다시 걷기는 0.6 안까지 가고 미끄럼을 다시 재지 않는다(짧은 걸음은 덜 미끄러진다)
      for (let 번 = 0; 닿음 && 번 < 2 && 거리(await 위치(game), 자리) > 1.2; 번++) 닿음 = (await 한걸음(3000, 0.6)).닿;
      손상태.움직임중 = false;
      return 닿음;
    },
    놓기: async (종류: string, 자리: 점, 까지 = Date.now() + 8000): Promise<점 | boolean | { 왜: string }> => {
      await 멈춤(game);
      let 고기앞 = await 고기수(game);
      const 떨어짐 = await 미리보기거리재기(game, 종류);
      await 카드닫기(game);
      const 시작 = Date.now();
      const 빠른 = await 빠른미리보기(game, 종류, 자리, 떨어짐, 까지);
      let 보정: 점 = [0, 0];
      let 미: string | null = 빠른?.미 ?? null;
      let 놓일: 점 = 빠른?.놓일 ?? 자리;
      let 틀린거리 = 빠른?.틀린거리 ?? 0;
      // 빠른 방법이 시간 상한(5초)을 다 쓰고 실패하면 예전 방법을 한 번도 못 해 봤다. 심기 실패 18번 중 8번이 이것이었고, 안 된 자리는 판 끝까지 빠져 거점 앞이 빈다(12-23 082338 1웨이브 패배).
      // 예전 방법은 한 번 맞추는 데 3 ~ 4초라 5초를 더 준다
      const 마감 = 까지 + 5000;
      for (let 번 = 0; 빠른 === null && 번 < 3; 번++) {
        if (Date.now() > 마감) { await 카드닫기(game); return { 왜: `마감 지남 · 미리보기 맞추기 ${번}번째 · 어긋남 ${틀린거리.toFixed(2)}` }; }
        const 키 = await 다가가기(game, [자리[0] + 보정[0], 자리[1] + 보정[1]], 떨어짐, 0.4);
        if (키 === null) return { 왜: `다가가기 못 함 · 고양이 ${(await 위치(game)).map((v) => v.toFixed(1)).join(',')}` };
        미 = await 카드열기(game, 종류);
        if (미 === null) return { 왜: `카드 못 엶 · 종류 ${종류}` };
        놓일 = await 위치(game, 미);
        for (let 톡 = 0; 톡 < 8 && Date.now() < 마감; 톡++) {
          const 앞으로 = (자리[0] - 놓일[0]) * 방향[키][0] + (자리[1] - 놓일[1]) * 방향[키][1];
          if (앞으로 < 0.12) break;
          await game.key(키, { duration: Math.min(0.12, Math.max(0.03, 앞으로 / 5)) });
          await 쉬기(100);
          놓일 = await 위치(game, 미);
        }
        const 틀림: 점 = [자리[0] - 놓일[0], 자리[1] - 놓일[1]];
        틀린거리 = Math.hypot(틀림[0], 틀림[1]);
        if (틀린거리 <= 0.45) break;
        if (번 === 2) { await 카드닫기(game); return { 왜: `미리보기가 받은 자리에서 ${틀린거리.toFixed(2)} 어긋남` }; }
        보정 = [보정[0] + 틀림[0], 보정[1] + 틀림[1]];
        await 카드닫기(game);
      }
      if (미 === null) return { 왜: '미리보기 없음' };
      const 판정 = String(await game.get(미, 'PlantPreview.IsPlantable').catch(() => 'false')).toLowerCase();
      if (판정 !== 'true') {
        const 칸들 = ['IsPositionFree', 'IsArroundLumikantle', 'HasEnoughMeat'];
        const 값들: string[] = [];
        for (const 칸 of 칸들) 값들.push(`${칸}=${String(await game.get(미, `PlantPreview.${칸}`).catch(() => '?'))}`);
        await 카드닫기(game);
        return { 왜: `심을 수 없음 표시 · ${값들.join(' · ')} · 고기 ${고기앞}` };
      }
      const 맞춘초 = (Date.now() - 시작) / 1000;
      // 걸어오며 고기를 주웠을 수 있다 — 누르기 바로 전 고기와 비교해야 심어서 줄었는지 안다
      고기앞 = await 고기수(game);
      await game.key('X');
      for (let i = 0; i < 25; i++) {
        if ((await 고기수(game)) < 고기앞) {
          const 심은초 = (Date.now() - 시작) / 1000;
          await 카드닫기(game);
          심기기록.push({ 방식: 빠른 === null ? '예전' : '빠른', 걷기초: 빠른?.걷기초, 카드초: 빠른?.카드초, 맞춘초, 심은초, 총초: (Date.now() - 시작) / 1000, 어긋남: Math.round(틀린거리 * 100) / 100 });
          // 식물 목록을 다시 훑지 않는다(식물마다 읽기 셋) — 심긴 자리는 누를 때 미리보기 자리다
          return 놓일;
        }
        await 쉬기(80);
      }
      await 카드닫기(game);
      return { 왜: `키를 눌러도 고기가 안 줆 · 고기 ${고기앞}` };
    },
    키우기: async (종류: string, 자리: 점) => {
      await 멈춤(game);
      const 식물 = await 가까운식물(game, 종류, 자리);
      if (식물 === undefined) return { 왜: `${종류} 식물이 없음` };
      if (식물.레벨 >= 5) return { 왜: '이미 레벨 5' };
      if (!(await 식물에닿기(game, 식물))) return { 왜: '식물에 못 닿음' };
      // C 하나가 먹이와 키우기를 같이 맡는다 — 식물 체력이 80% 아래면 먹이(80% 까지), 이상이면 키우기다(PlantStatus.NeedsHealFirst).
      // 먹이로 시작했으면 80% 를 넘겨 게임이 동작을 끝낸 뒤 떼고 다시 눌러야 키우기가 된다. 레벨이 오를 때까지 되풀이한다
      const 끝 = Date.now() + 8000;
      let 올랐다 = false;
      let 누름 = 0;
      while (Date.now() < 끝 && !올랐다 && (await 고기수(game)) > 0) {
        await 멈춰서기(game);
        await game.keyDown('C');
        누름 += 1;
        const 누른 = Date.now();
        try {
          while (Date.now() < 끝) {
            const 지금 = await 가까운식물(game, 종류, 식물.자리);
            if (지금 !== undefined && 지금.레벨 > 식물.레벨) { 올랐다 = true; break; }
            if ((await 고기수(game)) <= 0) break;
            if (Date.now() - 누른 > 손상태.먹이누름ms && (await 동작없음(game))) break;
            await 쉬기(100);
          }
        } finally {
          await game.keyUp('C');
        }
        await 쉬기(100);
      }
      // 마지막 고기로 레벨이 차면 고기가 0 이 되는 순간 반복을 나와 오른 레벨을 못 본다(F4-01 표본 · "C 1번 · 고기 0" 이 몇 초 뒤 올라 있었다). 1.5초 더 본다
      for (const 끝2 = Date.now() + 1500; !올랐다 && Date.now() < 끝2; await 쉬기(100)) {
        const 지금 = await 가까운식물(game, 종류, 식물.자리);
        if (지금 !== undefined && 지금.레벨 > 식물.레벨) 올랐다 = true;
      }
      if (!올랐다) return { 왜: `레벨이 안 오름 · C ${누름}번 · 고기 ${await 고기수(game)}` };
      return true;
    },
    먹이: async (종류: string, 자리: 점) => {
      await 멈춤(game);
      const 식물 = await 가까운식물(game, 종류, 자리);
      if (식물 === undefined) return { 왜: `${종류} 식물이 없음` };
      if (!(await 식물에닿기(game, 식물))) return { 왜: '식물에 못 닿음' };
      const 앞 = await 수(game, 식물.주소, 'PlantStatus.CurHP.Value');
      // 80% 이상이면 C 가 키우기가 돼 고기가 키우기로 들어간다 — 먹일 것이 없다(PlantStatus.NeedsHealFirst)
      if (앞 >= 식물최대체력 * 0.8) return true;
      await C로먹이기(game, async () => (await 수(game, 식물.주소, 'PlantStatus.CurHP.Value')) >= 식물최대체력 * 0.8, 3000);
      return (await 수(game, 식물.주소, 'PlantStatus.CurHP.Value')) > 앞 ? true : { 왜: `유지가 안 오름 · 고기 ${await 고기수(game)}` };
    },
    // 근접 — 적을 바라보고 친다. 판정은 몸 앞 1.7 이 중심인 반경 2 구 안의 적 전부(PlayerMeleeAttackAction.PerformAttack)라 몸이 적을 봐야 한다.
    // 이 게임은 캐릭터가 실제로 움직일 때만 몸이 돈다 — 적에 막혀 서 있으면 방향키 · 오른쪽 스틱(Look)으로도 안 돈다(12-11 측정 16번 · 16번 헛침).
    // 판정이 정면 3.7 까지 닿으니 붙지 않는다 — 적 쪽으로 걷다 2.4 안에 들면 걷는 채로 Z. 붙으면(1.2 안) 적과 세계수 사이에 끼어 아무 데로도 못 움직였다(12-11).
    // 1.2 안이거나 제자리면 뒤 · 왼쪽 · 오른쪽 순서로 0.3초씩 빠져나갈 길을 찾은 뒤 0.2초 들어가며 친다
    공격: async (자리: 점): Promise<boolean | { 왜: string }> => {
      await 카드닫기(game);
      await 멈춤(game);
      // 둘레 적 — 목록은 처음 한 번만 읽고 받은 자리에서 가까운 6마리만 본다(마리마다 읽기 둘)
      const 둘레: { 주소: string; d: number }[] = [];
      for (const 주소 of await 악마주소들(game)) {
        if (!((await 수(game, 주소, 'MonsterNetworkHP.HP.Value')) > 0)) continue;
        const p = await 위치(game, 주소).catch(() => null);
        if (p !== null && 거리(p, 자리) < 8) 둘레.push({ 주소, d: 거리(p, 자리) });
      }
      if (둘레.length === 0) return { 왜: '받은 자리 8 안에 산 적 없음' };
      const 후보 = 둘레.sort((a, b) => a.d - b.d).slice(0, 6).map((x) => x.주소);
      const 시작 = Date.now();
      const 끝 = 시작 + 3500;
      let 휘두름 = 0;
      let 마지막 = '';
      let 앞나: 점 | null = null;
      try {
        while (Date.now() < 끝 && 휘두름 < 3) {
          const 산: { 주소: string; p: 점; hp: number }[] = [];
          for (const 주소 of 후보) {
            const hp = await 수(game, 주소, 'MonsterNetworkHP.HP.Value');
            if (!(hp > 0)) continue;
            const p = await 위치(game, 주소).catch(() => null);
            if (p !== null) 산.push({ 주소, p, hp });
          }
          if (산.length === 0) return 휘두름 > 0 ? true : { 왜: '치기 전에 둘레 적이 다 죽음' };
          const 나 = await 위치(game);
          const 가까운 = 산.reduce((a, b) => (거리(a.p, 나) <= 거리(b.p, 나) ? a : b));
          const d = 거리(가까운.p, 나);
          const 쪽 = 팔방(가까운.p[0] - 나[0], 가까운.p[1] - 나[1]);
          const 다가가는중 = 앞나 !== null && 거리(나, 앞나) > 0.1 && 거리(가까운.p, 나) < 거리(가까운.p, 앞나);
          앞나 = 나;
          if (d > 2.4) {
            await 키맞추기(game, 쪽);
            기력갱신();
            손상태.움직임중 = true;
            // 적이 세계수 쪽으로 멀어지면 걷기로는 못 따라잡는다 — 5 넘게 떨어졌을 때만 달린다
            if (!손상태.달림 && d > 5 && 손상태.기력 >= 1) { await game.keyDown('Space'); 손상태.달림 = true; }
            else if (손상태.달림 && (d <= 5 || 손상태.기력 <= 0.1)) { await game.keyUp('Space'); 손상태.달림 = false; }
            continue;
          }
          if (손상태.달림) { await game.keyUp('Space'); 손상태.달림 = false; }
          if (d < 1.2 || !다가가는중) {
            const [ax, az] = [나[0] - 가까운.p[0], 나[1] - 가까운.p[1]];
            for (const [bx, bz] of [[ax, az], [-az, ax], [az, -ax]] as const) {
              await 키맞추기(game, 팔방(bx, bz));
              await 쉬기(300);
              if (거리(await 위치(game), 나) >= 0.3) break;
            }
            await 키맞추기(game, 쪽);
            손상태.움직임중 = true;
            await 쉬기(200);
          }
          const 앞방향 = String(await game.get(고양이, 'Transform.forward').catch(() => '?'));
          const 들어간 = await 위치(game);
          const ux = (가까운.p[0] - 들어간[0]) / Math.max(거리(가까운.p, 들어간), 0.01);
          const uz = (가까운.p[1] - 들어간[1]) / Math.max(거리(가까운.p, 들어간), 0.01);
          const 중심: 점 = [들어간[0] + ux * 1.7, 들어간[1] + uz * 1.7];
          const 안 = 산.filter((e) => 거리(e.p, 중심) <= 2);
          await game.key('Z');
          // 누른 뒤엔 방향키를 뗀다 — 휘두르는 동안 계속 걸으면 적에 붙어 밀린다
          await 키맞추기(game, []);
          손상태.움직임중 = false;
          휘두름 += 1;
          const 누른 = Date.now();
          let 맞은수 = 0;
          while (Date.now() - 누른 < 800 && 맞은수 === 0) {
            await 쉬기(60);
            for (const e of 안) if (!((await 수(game, e.주소, 'MonsterNetworkHP.HP.Value')) >= e.hp)) 맞은수 += 1;
          }
          근접기록.push({ 초: (누른 - 시작) / 1000, 때: 누른, 자리: 들어간, 안: 안.length, 맞은수, 가까운: Math.round(d * 100) / 100, 번: 휘두름, 바라본곳: `${ux.toFixed(2)},${uz.toFixed(2)}`, 앞방향 });
          if (맞은수 > 0) return true;
          마지막 = `${휘두름}번 휘둘러 안 맞음 · 적까지 ${d.toFixed(2)} · 범위 안 ${안.length}마리`;
        }
      } finally {
        await 멈춤(game);
      }
      return { 왜: 마지막 || '3.5초 안에 3 안으로 못 다가감' };
    },
    줍기: async (자리들: 점[]) => {
      await 카드닫기(game);
      const 앞 = await 고기수(game);
      // 고기 덩이는 닿으면 주워진다 — 자리마다 0.9 안에 들어오면 다음 자리로 이어 간다. 끝나면 키를 뗀다(누른 채 두면 다음 행동 전까지 계속 걷는다)
      try {
        for (const p of 자리들) await 이동(game, p, 0.9, 4000);
      } finally {
        await 멈춤(game);
      }
      return (await 고기수(game)) > 앞;
    },
    아이템: async (대상: string, 자리: 점): Promise<boolean | { 왜: string }> => {
      if (대상 !== '폭탄') return { 왜: `모르는 아이템 ${대상}` };
      await 멈춤(game);
      const 나 = await 위치(game);
      const 키 = 팔방(자리[0] - 나[0], 자리[1] - 나[1]);
      await game.key(키.join('+'), { duration: 0.05 });
      await game.key('Q', { duration: 0.1 });
      // ponytail: 던져졌는지 안 본다(폭탄 쿨 · 던짐을 읽을 게임 값을 아직 모른다) — 쿨 중 Q 는 됨으로 기록된다. 값을 찾으면 앞뒤로 비교한다
      return true;
    },
  };
  return {
    ...손,
    // 안 되면 그 자리에서 한 번 더 심는다 — 따라가기는 안 된 자리 둘레를 판 끝까지 뺀다(follow.ts 못놓음). 거점 앞 자리 하나가 빠지면 나머지로는 못 막아, 몇 초 늦더라도 그 자리에 심는 쪽이 낫다.
    // 다가가지 못했거나 고기가 모자란 것은 다시 해도 같아서 바로 돌려준다. 못 다가간 심기 하나가 17.5초를 쓴 적이 있다(12-14 043601)
    놓기: async (종류: string, 자리: 점, 까지?: number) => {
      const 첫 = await 손.놓기(종류, 자리, 까지);
      const 다시 = typeof 첫 === 'object' && '왜' in 첫 && !/^다가가기 못 함|HasEnoughMeat=false/.test(첫.왜);
      return 다시 ? 손.놓기(종류, 자리, Date.now() + 5000) : 첫;
    },
  };
}

export async function 겨울판(game: GameDriver, 새판 = true) {
  return 판손(game, '소심한 눈사람', 새판);
}

export async function 겨울들어가기(game: GameDriver) {
  const 손 = await 판손(game, '소심한 눈사람', true);
  if ('못들어감' in 손) return 손;
  return { 상태: await 손.상태(), 장면: await 장면이름(game) };
}

export async function 맵판(game: GameDriver, 맵: string, 새판 = true) {
  return 판손(game, 맵, 새판);
}

export async function 맵들어가보기(game: GameDriver, 맵: string) {
  const 손 = await 판손(game, 맵, true);
  if ('못들어감' in 손) return 손;
  return { 상태: await 손.상태(), 장면: await 장면이름(game) };
}

export async function 키우기재기(game: GameDriver, 맵 = '가을 밤의 허수아비', 자리: 점 = [38, 44]) {
  const 손 = await 판손(game, 맵, true);
  if ('못들어감' in 손) return 손;
  await 손.걷기(자리);
  const 놓음 = await 손.놓기('RedFlower', 자리, Date.now() + 8000);
  const 고기1 = await 고기수(game);
  const 첫 = await 손.키우기('RedFlower', 자리);
  const 고기2 = await 고기수(game);
  const 둘 = await 손.키우기('RedFlower', 자리);
  const 고기3 = await 고기수(game);
  return { 놓음, 첫, 둘, 고기: [고기1, 고기2, 고기3], 레벨: (await 식물들(game)).map((p) => p.레벨) };
}
