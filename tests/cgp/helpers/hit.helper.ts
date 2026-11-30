import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 맵으로 } from './map.helper.js';
import { 걸어가기, 거리, 쉬기, 악마들, 위치, 장면, 판상태 } from './stage.helper.js';

const 이름글 = async (game: GameDriver) => ((await game.find('//*[@name=nametext]').catch(() => null)) as { text?: string } | null)?.text ?? null;

export async function 고양이고르기(game: GameDriver, 이름: string): Promise<string | null> {
  for (let i = 0; i < 3 && (await 이름글(game)) === null; i++) {
    if (i > 0) {
      await game.key('Escape');
      await 쉬기(700);
    }
    await game.key('Tab');
    await 쉬기(600);
  }
  for (let i = 0; i < 4 && (await 이름글(game)) !== 이름; i++) {
    await game.key('E');
    await 쉬기(700);
  }
  const 고른 = await 이름글(game);
  await game.key('Tab');
  await 쉬기(400);
  return 고른;
}

export async function 무기(game: GameDriver) {
  const 번호 = Number(await game.get('/Player(Clone)', 'GraphicsHandler.weaponGraphicIndex.Value').catch(() => NaN));
  const 더있는 = game as GameDriver & { findAll(주소: string): Promise<{ path: string }[]> };
  const 이름 = (await 더있는.findAll('//*[@name=WeaponSlot]/*').catch(() => []))[0]?.path.split('/').pop() ?? null;
  return { 무기번호: 번호, 무기이름: 이름 };
}

export async function 고양이들어가기(game: GameDriver, 이름: string, 식물들: string[] | null = null, 맵 = '소심한 눈사람') {
  const 처음 = await 장면(game);
  if (처음 !== 'CharSelectLocal' && 처음 !== 'MainMenu') await 로비로(game);
  if ((await 장면(game)) === 'MainMenu') {
    await game.click('QuickStartBtn');
    await 쉬기(4000);
  }
  const 고른 = await 고양이고르기(game, 이름);
  if (고른 !== 이름) return { 고양이: 고른, 피해: null, 까닭: '고양이를 못 고름' };
  const 들어감 = await 맵으로(game, 맵, 식물들);
  return { 고양이: 고른, 들어감: 들어감.판.자리 !== null, 맵: 들어감.판.맵, 칸: 들어감.칸, 상태: 들어감.상태, ...(await 무기(game)) };
}

export const 체력 = async (game: GameDriver, 주소: string) => Number(await game.get(주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));

async function 한대(game: GameDriver, 번: number, 한도초: number, 자리: [number, number] | null) {
  const 시작 = Date.now();
  if (자리) await 걸어가기(game, 자리[0], 자리[1], 8, 0.5);
  const 줄: string[] = [];
  const 피해들: number[] = [];
  while (피해들.length < 번 && Date.now() - 시작 < 한도초 * 1000) {
    const 나 = await 위치(game);
    const 목록 = await 악마들(game);
    const 산 = [];
    for (const 그 of 목록) if ((await 체력(game, 그.주소)) > 0) 산.push(그);
    if (산.length === 0) {
      await 쉬기(400);
      continue;
    }
    산.sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
    const 그 = 산[0];
    if (거리(나, [그.x, 그.z]) > 1.5) {
      if (자리) await 쉬기(200);
      else await 걸어가기(game, 그.x, 그.z, 1.2, 1.2);
      continue;
    }
    const dx = 그.x - 나[0];
    const dz = 그.z - 나[1];
    await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.05 });
    const 앞 = await 체력(game, 그.주소);
    await game.key('Z');
    let 뒤 = 앞;
    const 친때 = Date.now();
    while (뒤 === 앞 && Date.now() - 친때 < 1200) {
      await 쉬기(80);
      뒤 = await 체력(game, 그.주소);
    }
    줄.push(`${그.주소.split('/').pop()} ${앞}→${뒤} ${Date.now() - 친때}ms`);
    if (뒤 < 앞) 피해들.push(앞 - 뒤);
    await 쉬기(300);
  }
  return { 줄, 피해들 };
}

export async function 피해재기(game: GameDriver, 번 = 4, 한도초 = 50, 자리: [number, number] | null = null) {
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  const 공격값 = Number(await game.get('/Player(Clone)', 'PlayerStatus.Data.AttackDamage').catch(() => NaN));
  const 잰 = await 한대(game, 번, 한도초, 자리);
  const 셈 = new Map<number, number>();
  for (const d of 잰.피해들) 셈.set(d, (셈.get(d) ?? 0) + 1);
  const 많은 = [...셈.entries()].sort((a, b) => b[1] - a[1])[0];
  const 끝 = await 판상태(game);
  return 많은 ? { 고양이, 공격값, Z피해: 많은[0], 피해들: 잰.피해들, 줄: 잰.줄, 상태: 끝 } : { 고양이, 공격값, 피해들: [], 줄: 잰.줄, 상태: 끝 };
}

