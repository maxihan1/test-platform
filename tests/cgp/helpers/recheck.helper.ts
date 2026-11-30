import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 맵으로 } from './map.helper.js';
import { 고기수, 끝글읽기, 메인으로, 튜토리얼과제, 튜토리얼로걷기 } from './tutorial-step.helper.js';
import { 피해재기 } from './hit.helper.js';
import { 걸어가기, 거리, 바닥고기, 쉬기, 악마들, 위치, 스테이지로, 심긴식물, 심기, 오른쪽보기, 장면, 주소, 판상태, type 식물 } from './stage.helper.js';
import { 한곳판정 } from './prop.helper.js';

const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
const 참 = async (game: GameDriver, 곳: string, 칸: string) => String(await game.get(곳, 칸).catch(() => '?')).toLowerCase() === 'true';
const 둘 = (n: number) => Number(n.toFixed(2));

async function 들어가기(game: GameDriver, 맵: string) {
  if ((await game.findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])).length > 0) {
    await game.key('F');
    await 쉬기(400);
  }
  if ((await 장면(game)) === 'Tutorial') await 메인으로(game);
  if ((await 장면(game)) === 'MainMenu') return (await 맵으로(game, 맵)).판;
  if ((await 장면(game)) !== 'CharSelectLocal') await 로비로(game);
  return 스테이지로(game, 맵);
}

async function 가까운식물(game: GameDriver, 자리: [number, number]): Promise<식물 | null> {
  const 모두 = await 심긴식물(game);
  모두.sort((a, b) => 거리(자리, [a.x, a.z]) - 거리(자리, [b.x, b.z]));
  return 모두[0] ?? null;
}

async function 식물값(game: GameDriver, p: 식물) {
  return {
    체력: await 수(game, p.주소, 'PlantStatus.CurHP.Value'),
    최대: await 수(game, p.주소, 'PlantStatus.MaxHP'),
    먹인: await 수(game, p.주소, 'PlantStatus.MeatNum.Value'),
    먹이먼저: await 참(game, p.주소, 'PlantStatus.NeedsHealFirst'),
    레벨: p.레벨,
  };
}

async function 다시찾기(game: GameDriver, p: 식물): Promise<식물> {
  return (await 가까운식물(game, [p.x, p.z])) ?? p;
}

export async function 먹이차례재기(game: GameDriver, 심을: [number, number] = [16.8, 29.9], 한도초 = 50) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재먹: { 못들어감: `장면 ${판.장면}` } };
  await 걸어가기(game, 심을[0], 심을[1], 6, 0.4);
  const 심음 = await 심기(game);
  await 쉬기(400);
  let p = await 가까운식물(game, 심을);
  if (!심음.심음 || p === null) return { 재먹: { 못심음: true } };
  await 걸어가기(game, p.x - 1.3, p.z, 5, 0.35);
  await 오른쪽보기(game);
  const 처음 = await 식물값(game, p);
  const 시작 = Date.now();
  let 문턱앞먹이먼저: boolean | null = null;
  let v = 처음;
  while (Date.now() - 시작 < 한도초 * 1000) {
    v = await 식물값(game, p);
    if (v.체력 / v.최대 >= 0.82) 문턱앞먹이먼저 = v.먹이먼저;
    if (v.체력 / v.최대 < 0.8) break;
    await 쉬기(500);
  }
  const 문턱뒤 = await 식물값(game, p);
  if (문턱뒤.체력 / 문턱뒤.최대 >= 0.8) return { 재먹: { 처음, 문턱못감: 문턱뒤 } };
  const 고기0 = (await 판상태(game)).고기 ?? NaN;
  await game.key('C', { duration: 0.05 });
  await 쉬기(1500);
  p = await 다시찾기(game, p);
  const 치료뒤 = await 식물값(game, p);
  const 고기1 = (await 판상태(game)).고기 ?? NaN;
  await game.key('C', { duration: 0.05 });
  for (let i = 0; i < 16; i++) {
    await 쉬기(300);
    p = await 다시찾기(game, p);
    if (p.레벨 !== 치료뒤.레벨) break;
  }
  await 쉬기(600);
  p = await 다시찾기(game, p);
  const 키운뒤 = await 식물값(game, p);
  const 고기2 = (await 판상태(game)).고기 ?? NaN;
  await game.key('C', { duration: 1 });
  const 고기3 = (await 판상태(game)).고기 ?? NaN;
  await 쉬기(1200);
  const 고기4 = (await 판상태(game)).고기 ?? NaN;
  p = await 다시찾기(game, p);
  const 꾹뒤 = await 식물값(game, p);
  return {
    재먹: {
      문턱: { 앞먹이먼저: 문턱앞먹이먼저, 뒤먹이먼저: 문턱뒤.먹이먼저, 뒤비율80아래: 문턱뒤.체력 / 문턱뒤.최대 < 0.8 },
      치료톡: { 고기줄음: 고기0 - 고기1, 체력오름: 치료뒤.체력 > 문턱뒤.체력 + 0.5, 비율80넘음: 치료뒤.체력 / 치료뒤.최대 >= 0.8, 먹인그대로: 치료뒤.먹인 === 문턱뒤.먹인, 먹이먼저풀림: !치료뒤.먹이먼저, 레벨그대로: 치료뒤.레벨 === 문턱뒤.레벨 },
      키움톡: { 레벨: `${치료뒤.레벨}→${키운뒤.레벨}`, 고기줄음: 고기1 - 고기2, 체력참: 키운뒤.체력 >= 키운뒤.최대 - 0.01, 체력비: 둘(키운뒤.체력 / 키운뒤.최대) },
      꾹: { 누르는동안줄음: 고기2 - 고기3, 뗀뒤더줄음: 고기3 - 고기4, 레벨: `${키운뒤.레벨}→${꾹뒤.레벨}` },
      값: { 처음체력: 둘(처음.체력), 문턱체력: 둘(문턱뒤.체력), 치료체력: 둘(치료뒤.체력), 고기: [고기0, 고기1, 고기2, 고기3, 고기4] },
    },
  };
}

