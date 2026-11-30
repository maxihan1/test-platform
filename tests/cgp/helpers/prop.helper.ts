import type { GameDriver } from '@platform/kit';

import { 걸어가기, 더, 쉬기, 심기, 위치, 주소, 판상태, 스테이지로, 심긴식물 } from './stage.helper.js';
import { 로비로 } from './cat.helper.js';
import { 미리보기띄우기 } from './mapcheck.helper.js';
import { 메인으로 } from './tutorial-step.helper.js';
import { 캐릭터선택으로 } from './play.helper.js';

const 미리보기무늬 = "//*[contains(@name,'_Preview(Clone)')]";

async function 미리보기(game: GameDriver): Promise<string | null> {
  const 모두 = (await 더(game).findAll(미리보기무늬).catch(() => [])) as { path: string; active?: false }[];
  return 모두.find((o) => o.active !== false)?.path ?? null;
}

async function 판정읽기(game: GameDriver, 미리: string) {
  const 칸 = async (이름: string) => game.get(미리, `PlantPreview.${이름}`).catch(() => null);
  return {
    IsPlantable: await 칸('IsPlantable'),
    IsPositionFree: await 칸('IsPositionFree'),
    HasEnoughMeat: await 칸('HasEnoughMeat'),
    IsArroundLumikantle: await 칸('IsArroundLumikantle'),
    ConstructMeatnum: await 칸('TypeData.ConstructMeatnum'),
  };
}

export async function 한곳판정(game: GameDriver, 곳: string, x: number, z: number) {
  const 간 = await 걸어가기(game, x, z, 8, 0.4);
  if ((await 미리보기(game)) === null) await game.key('X');
  let 미리: string | null = null;
  for (let i = 0; i < 10 && (미리 = await 미리보기(game)) === null; i++) await 쉬기(150);
  if (미리 === null) return { 곳, 닿음: 간.닿음, 미리보기: null, 고기: NaN, IsPlantable: undefined, IsPositionFree: undefined, HasEnoughMeat: undefined, IsArroundLumikantle: undefined, ConstructMeatnum: undefined };
  await 쉬기(300);
  const 판정 = await 판정읽기(game, 미리);
  const 미리자리 = await 위치(game, 미리).catch(() => null);
  const 세계수 = await 위치(game, 주소.세계수).catch(() => null);
  await game.key('F');
  await 쉬기(300);
  return {
    곳,
    닿음: 간.닿음,
    자리: 간.자리.map((v) => Math.round(v * 10) / 10),
    미리보기자리: 미리자리?.map((v) => Math.round(v * 10) / 10) ?? null,
    세계수거리: 미리자리 && 세계수 ? Math.round(Math.hypot(미리자리[0] - 세계수[0], 미리자리[1] - 세계수[1]) * 10) / 10 : null,
    고기: (await 판상태(game)).고기,
    ...판정,
  };
}

export async function 고기바닥판정(game: GameDriver, 자리들: [number, number][], 볼곳: [number, number]) {
  const 심음: { 자리: number[]; 앞고기: number; 뒤고기: number }[] = [];
  for (const [x, z] of 자리들) {
    const 앞고기 = (await 판상태(game)).고기;
    if (앞고기 < 5) break;
    const 간 = await 걸어가기(game, x, z, 8, 0.4);
    const r = await 심기(game, 0);
    심음.push({ 자리: 간.자리.map((v) => Math.round(v * 10) / 10), 앞고기, 뒤고기: r.심음 ? (await 판상태(game)).고기 : 앞고기 });
  }
  const 판정 = await 한곳판정(game, '고기 바닥 뒤', 볼곳[0], 볼곳[1]);
  return { 심음, 고기충분: Number(판정.고기) >= Number(판정.ConstructMeatnum ?? 5), 판정 };
}

const 붙여 = (s: string) => s.replace(/\s/g, '');
const 맵제목글 = async (game: GameDriver) => ((await 더(game).findAll('//*[@name=MapTitleText]').catch(() => [])) as { text?: string; active?: false }[]).find((o) => o.active !== false)?.text ?? null;