const 기절 = async (game: GameDriver, 주소: string) => String(await game.get(주소, 'MonsterAI.IsStunned').catch(() => 'false')) === 'true';

async function 바라보기(game: GameDriver, 나: [number, number], 그: [number, number]) {
  const dx = 그[0] - 나[0];
  const dz = 그[1] - 나[1];
  await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.05 });
}

export async function 폭탄재기(game: GameDriver, 자리: [number, number] = [27, 38.8], 한도초 = 50, 거리창: [number, number] = [2.5, 5.5]) {
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.5);
  const 시작 = Date.now();
  const 줄: string[] = [];
  const 기절중Z: number[] = [];
  const 기절초: number[] = [];
  const 폭탄피해: number[] = [];
  while (기절중Z.length < 2 && Date.now() - 시작 < 한도초 * 1000) {
    const 나 = await 위치(game);
    const 쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => 9));
    if (쿨 > 0.05) {
      await 쉬기(200);
      continue;
    }
    const 둘레 = [];
    for (const 그 of await 악마들(game)) {
      const d = 거리(나, [그.x, 그.z]);
      if (d <= 9 && (await 체력(game, 그.주소)) > 0) 둘레.push({ ...그, d, 체력: await 체력(game, 그.주소) });
    }
    const 앞쪽 = 둘레.filter((그) => 그.d >= 거리창[0] && 그.d <= 거리창[1]);
    if (앞쪽.length === 0) {
      await 쉬기(150);
      continue;
    }
    앞쪽.sort((a, b) => a.d - b.d);
    await 바라보기(game, 나, [앞쪽[0].x, 앞쪽[0].z]);
    await game.key('Q');
    const 던진때 = Date.now();
    let 기절시작 = 0;
    let 그 = 앞쪽[0];
    let 앞체력 = 그.체력;
    while (Date.now() - 던진때 < 2500 && !기절시작) {
      for (const 후보 of 둘레) {
        if (await 기절(game, 후보.주소)) {
          기절시작 = Date.now();
          그 = 후보;
          앞체력 = 후보.체력;
          break;
        }
      }
      if (!기절시작) await 쉬기(40);
    }
    if (!기절시작) {
      줄.push(`겨눔 ${앞쪽[0].주소.split('/').pop()} 거리${앞쪽[0].d.toFixed(1)} 둘레${둘레.length} 기절 없음 ${Date.now() - 던진때}ms`);
      continue;
    }
    줄.push(`기절 ${그.주소.split('/').pop()} 거리${그.d.toFixed(1)} Q뒤${기절시작 - 던진때}ms`);
    const 기절뒤체력 = await 체력(game, 그.주소);
    if (기절뒤체력 < 앞체력) 폭탄피해.push(앞체력 - 기절뒤체력);
    const 밀린 = (await 위치(game, 그.주소).catch(() => [그.x, 그.z])) as [number, number];
    const 다가간때 = Date.now();
    let 간 = { 자리: await 위치(game) };
    while (Date.now() - 다가간때 < 2500) {
      const 그자리 = (await 위치(game, 그.주소).catch(() => 밀린)) as [number, number];
      간 = { 자리: await 위치(game) };
      const d = 거리(간.자리, 그자리);
      if (d <= 1.5 && d >= 0.8) break;
      const dx = 그자리[0] - 간.자리[0];
      const dz = 그자리[1] - 간.자리[1];
      const 가까이 = d < 0.8 ? -1 : 1;
      const 키 = Math.abs(dx) > Math.abs(dz) ? (dx * 가까이 > 0 ? 'RightArrow' : 'LeftArrow') : dz * 가까이 > 0 ? 'UpArrow' : 'DownArrow';
      await game.key(키, { duration: 0.06 });
    }
    const 붙은거리 = 거리(await 위치(game), (await 위치(game, 그.주소).catch(() => [그.x, 그.z])) as [number, number]);
    await 바라보기(game, 간.자리, (await 위치(game, 그.주소).catch(() => [그.x, 그.z])) as [number, number]);
    const Z앞 = await 체력(game, 그.주소);
    const Z때기절 = await 기절(game, 그.주소);
    await game.key('Z');
    let Z뒤 = Z앞;
    const 친때 = Date.now();
    while (Z뒤 === Z앞 && Date.now() - 친때 < 1200) {
      await 쉬기(60);
      Z뒤 = await 체력(game, 그.주소);
    }
    if (Z때기절 && Z뒤 < Z앞) 기절중Z.push(Z앞 - Z뒤);
    let 풀린때 = 0;
    while (Date.now() - 기절시작 < 8000 && Z뒤 > 0) {
      if (!(await 기절(game, 그.주소))) {
        풀린때 = Date.now();
        break;
      }
      await 쉬기(60);
    }
    if (풀린때) 기절초.push(Math.round((풀린때 - 기절시작) / 100) / 10);
    줄.push(`${그.주소.split('/').pop()} 거리${그.d.toFixed(1)} 밀린곳${밀린.map((v) => v.toFixed(1)).join(',')} 체력${앞체력}→폭탄${기절뒤체력}→Z(기절${Z때기절} 붙은${붙은거리.toFixed(1)})${Z앞}→${Z뒤} 기절${풀린때 ? ((풀린때 - 기절시작) / 1000).toFixed(1) : '?'}초`);
  }
  const 공격값 = Number(await game.get('/Player(Clone)', 'PlayerStatus.Data.AttackDamage').catch(() => NaN));
  const 결과: Record<string, unknown> = { 고양이, 공격값, 기절중Z, 기절초, 폭탄피해, 줄, 상태: await 판상태(game) };
  if (기절중Z.length > 0) 결과.기절Z피해 = 기절중Z[0];
  return 결과;
}