export async function 고기출현재기(game: GameDriver, 줍기초 = 18) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재고: { 못들어감: `장면 ${판.장면}` } };
  const 고양이 = 주소.고양이;
  const 시작고기 = (await 판상태(game)).고기 ?? NaN;
  const 출현기곳 = '/MonsterPath_bossroom3/MonsterSpawner';
  const 빠르기 = async () => 수(game, 고양이, 'PlayerMovement.MoveSpeed.Value');
  const 기운 = async () => 수(game, 고양이, 'PlayerMovement.CurStamina');
  const 걷기빠르기 = await 수(game, 고양이, 'PlayerMovement.WalkSpeed');
  let 쪽 = 'LeftArrow';
  await game.keyDown(쪽);
  await game.keyDown('Space');
  let 첫달림 = 0;
  let 바닥뒤 = NaN;
  let 다시 = NaN;
  try {
    const 끝 = Date.now() + 14000;
    let 바꾼때 = Date.now();
    await 쉬기(400);
    첫달림 = await 빠르기();
    while (Date.now() < 끝 && (await 기운()) > 0.3) {
      if (Date.now() - 바꾼때 > 1500) {
        await game.keyUp(쪽);
        쪽 = 쪽 === 'LeftArrow' ? 'RightArrow' : 'LeftArrow';
        await game.keyDown(쪽);
        바꾼때 = Date.now();
      }
      await 쉬기(200);
    }
    await 쉬기(2000);
    바닥뒤 = await 빠르기();
    await game.keyUp('Space');
    await 쉬기(1500);
    await game.keyDown('Space');
    await 쉬기(500);
    다시 = await 빠르기();
  } finally {
    await game.keyUp('Space');
    await game.keyUp(쪽);
  }
  const 스태미나 = { 걷기: 걷기빠르기, 첫달림: 둘(첫달림), 바닥뒤누른채: 둘(바닥뒤), 다시누름: 둘(다시), 바닥뒤달림: String(바닥뒤 > 걷기빠르기 + 1), 다시누르면달림: String(다시 > 걷기빠르기 + 1) };
  const 때: number[] = [];
  let 앞수 = await 수(game, 출현기곳, 'MonsterSpawner.spawnedCount');
  const 한도 = Date.now() + 45000;
  while (Date.now() < 한도) {
    const n = await 수(game, 출현기곳, 'MonsterSpawner.spawnedCount');
    if (n > 앞수) {
      for (let i = 앞수; i < n; i++) 때.push(Date.now());
      앞수 = n;
    }
    if (n >= 15) break;
    await 쉬기(150);
  }
  const 칸당 = 때.length >= 2 ? (때[때.length - 1]! - 때[0]!) / 1000 / (때.length - 1) : NaN;
  const 출현 = { 마지막수: 앞수, 칸당초반쯤: Math.round(칸당 * 2) / 2, 칸당초: 둘(칸당) };
  const 친 = await 피해재기(game, 2, 줍기초, null);
  let 줍기: Record<string, number | string> | null = null;
  const 고기들 = await 바닥고기(game);
  if (고기들.length > 0) {
    const 나 = await 위치(game);
    고기들.sort((a, b) => 거리(나, a) - 거리(나, b));
    const g = 고기들[0]!;
    const 둘레 = 고기들.filter((h) => 거리(g, h) < 2).length;
    const 앞 = (await 판상태(game)).고기 ?? NaN;
    const 간 = await 걸어가기(game, g[0], g[1], 6, 0.5);
    await 쉬기(500);
    const 늘음 = ((await 판상태(game)).고기 ?? NaN) - 앞;
    줍기 = { 닿음: String(간.닿음), 둘레고기: 둘레, 늘음, 하나당: 둘레 > 0 ? 둘(늘음 / 둘레) : NaN };
  }
  const 끝 = await 판상태(game);
  const 늘음 = (끝.고기 ?? NaN) - 시작고기;
  return { 재고: { 스태미나, 출현, 처치: 친.공격값 ?? null, 줍기, 끝, 처치고기: { 시작고기, 처치: 끝.처치, 늘음, 처치당: 끝.처치 > 0 ? 둘(늘음 / 끝.처치) : null } } };
}