async function 카드이름(game: GameDriver): Promise<string> {
  const 모두 = ((await 더(game).findAll('//*[@name=PlantInfo]/*/Text').catch(() => [])) as { path: string; text?: string; active?: false }[]).filter((o) => o.active !== false);
  return 모두[0]?.text ?? '';
}

async function 누르고(game: GameDriver, 키: string, ms = 350) {
  await game.key(키);
  await 쉬기(ms);
}

const 칸그림: Record<string, string> = { Fire: '불 꽃', Twin: '쌍둥이 꽃', Slow: '눈 버섯', Poison: '독뿡이', Sniper: '아기별꽃' };

async function 칸상태(game: GameDriver): Promise<{ 커서: number; 칸: string[] }> {
  const 모두 = (await 더(game).findAll('//*[@name=Plants]//*', { inactive: true }).catch(() => [])) as { path: string; active?: false }[];
  let 커서 = -1;
  const 칸 = ['', '', ''];
  for (const o of 모두) {
    const m = /CharSelectSeatPanel(?:\[0\])?\/Plants\/(\d)\/([A-Za-z_]+)$/.exec(o.path);
    if (!m || o.active === false) continue;
    const n = Number(m[1]) - 1;
    if (m[2] === 'Select_Arrow') 커서 = n;
    else if (칸그림[m[2]!]) 칸[n] = 칸그림[m[2]!]!;
  }
  return { 커서, 칸 };
}

export async function 식물칸골라들어가기(game: GameDriver, 이름들: string[], 맵 = '소심한 눈사람') {
  if (((await 더(game).scenes()).active as string) !== 'CharSelectLocal') await 로비로(game);
  const 줄: string[] = [];
  for (let i = 0; i < 6; i++) {
    if ((await 카드이름(game)) !== '' || (await 맵제목글(game)) !== null) { await 누르고(game, 'Escape', 800); continue; }
    if ((await 칸상태(game)).커서 >= 0) break;
    const 칸줄보임 = ((await 더(game).findAll('//*[@name=Plants]/Bg').catch(() => [])) as { active?: false }[]).some((o) => o.active !== false);
    await 누르고(game, 칸줄보임 ? 'UpArrow' : 'Return', 800);
  }
  for (let 칸 = 0; 칸 < 이름들.length; 칸++) {
    for (let i = 0; i < 5 && (await 칸상태(game)).커서 !== 칸; i++) await 누르고(game, (await 칸상태(game)).커서 < 0 ? 'UpArrow' : 'RightArrow');
    if ((await 칸상태(game)).커서 !== 칸) { 줄.push(`칸${칸} 커서 못 옮김`); continue; }
    if (붙여((await 칸상태(game)).칸[칸]!) === 붙여(이름들[칸]!)) { 줄.push(`칸${칸} 이미 ${이름들[칸]}`); continue; }
    await 누르고(game, 'Return', 500);
    for (let i = 0; i < 6 && (await 카드이름(game)) === ''; i++) await 쉬기(200);
    const 목표 = 붙여(이름들[칸]!);
    const 처음 = await 카드이름(game);
    찾기: for (let r = 0; r < 3; r++) {
      for (const 키 of ['RightArrow', 'RightArrow', 'LeftArrow', 'LeftArrow', 'LeftArrow']) {
        if (붙여(await 카드이름(game)) === 목표) break 찾기;
        await 누르고(game, 키, 300);
      }
      if (붙여(await 카드이름(game)) === 목표) break;
      await 누르고(game, r === 0 ? 'DownArrow' : 'UpArrow', 300);
    }
    const 고른 = await 카드이름(game);
    await 누르고(game, 'Return', 500);
    for (let i = 0; i < 6 && (await 카드이름(game)) !== ''; i++) await 쉬기(200);
    줄.push(`칸${칸} ${처음}→${고른}${붙여(고른) === 목표 ? '' : ' 다름'}`);
  }
  const 칸끝 = (await 칸상태(game)).칸;
  if (칸끝.some((x, i) => 붙여(x) !== 붙여(이름들[i] ?? x))) return { 줄, 칸끝, 못들어감: '칸이 고른 대로 안 찼다' };
  await 누르고(game, 'DownArrow', 400);
  await 누르고(game, 'Return', 1200);
  for (let i = 0; i < 6 && (await 맵제목글(game)) === null; i++) await 쉬기(500);
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 줄, 칸끝, 판, 미리보기들: [] as string[] };
  const 미리보기들: string[] = [];
  await 누르고(game, 'X', 600);
  for (let i = 0; i < 3; i++) {
    미리보기들.push(((await 미리보기(game)) ?? '없음').split('/').pop()!.replace(/_Level_1_Preview\(Clone\)$/, ''));
    await 누르고(game, 'E', 600);
  }
  await 누르고(game, 'F', 400);
  return { 줄, 칸끝, 맵: 판.맵, 미리보기들, 첫칸: 칸끝[0], 첫미리보기: 미리보기들[0] };
}


