import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 피해재기 } from './hit.helper.js';
import { 걸어가기, 거리, 바닥고기, 쉬기, 스테이지로, 심긴식물, 심기, 악마들, 오른쪽보기, 위치, 장면, 주소, 판상태, type 식물 } from './stage.helper.js';

const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
const 글 = async (game: GameDriver, 곳: string, 칸: string) => String(await game.get(곳, 칸).catch(() => '?'));

async function 들어가기(game: GameDriver, 맵: string) {
  if ((await game.findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])).length > 0) {
    await game.key('F');
    await 쉬기(400);
  }
  if ((await 장면(game)) !== 'CharSelectLocal') await 로비로(game);
  return 스테이지로(game, 맵);
}

async function 가까운식물(game: GameDriver, 자리: [number, number]): Promise<식물 | null> {
  const 모두 = await 심긴식물(game);
  모두.sort((a, b) => 거리(자리, [a.x, a.z]) - 거리(자리, [b.x, b.z]));
  return 모두[0] ?? null;
}

async function 키누른자리(game: GameDriver, 키: string, 초: number) {
  const 앞 = await 위치(game);
  await game.key(키, { duration: 초 });
  await 쉬기(150);
  const 뒤 = await 위치(game);
  return { dx: 뒤[0] - 앞[0], dz: 뒤[1] - 앞[1] };
}

export async function 첫맵값(game: GameDriver, 심을: [number, number] = [16.8, 29.9]) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 못들어감: `장면 ${판.장면} 맵 ${판.맵 ?? 'null'}` };
  const s0 = await 판상태(game);
  const 처음 = {
    장면: await 장면(game),
    맵: 판.맵,
    고기: s0.고기,
    세계수: s0.세계수,
    웨이브: s0.웨이브,
    고양이: await 글(game, 주소.고양이, 'PlayerStatus.Data.name'),
    악마: await 글(game, 주소.고양이, 'PlayerStatus.IsDevil.Value'),
    최대스태미나: await 수(game, 주소.고양이, 'PlayerMovement.MaxStamina'),
  };
  const 위 = await 키누른자리(game, 'UpArrow', 0.3);
  const 왼 = await 키누른자리(game, 'LeftArrow', 0.5);
  const 오른 = await 키누른자리(game, 'RightArrow', 0.3);
  const 이동 = { 위로z늘음: 위.dz > 0.3, 왼쪽x줆: 왼.dx < -0.3, 오른쪽x늘음: 오른.dx > 0.3 };
  const 간 = await 걸어가기(game, 심을[0], 심을[1], 6, 0.4);
  const 고기앞 = (await 판상태(game)).고기;
  const 심음 = await 심기(game);
  await 쉬기(400);
  const 고기뒤 = (await 판상태(game)).고기;
  const 나 = await 위치(game);
  const p = await 가까운식물(game, 나);
  const 심기값 = { 닿음: 간.닿음, 됐다: 심음.심음, 줄음: 고기앞 - 고기뒤, 종류: p?.종류 ?? null, 레벨: p?.레벨 ?? null };
  if (p === null) return { 처음, 이동, 심기: 심기값 };
  const 식물처음 = {
    최대체력: await 수(game, p.주소, 'PlantStatus.MaxHP'),
    초당줆: await 수(game, p.주소, 'PlantStatus.HPConsumeSpeed'),
  };
  await 걸어가기(game, p.x - 1.3, p.z, 5, 0.35);
  await 오른쪽보기(game);
  const 먹이앞 = (await 판상태(game)).고기;
  let 레벨 = p.레벨;
  for (let i = 0; i < 6 && 레벨 === p.레벨; i++) {
    await game.key('C', { duration: 0.6 });
    await 쉬기(500);
    레벨 = (await 가까운식물(game, [p.x, p.z]))?.레벨 ?? 레벨;
  }
  await 쉬기(500);
  const 먹이뒤 = (await 판상태(game)).고기;
  const 먹이 = { 레벨: `${p.레벨}→${레벨}`, 먹인: 먹이앞 - 먹이뒤 };
  const q = await 가까운식물(game, [p.x, p.z]);
  await 걸어가기(game, p.x - 0.5, p.z, 4, 0.25);
  const 회수앞 = (await 판상태(game)).고기;
  const 체력비 = q === null ? NaN : (await 수(game, q.주소, 'PlantStatus.CurHP.Value')) / 식물처음.최대체력;
  await game.key('F');
  await 쉬기(800);
  const 회수뒤 = (await 판상태(game)).고기;
  const 남은식물 = (await 심긴식물(game)).length;
  const 회수 = { 레벨: q?.레벨 ?? null, 돌려받음: 회수뒤 - 회수앞, 체력비: Number(체력비.toFixed(3)), 남은식물 };
  const 쿨앞 = await 수(game, 주소.고양이, 'PlayerStatus.BombCoolTime');
  await game.key('Q');
  await 쉬기(300);
  const 쿨뒤 = await 수(game, 주소.고양이, 'PlayerStatus.BombCoolTime');
  const 폭탄 = { 앞: 쿨앞, 뒤: Number(쿨뒤.toFixed(2)), 쿨정수: Math.ceil(쿨뒤) };
  const 스앞 = await 수(game, 주소.고양이, 'PlayerMovement.CurStamina');
  await game.keyDown('LeftArrow');
  await 쉬기(200);
  await game.keyDown('Space');
  await 쉬기(1200);
  await game.keyUp('Space');
  await game.keyUp('LeftArrow');
  const 스뒤 = await 수(game, 주소.고양이, 'PlayerMovement.CurStamina');
  const 스태미나 = { 앞: Number(스앞.toFixed(2)), 뒤: Number(스뒤.toFixed(2)), 달리면줆: 스뒤 < 스앞 - 0.3 };
  return { 처음, 이동, 심기: 심기값, 식물처음, 먹이, 회수, 폭탄, 스태미나, 끝: await 판상태(game) };
}