async function 튜키우기(game: GameDriver, p: 식물, 목표: number): Promise<식물> {
  await 튜토리얼로걷기(game, p.x - 1.3, p.z, 6, 0.35);
  await 오른쪽보기(game);
  let q = p;
  for (let i = 0; i < 40 && q.레벨 < 목표 && (await 고기수(game)) > 0; i++) {
    await game.key('C', { duration: 0.6 });
    await 쉬기(400);
    q = await 다시찾기(game, q);
  }
  return q;
}

export async function 만렙재기(game: GameDriver, 자리들: [number, number][] = [[28.2, 8.0], [31.4, 8.0]], 잴초 = 10) {
  const 결과: Record<string, unknown> = {};
  try {
    const 과제값 = await 튜토리얼과제(game, false);
    if (과제값.못들어감 !== undefined || 과제값.막힌과제 !== undefined) return { 재만: { 못들어감: JSON.stringify(과제값).slice(0, 200) } };
    for (const [x, z] of 자리들) {
      await 튜토리얼로걷기(game, x, z, 8, 0.3);
      await 심기(game, 0);
    }
    const 심긴 = (await 심긴식물(game)).sort((a, b) => a.x - b.x);
    결과.심긴수 = 심긴.length;
    if (심긴.length < 2) return { 재만: 결과 };
    const 큰 = await 튜키우기(game, 심긴[0]!, 5);
    const 작은 = await 다시찾기(game, 심긴[1]!);
    결과.레벨 = `${큰.레벨},${작은.레벨}`;
    결과.키운뒤웨이브 = (await 판상태(game)).웨이브;
    const 기다림끝 = Date.now() + 60000;
    while (Date.now() < 기다림끝 && !(await 판상태(game)).웨이브.startsWith('1/')) await 쉬기(500);
    const 큰앞 = await 수(game, 큰.주소, 'PlantStatus.CurHP.Value');
    const 작은앞 = await 수(game, 작은.주소, 'PlantStatus.CurHP.Value');
    await 쉬기(잴초 * 1000);
    const 큰뒤 = await 수(game, 큰.주소, 'PlantStatus.CurHP.Value');
    const 작은뒤 = await 수(game, 작은.주소, 'PlantStatus.CurHP.Value');
    결과.L5체력줆 = String(큰뒤 < 큰앞 - 0.05);
    결과.L1체력줆 = String(작은뒤 < 작은앞 - 0.05);
    결과.값 = { 큰앞: 둘(큰앞), 큰뒤: 둘(큰뒤), 작은앞: 둘(작은앞), 작은뒤: 둘(작은뒤) };
    const 고기앞 = await 고기수(game);
    await game.key('C', { duration: 0.6 });
    await 쉬기(1200);
    결과.L5먹이고기 = 고기앞 - (await 고기수(game));
    결과.L5먹인 = await 수(game, 큰.주소, 'PlantStatus.MeatNum.Value');
    await 튜토리얼로걷기(game, 작은.x - 0.5, 작은.z, 4, 0.3);
    let 끝글 = '';
    const 끝한도 = Date.now() + 120000;
    while (Date.now() < 끝한도 && 끝글 === '') {
      await 쉬기(400);
      끝글 = await 끝글읽기(game);
    }
    결과.끝글 = 끝글;
    const 앞 = await 고기수(game);
    await game.key('F');
    await 쉬기(1000);
    결과.끝뒤회수 = (await 고기수(game)) - 앞;
  } catch (e) {
    결과.끊김 = String(e).slice(0, 120);
  }
  return { 재만: 결과 };
}