export async function 엑스두번(game: GameDriver, x: number, z: number) {
  await 걸어가기(game, x, z, 8, 0.4);
  if ((await 미리보기(game)) !== null) await 누르고(game, 'F', 400);
  const 앞 = (await 심긴식물(game)).length;
  const 고기0 = (await 판상태(game)).고기;
  await 누르고(game, 'X', 600);
  const 첫미리보기 = (await 미리보기(game)) !== null;
  const 첫뒤식물 = (await 심긴식물(game)).length - 앞;
  await 누르고(game, 'X', 900);
  const 둘째뒤식물 = (await 심긴식물(game)).length - 앞;
  return { 첫미리보기: 첫미리보기 ? '뜸' : '안 뜸', 첫뒤식물, 둘째뒤식물, 고기0, 고기1: (await 판상태(game)).고기 };
}

async function 켜진것(game: GameDriver, 무늬: string): Promise<string[]> {
  return ((await 더(game).findAll(무늬).catch(() => [])) as { path: string; active?: false }[]).filter((o) => o.active !== false).map((o) => o.path);
}

export async function 독뿡이보기(game: GameDriver, x: number, z: number, 초 = 40) {
  await 걸어가기(game, x, z, 8, 0.4);
  for (let i = 0; i < 5; i++) {
    if ((await 미리보기(game)) === null) await 누르고(game, 'X', 500);
    const p = await 미리보기(game);
    if (p !== null && p.includes('Poisoner')) break;
    await 누르고(game, 'E', 500);
  }
  await 누르고(game, 'X', 900);
  const 식물 = (await 심긴식물(game)).find((s) => s.종류.includes('Poisoner'));
  if (!식물) return { 심김: false };
  await 걸어가기(game, x - 4, z + 4, 4, 0.5);
  let 숨결본때 = 0;
  let 가까운쪽 = 0;
  let 먼쪽 = 0;
  let 독걸림최대 = 0;
  let 독악마최대거리 = 0;
  let 가장가까운 = 99;
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    const 악마 = (await 켜진것(game, "//*[contains(@name,'_Wave')]")).filter((p) => /Monster[^/]*\(Clone\)(\[\d+\])?$/.test(p));
    let 독 = 0;
    let 가까운: [number, number] | null = null;
    let 최소 = 99;
    for (const a of 악마.slice(0, 40)) {
      const q = await 위치(game, a).catch(() => null);
      if (!q) continue;
      const d = Math.hypot(q[0] - 식물.x, q[1] - 식물.z);
      if (d < 최소) { 최소 = d; 가까운 = q; }
      if (Number(await game.get(a, 'MonsterAI.CurPoisonTime').catch(() => 0)) > 0) { 독++; 독악마최대거리 = Math.max(독악마최대거리, Math.round(d * 10) / 10); }
    }
    가장가까운 = Math.min(가장가까운, Math.round(최소 * 10) / 10);
    독걸림최대 = Math.max(독걸림최대, 독);
    const 숨결 = (await 켜진것(game, "//*[contains(@name,'PoisonBreath')]"))[0];
    if (숨결 && 가까운 && 최소 <= 6) {
      const f = (await game.get(숨결, 'Transform.forward').catch(() => null)) as number[] | null;
      if (f) {
        숨결본때++;
        const 각 = Math.abs(((Math.atan2(가까운[0] - 식물.x, 가까운[1] - 식물.z) - Math.atan2(f[0], f[2])) * 180) / Math.PI) % 360;
        if (Math.min(각, 360 - 각) <= 30) 가까운쪽++;
        else 먼쪽++;
      }
    }
    await 쉬기(500);
  }
  return { 심김: true, 식물x: Math.round(식물.x * 10) / 10, 식물z: Math.round(식물.z * 10) / 10, 숨결본때, 가까운쪽, 먼쪽, 독걸림최대, 독악마최대거리, 가장가까운, 숨결독: 독걸림최대 > 0 ? '걸림' : '안 걸림', 숨결방향: 가까운쪽 > 먼쪽 ? '가까운 악마 쪽' : 숨결본때 === 0 ? '못 봄' : '다른 쪽' };
}