async function 결과창글(game: GameDriver): Promise<string[]> {
  const 모두 = (await game.findAll('//*[@name=RivalryResult]//*').catch(() => [])) as { path: string; text?: string; active?: false }[];
  return 모두.filter((o) => o.active !== false && typeof o.text === 'string' && o.text.trim() !== '').map((o) => `${o.path.split('/').slice(-2).join('/')}=${(o.text as string).replace(/<[^>]*>/g, '').trim()}`);
}

export async function 무방비판(game: GameDriver, 한도초 = 150) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 못들어감: `장면 ${판.장면} 맵 ${판.맵 ?? 'null'}` };
  const 시작 = Date.now();
  const 본 = new Map<string, [number, number]>();
  let 웨이브시작 = 0;
  let 진때 = 0;
  let 유령최대 = NaN;
  let 유령이름 = '';
  let 마지막: Awaited<ReturnType<typeof 판상태>> | null = null;
  while (Date.now() - 시작 < 한도초 * 1000) {
    const s = await 판상태(game);
    마지막 = s;
    if (웨이브시작 === 0 && s.웨이브.startsWith('1/')) 웨이브시작 = Date.now();
    if (s.끝) {
      진때 = Date.now();
      break;
    }
    for (const a of await 악마들(game)) {
      if (본.has(a.주소)) continue;
      본.set(a.주소, [a.x, a.z]);
      if (Number.isNaN(유령최대)) {
        유령최대 = await 수(game, a.주소, 'MonsterAI.TypeData.MaxHP');
        유령이름 = a.주소.split('/').pop() ?? '';
      }
    }
    await 쉬기(300);
  }
  const 나온 = [...본.values()];
  const 출현 = { 모두: 나온.length, 왼쪽: 나온.filter((p) => p[0] < 20).length, 오른쪽: 나온.filter((p) => p[0] >= 20).length };
  const 진초 = 진때 === 0 || 웨이브시작 === 0 ? null : Math.round((진때 - 웨이브시작) / 1000);
  const 끝값 = { 세계수: 마지막?.세계수 ?? null, 처치: 마지막?.처치 ?? null, 웨이브: 마지막?.웨이브 ?? null };
  if (진때 === 0) return { 진: false, 출현, 유령최대, 유령이름, 끝값 };
  let 결과글: string | null = null;
  let 계속안내 = false;
  const 끝시작 = Date.now();
  while (Date.now() - 끝시작 < 20_000 && 결과글 === null) {
    const t = await game.text('/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt').catch(() => null);
    if (t !== null && t.trim() !== '') 결과글 = t.replace(/<[^>]*>/g, '').trim();
    else if ((await game.find('/BossRoomHudCanvas/EndingUIRoot/EndingUI/CeremonyContinueGuide').catch(() => null)) !== null) {
      계속안내 = true;
      await game.key('Return');
    }
    await 쉬기(700);
  }
  let 창: string[] = [];
  for (let i = 0; i < 12 && 창.length === 0; i++) {
    await 쉬기(700);
    창 = await 결과창글(game);
  }
  const 시간글 = 창.find((x) => /\d\d:\d\d\.\d\d/.test(x)) ?? null;
  const 클리어초 = 시간글 === null ? null : Number(시간글.match(/(\d\d):(\d\d)\.\d\d/)?.[1]) * 60 + Number(시간글.match(/(\d\d):(\d\d)\.\d\d/)?.[2]);
  return { 진: true, 진초, 결과글, 계속안내, 클리어초, 출현, 유령최대, 유령이름, 끝값, 창: 창.slice(0, 30) };
}