export async function 설정재기(game: GameDriver, 누름 = 1, 지난값: number | null = null) {
  const 판장면 = await 장면(game);
  if (판장면 !== 'MainMenu') await 메인으로(game);
  const 곳 = '/MainMenu UI Canvas/SettingPanel/Contents/GamePlayScroll/Viewport/Content/GamePlay';
  const 마스터 = async () => Number(String(await game.get(`${곳}/Sound/Contents/Master/Text[1]`, 'TMPro.TextMeshProUGUI.text').catch(async () => (await game.findAll(`${곳}/Sound/Contents/Master/Text[1]`).catch(() => []) as { text?: string }[])[0]?.text ?? 'NaN')));
  await game.click('SettingBtn');
  await 쉬기(1000);
  const 앞 = await 마스터();
  const 토글 = String(await game.get(`${곳}/Account/Contents/Submit/Toggle`, 'Toggle.isOn').catch(() => '?')).toLowerCase();
  for (let i = 0; i < Math.abs(누름); i++) {
    await game.key(누름 > 0 ? 'RightArrow' : 'LeftArrow');
    await 쉬기(400);
  }
  const 뒤 = await 마스터();
  await game.key('Escape');
  await 쉬기(800);
  return { 재설: { 앞, 뒤, 한칸: 누름 === 0 ? null : (뒤 - 앞) / 누름, 토글, ...(지난값 === null ? {} : { 남음: String(앞 === 지난값) }), 닫은뒤장면: await 장면(game) } };
}

export async function 유령빠르기재기(game: GameDriver, 기다림초 = 10, 재는초 = 2) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재빠: { 못들어감: `장면 ${판.장면}` } };
  const 한도 = Date.now() + 40000;
  while (Date.now() < 한도 && !(await 판상태(game)).웨이브.startsWith('1/')) await 쉬기(500);
  await 쉬기(기다림초 * 1000);
  const 앞 = await 악마들(game);
  const 앞때 = Date.now();
  await 쉬기(재는초 * 1000);
  const 뒤 = await 악마들(game);
  const 걸린 = (Date.now() - 앞때) / 1000;
  const 빠르기들: number[] = [];
  for (const a of 앞) {
    const b = 뒤.find((x) => x.주소 === a.주소);
    if (b) 빠르기들.push(거리([a.x, a.z], [b.x, b.z]) / 걸린);
  }
  const 움직임 = 빠르기들.filter((v) => v > 1).sort((a, b) => a - b);
  const 가운데 = 움직임[Math.floor(움직임.length / 2)] ?? NaN;
  return { 재빠: { 수: 움직임.length, 가운데: 둘(가운데), 반쯤: Math.round(가운데 * 2) / 2, 최대: 둘(움직임.at(-1) ?? NaN) } };
}

export async function 무기보기(game: GameDriver) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재무: { 못들어감: `장면 ${판.장면}` } };
  await 쉬기(1500);
  const 번호 = await 수(game, 주소.고양이, 'GraphicsHandler.weaponGraphicIndex.Value');
  const 고양이 = String(await game.get(주소.고양이, 'PlayerStatus.Data.name').catch(() => '?'));
  return { 재무: { 번호, 고양이, 범위안: String(번호 >= 0 && 번호 <= 4) } };
}