export async function 종류판정(game: GameDriver, 곳: string, x: number, z: number, 종류들: string[]) {
  const 간 = await 걸어가기(game, x, z, 8, 0.3);
  const 줄: Record<string, unknown> = { 곳, 닿음: 간.닿음, 자리: 간.자리.map((v) => Math.round(v * 10) / 10) };
  for (const 종류 of 종류들) {
    const r = await 미리보기띄우기(game, 종류);
    if (r.미리보기 === null) { 줄[종류] = '미리보기 없음'; continue; }
    await 쉬기(300);
    const 판정 = await 판정읽기(game, r.미리보기);
    const q = await 위치(game, r.미리보기).catch(() => null);
    줄[`${종류}자리`] = q?.map((v) => Math.round(v * 10) / 10) ?? null;
    줄[`${종류}빈자리`] = String(판정.IsPositionFree);
    줄[`${종류}심김`] = String(판정.IsPlantable);
  }
  await 누르고(game, 'F', 400);
  return 줄;
}

export async function 체력줄기(game: GameDriver, x: number, z: number, 초 = 20) {
  await 걸어가기(game, x, z, 8, 0.4);
  const 앞 = new Set((await 심긴식물(game)).map((s) => s.주소));
  if ((await 미리보기(game)) === null) await 누르고(game, 'X', 600);
  await 누르고(game, 'X', 1200);
  const 주소 = (await 심긴식물(game)).find((s) => !앞.has(s.주소))?.주소 ?? null;
  if (주소 === null) return { 심김: false };
  const 웨이브 = await game.text(주소_웨이브).catch(() => '');
  const 체력0 = Number(await game.get(주소, 'PlantStatus.CurHP.Value'));
  const t0 = Date.now();
  await 쉬기(초 * 1000);
  const 체력1 = Number(await game.get(주소, 'PlantStatus.CurHP.Value'));
  const 초당 = (체력0 - 체력1) / ((Date.now() - t0) / 1000);
  return { 심김: true, 웨이브: 웨이브.replace(/<[^>]*>/g, ''), 체력0: Math.round(체력0 * 1000) / 1000, 체력1: Math.round(체력1 * 1000) / 1000, 초당줄기: Math.round(초당 * 100) / 100 };
}
const 주소_웨이브 = '//*[@name=WaveText]';

export async function 진결과(game: GameDriver, 한도초 = 55) {
  const 끝 = Date.now() + 한도초 * 1000;
  let 세계수 = Number(await game.get(주소.세계수, 'Lumikantle.LumikantleHP.Value').catch(() => NaN));
  while (Date.now() < 끝 && !(세계수 <= 0)) {
    await 쉬기(500);
    세계수 = Number(await game.get(주소.세계수, 'Lumikantle.LumikantleHP.Value').catch(() => NaN));
  }
  if (!(세계수 <= 0)) return { 세계수, 결과: '안 끝남' };
  let 결과 = '';
  for (let i = 0; i < 12 && 결과 === ''; i++) {
    await 쉬기(1000);
    결과 = ((await game.text('/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt').catch(() => '')) ?? '').replace(/<[^>]*>/g, '').trim();
    if (결과 === '' && (await game.find('/BossRoomHudCanvas/EndingUIRoot/EndingUI/CeremonyContinueGuide').catch(() => null)) !== null) await 누르고(game, 'Return', 1500);
  }
  return { 세계수쓰러짐: '쓰러짐', 결과 };
}