const 미리보기주소 = "//*[contains(@name,'_Preview(Clone)')]";

async function 미리보기값(game: GameDriver) {
  const 모두 = (await game.findAll(미리보기주소).catch(() => [])) as { path: string }[];
  const 곳 = 모두[0]?.path;
  if (곳 === undefined) return null;
  return {
    이름: 곳.split('/').pop() ?? '',
    간격: await 수(game, 곳, 'PlantPreview.TypeData.AttackTime'),
    사거리: await 수(game, 곳, 'PlantPreview.TypeData.AttackRange'),
    피해: await 수(game, 곳, 'PlantPreview.TypeData.Damage'),
    체력: await 수(game, 곳, 'PlantPreview.TypeData.MaxHP'),
  };
}

export async function 첫맵값둘(game: GameDriver, 심을: [number, number] = [16.8, 29.9], 한도초 = 75) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 못들어감: `장면 ${판.장면} 맵 ${판.맵 ?? 'null'}` };
  const 시작 = Date.now();
  const 출현기곳 = '/MonsterPath_bossroom3/MonsterSpawner';
  const 출현기 = {
    준비초: await 수(game, 출현기곳, 'MonsterSpawner.PreTime'),
    길수: await 수(game, 출현기곳, 'MonsterSpawner.LaneCount'),
    시작고기: await 수(game, 출현기곳, 'MonsterSpawner.StartMeat'),
  };
  await 걸어가기(game, 심을[0], 심을[1], 6, 0.4);
  const 미리: Record<string, unknown> = {};
  await game.key('X');
  await 쉬기(600);
  for (let i = 0; i < 3; i++) {
    const v = await 미리보기값(game);
    if (v !== null) 미리[v.이름.replace(/_Level_1_Preview\(Clone\)$/, '')] = v;
    if (i < 2) {
      await game.key('E');
      await 쉬기(500);
    }
  }
  const 고기앞 = (await 판상태(game)).고기;
  await game.key('X');
  await 쉬기(900);
  const 나 = await 위치(game);
  const p = await 가까운식물(game, 나);
  const 불꽃 = p === null ? null : {
    종류: p.종류,
    피해: await 수(game, p.주소, 'PlantStatus.TypeData.Damage'),
    사거리: await 수(game, p.주소, 'PlantStatus.TypeData.AttackRange'),
    간격: await 수(game, p.주소, 'PlantStatus.TypeData.AttackTime'),
    심기값: await 수(game, p.주소, 'PlantStatus.TypeData.ConstructMeatnum'),
    회수값: await 수(game, p.주소, 'PlantStatus.TypeData.ReturnMeatnum'),
    둘레: await 수(game, p.주소, 'PlantStatus.TypeData.ColRange'),
    줄음: 고기앞 - (await 판상태(game)).고기,
  };
  let 회수L1: Record<string, number> | null = null;
  if (p !== null) {
    await 걸어가기(game, p.x - 1.3, p.z, 4, 0.35);
    await 걸어가기(game, p.x - 0.5, p.z, 3, 0.25);
    const 체력 = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
    const 앞 = (await 판상태(game)).고기;
    await game.key('F');
    await 쉬기(800);
    회수L1 = { 체력: Number(체력.toFixed(3)), 돌려받음: (await 판상태(game)).고기 - 앞, 올림체력: Math.ceil(체력), 거리: Number(거리(await 위치(game), [p.x, p.z]).toFixed(2)) };
  }
  const 남은초 = Math.min(25, Math.max(10, 한도초 - (Date.now() - 시작) / 1000 - 15));
  const 친 = await 피해재기(game, 2, 남은초, null);
  let 줍기: Record<string, number> | null = null;
  const 고기들 = await 바닥고기(game);
  if (고기들.length > 0) {
    const 나2 = await 위치(game);
    고기들.sort((a, b) => 거리(나2, a) - 거리(나2, b));
    const g = 고기들[0];
    const 둘레 = 고기들.filter((h) => 거리(g, h) < 2).length;
    const 앞 = (await 판상태(game)).고기;
    const 간 = await 걸어가기(game, g[0], g[1], 6, 0.5);
    await 쉬기(500);
    줍기 = { 닿음: 간.닿음 ? 1 : 0, 둘레고기: 둘레, 늘음: (await 판상태(game)).고기 - 앞 };
  }
  return { 출현기, 미리, 불꽃, 회수L1, Z피해: 친.Z피해 ?? null, 공격값: 친.공격값, 줍기, 끝: await 판상태(game) };
}