export async function 튜토리얼심기판정(game: GameDriver) {
  const 과제값 = await 튜토리얼과제(game, false);
  if (과제값.못들어감 !== undefined || 과제값.막힌과제 !== undefined) return { 튜판: { 못들어감: JSON.stringify(과제값).slice(0, 200) } };
  const 읽기 = async (이름: string, x: number, z: number) => {
    const v = (await 한곳판정(game, 이름, x, z)) as Record<string, unknown>;
    return { 닿음: String(v.닿음), IsPlantable: String(v.IsPlantable), IsPositionFree: String(v.IsPositionFree), IsArroundLumikantle: String(v.IsArroundLumikantle), 미리보기자리: v.미리보기자리 ?? null };
  };
  return { 튜판: { 빈땅: await 읽기('튜 빈 땅', 28.2, 8.0), 길위: await 읽기('튜 길 위', 25.1, 14.6), 세계수곁: await 읽기('튜 세계수 곁', 26.9, 36.7) } };
}

export async function 켠직후글(game: GameDriver, 초 = 8) {
  const 곳 = '/MainMenu UI Canvas/Buttons/QuickStartBtn/Text (TMP)';
  const 읽기 = async () => (((await game.findAll(곳).catch(() => [])) as { text?: string }[])[0]?.text ?? '');
  const 본: string[] = [];
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    const t = await 읽기();
    if (t !== '' && 본.at(-1) !== t) 본.push(t);
    await 쉬기(200);
  }
  return { 재언: { 처음: 본[0] ?? '', 끝: 본.at(-1) ?? '', 차례: 본.join('>') } };
}

export async function 불꽃둘레재기(game: GameDriver, 꽃자리: [number, number] = [25.6, 27.0], 장넘김 = 2, 잴초 = 40) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재불: { 못들어감: `장면 ${판.장면}` } };
  await 걸어가기(game, 꽃자리[0], 꽃자리[1], 6, 0.4);
  const 심음 = await 심기(game, 장넘김);
  await 쉬기(400);
  const p = await 가까운식물(game, 꽃자리);
  if (!심음.심음 || p === null) return { 재불: { 못심음: true } };
  await 걸어가기(game, 16, 35, 6, 0.6);
  const 한도 = Date.now() + 40000;
  while (Date.now() < 한도 && !(await 판상태(game)).웨이브.startsWith('1/')) await 쉬기(500);
  await 쉬기(12000);
  const 앞 = await 악마들(game);
  const 앞때 = Date.now();
  await 쉬기(2000);
  const 뒤 = await 악마들(game);
  const 걸린 = (Date.now() - 앞때) / 1000;
  const 빠르기들 = 앞.flatMap((a) => { const b = 뒤.find((x) => x.주소 === a.주소); return b ? [거리([a.x, a.z], [b.x, b.z]) / 걸린] : []; }).filter((v) => v > 1).sort((a, b) => a - b);
  const 체력 = new Map<string, number>();
  const 같이: { 수: number; 사이: number }[] = [];
  const 끝 = Date.now() + 잴초 * 1000;
  while (Date.now() < 끝) {
    const 곁 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], [p.x, p.z]) < 9);
    const 맞음: { x: number; z: number }[] = [];
    for (const a of 곁) {
      const hp = await 수(game, a.주소, 'MonsterNetworkHP.HP.Value');
      const 전 = 체력.get(a.주소);
      if (전 !== undefined && hp < 전 - 0.5) 맞음.push({ x: a.x, z: a.z });
      체력.set(a.주소, hp);
    }
    if (맞음.length >= 2) 같이.push({ 수: 맞음.length, 사이: 둘(Math.max(...맞음.flatMap((m) => 맞음.map((n) => 거리([m.x, m.z], [n.x, n.z]))))) });
  }
  return { 재불: { 종류: p.종류, 같이맞음: String(같이.length >= 1), 같이: 같이.slice(0, 6), 유령빠르기: { 수: 빠르기들.length, 가운데: 둘(빠르기들[Math.floor(빠르기들.length / 2)] ?? NaN), 반쯤: Math.round((빠르기들[Math.floor(빠르기들.length / 2)] ?? NaN) * 2) / 2 } } };
}