const 함정쿨 = async (game: GameDriver) => Number(await game.get('/Player(Clone)', 'PlayerStatus.TrapCoolTime').catch(() => NaN));

export async function 함정키찾기(game: GameDriver, 키들: string[]) {
  const 줄: string[] = [];
  const 찾은: string[] = [];
  for (const 키 of 키들) {
    const 앞 = await 함정쿨(game);
    const 폭탄앞 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
    const 자리앞 = await 위치(game);
    await game.key(키);
    await 쉬기(400);
    const 뒤 = await 함정쿨(game);
    const 폭탄뒤 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
    const 자리뒤 = await 위치(game);
    줄.push(`${키} 함정${앞.toFixed(2)}→${뒤.toFixed(2)} 폭탄${폭탄앞.toFixed(1)}→${폭탄뒤.toFixed(1)} 움직임${거리(자리앞, 자리뒤).toFixed(1)}`);
    if (뒤 > 앞 + 0.5) 찾은.push(키);
  }
  const 악마고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.IsDevil.Value').catch(() => '?'));
  return { 찾은, 함정키: 찾은[0] ?? '없음', 악마고양이, 줄, 상태: await 판상태(game) };
}

export async function 누르고기다리기(game: GameDriver, 키들: string[], 기다림ms = 900, 끝기다림ms = 2500) {
  const 장면들: string[] = [await 장면(game)];
  for (const 키 of 키들) {
    await game.key(키);
    await 쉬기(기다림ms);
    장면들.push(`${키}→${await 장면(game)}`);
  }
  await 쉬기(끝기다림ms);
  return { 장면들, 끝장면: await 장면(game) };
}

export async function 여럿판보기(game: GameDriver, 웨이브기다림초 = 0) {
  const 시작 = Date.now();
  while (Date.now() - 시작 < 웨이브기다림초 * 1000 && !/^[1-9]/.test((await 판상태(game)).웨이브)) await 쉬기(500);
  if (웨이브기다림초 > 0) await 쉬기(14000);
  const 더있는 = game as GameDriver & { findAll(주소: string): Promise<{ path: string; text?: string; active?: false }[]> };
  const 고양이들 = (await 더있는.findAll("//*[contains(@name,'Player(Clone)')]").catch(() => [])).filter((o) => /Player\(Clone\)(\[\d+\])?$/.test(o.path));
  const 고양이: string[] = [];
  for (const o of 고양이들) {
    const 이름 = String(await game.get(o.path, 'PlayerStatus.Data.name').catch(() => '?'));
    const 자리 = await 위치(game, o.path).catch(() => null);
    고양이.push(`${o.path} ${이름} ${자리 ? 자리.map((v) => v.toFixed(1)).join(',') : '?'}`);
  }
  const 고기칸 = (await 더있는.findAll("//*[@name=MeatPill]//*[@name=Num]").catch(() => [])).map((o) => `${o.path.replace('/BossRoomHudCanvas/QuadrantHudRoot/', '')}=${o.text ?? ''}`);
  const 처치칸 = (await 더있는.findAll("//*[@name=KillPill]//*[@name=Num]").catch(() => [])).map((o) => `${o.path.replace('/BossRoomHudCanvas/QuadrantHudRoot/', '')}=${o.text ?? ''}`);
  return { 장면: await 장면(game), 고양이수: 고양이들.length, 고양이, 고기칸, 처치칸, 상태: await 판상태(game) };
}

const 랭킹스위치 = '/MainMenu UI Canvas/SettingPanel/Contents/GamePlayScroll/Viewport/Content/GamePlay/Account/Contents/Submit/Toggle';

export async function 랭킹스위치누르기(game: GameDriver) {
  const 앞 = String(await game.get(랭킹스위치, 'Toggle.isOn').catch(() => '?'));
  await game.key('Return');
  await 쉬기(600);
  const 뒤 = String(await game.get(랭킹스위치, 'Toggle.isOn').catch(() => '?'));
  return { 앞, 뒤 };
}