async function 미리이름(game: GameDriver): Promise<string> {
  const 모두 = (await game.findAll(미리보기주소).catch(() => [])) as { path: string }[];
  return (모두[0]?.path.split('/').pop() ?? '').replace(/_Level_1_Preview\(Clone\)$/, '');
}

export async function 첫맵값셋(game: GameDriver, 심을: [number, number] = [16.8, 29.9]) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 못들어감: `장면 ${판.장면} 맵 ${판.맵 ?? 'null'}` };
  for (let i = 0; i < 10 && (await game.find('/LoadingScreen/Logo').catch(() => null)) !== null; i++) await 쉬기(400);
  await 쉬기(800);
  await game.key('Escape');
  await 쉬기(700);
  const 단추 = ((await game.findAll('/BossRoomHudCanvas/PauseRootPanel/PauseWindow/ButtonsLayout/*').catch(() => [])) as { path: string; active?: false }[]).filter((o) => o.active !== false).map((o) => o.path.split('/').pop() ?? '');
  const 멈춘시간 = (await 판상태(game)).시간;
  await 쉬기(1500);
  const 멈춘뒤시간 = (await 판상태(game)).시간;
  await game.click('/BossRoomHudCanvas/PauseRootPanel/PauseWindow/ButtonsLayout/ToReturnBtn');
  await 쉬기(600);
  const 일시정지 = { 단추수: 단추.length, 단추: 단추.join(','), 시간그대로: 멈춘시간 === 멈춘뒤시간 };
  await 걸어가기(game, 심을[0], 심을[1], 6, 0.4);
  await game.key('X');
  await 쉬기(600);
  const 카드 = [await 미리이름(game)];
  for (const 키 of ['E', 'Q', 'Q']) {
    await game.key(키);
    await 쉬기(500);
    카드.push(await 미리이름(game));
  }
  const 앞 = (await 판상태(game)).고기;
  await game.key('X');
  await 쉬기(900);
  const p = await 가까운식물(game, await 위치(game));
  const 심음 = { 종류: p?.종류 ?? null, 줄음: 앞 - (await 판상태(game)).고기 };
  let 회수멀리: Record<string, number> | null = null;
  let 회수가까이: Record<string, number> | null = null;
  if (p !== null) {
    await 걸어가기(game, p.x - 1.3, p.z, 4, 0.2);
    const a = (await 판상태(game)).고기;
    const d1 = 거리(await 위치(game), [p.x, p.z]);
    await game.key('F');
    await 쉬기(800);
    회수멀리 = { 거리: Number(d1.toFixed(2)), 돌려받음: (await 판상태(game)).고기 - a, 남은식물: (await 심긴식물(game)).length };
    await 걸어가기(game, p.x - 0.5, p.z, 3, 0.25);
    const b = (await 판상태(game)).고기;
    const d2 = 거리(await 위치(game), [p.x, p.z]);
    await game.key('F');
    await 쉬기(800);
    회수가까이 = { 거리: Number(d2.toFixed(2)), 돌려받음: (await 판상태(game)).고기 - b, 남은식물: (await 심긴식물(game)).length };
  }
  await 걸어가기(game, 심을[0], 심을[1], 4, 0.4);
  await game.key('X');
  await 쉬기(500);
  await game.key('X');
  await 쉬기(800);
  const q = await 가까운식물(game, await 위치(game));
  let 알림: string | null = null;
  let 웨이브전체력 = NaN;
  const 끝 = Date.now() + 25_000;
  while (Date.now() < 끝) {
    const s = await 판상태(game);
    if (s.시간 === '1s' && 알림 === null) 알림 = ((await game.text('//*[@name=StartMessageText]').catch(() => '')) || '').replace(/<[^>]*>/g, '').trim() || null;
    if (s.웨이브.startsWith('1/')) break;
    if (q !== null) 웨이브전체력 = await 수(game, q.주소, 'PlantStatus.CurHP.Value');
    await 쉬기(250);
  }
  await 쉬기(8000);
  const 웨이브중체력 = q === null ? NaN : await 수(game, q.주소, 'PlantStatus.CurHP.Value');
  return {
    일시정지,
    카드: 카드.join('>'),
    E뒤: 카드[1],
    심음,
    회수멀리,
    회수가까이,
    알림,
    체력: { 웨이브전: Number(웨이브전체력.toFixed(3)), 웨이브8초뒤: Number(웨이브중체력.toFixed(3)), 웨이브전그대로: 웨이브전체력 === 5, 웨이브중줆: 웨이브중체력 < 5 },
  };
}