export async function 칸기억(game: GameDriver, 앞칸: string[]) {
  await 로비로(game);
  for (let i = 0; i < 4 && (await 칸상태(game)).칸.every((x) => x === ''); i++) await 누르고(game, 'Return', 900);
  const 칸 = (await 칸상태(game)).칸;
  return { 칸들: 칸.join(','), 기억: 칸.every((x, i) => 붙여(x) === 붙여(앞칸[i] ?? '')) ? '그대로' : '다름' };
}

async function 카드막대(game: GameDriver): Promise<string> {
  const 모두 = ((await 더(game).findAll('//*[@name=full]').catch(() => [])) as { path: string; active?: false }[]).filter((o) => o.active !== false);
  const 수: Record<string, number> = { Damage: 0, Range: 0, AttackSpeed: 0 };
  for (const o of 모두) {
    const m = /PlantInfo\/[^/]+\/status\/(Damage|Range|AttackSpeed)\/bar\//.exec(o.path);
    if (m) 수[m[1]!]! += 1;
  }
  return `${수.Damage}·${수.Range}·${수.AttackSpeed}`;
}

export async function 카드막대재기(game: GameDriver, 옮길 = '쌍둥이 꽃') {
  const 장 = async () => (await 더(game).scenes()).active as string;
  if ((await 장()) === 'Tutorial') await 메인으로(game);
  if ((await 장()) === 'MainMenu') {
    await game.click('QuickStartBtn');
    await 쉬기(1000);
    await 캐릭터선택으로(game);
  }
  if ((await 장()) !== 'CharSelectLocal') await 로비로(game);
  for (let i = 0; i < 6; i++) {
    if ((await 카드이름(game)) !== '' || (await 맵제목글(game)) !== null) { await 누르고(game, 'Escape', 800); continue; }
    if ((await 칸상태(game)).커서 >= 0) break;
    const 칸줄보임 = ((await 더(game).findAll('//*[@name=Plants]/Bg').catch(() => [])) as { active?: false }[]).some((o) => o.active !== false);
    await 누르고(game, 칸줄보임 ? 'UpArrow' : 'Return', 800);
  }
  for (let i = 0; i < 5 && (await 칸상태(game)).커서 !== 0; i++) await 누르고(game, 'LeftArrow');
  const 앞칸 = (await 칸상태(game)).칸;
  await 누르고(game, 'Return', 600);
  const 막대: Record<string, string> = {};
  for (const 키 of ['RightArrow', 'RightArrow', 'DownArrow', 'LeftArrow', 'LeftArrow', 'UpArrow', 'RightArrow', 'DownArrow', 'RightArrow']) {
    const 이름 = 붙여(await 카드이름(game));
    if (이름 !== '' && 막대[이름] === undefined) 막대[이름] = await 카드막대(game);
    await 누르고(game, 키, 400);
  }
  for (let i = 0; i < 12 && 붙여(await 카드이름(game)) !== 붙여(옮길); i++) await 누르고(game, i % 4 === 3 ? 'DownArrow' : 'RightArrow', 300);
  const 고른 = await 카드이름(game);
  await 누르고(game, 'Return', 700);
  const 뒤칸 = (await 칸상태(game)).칸;
  return { 재카: { 막대, 앞칸: 앞칸.join(','), 고른, 뒤칸: 뒤칸.join(','), 자리바꿈: String(앞칸.indexOf(옮길) > 0 && 뒤칸[0] === 옮길 && 뒤칸[앞칸.indexOf(옮길)] === 앞칸[0]) } };
}
