import type { GameDriver } from '@platform/kit';

import { 캐릭터선택으로 } from './play.helper.js';
import { 걸어가기, 거리, 오른쪽보기, 쉬기, 스테이지로, 심긴식물, 여러곳심기, 위치, 장면, 주소, 판상태, 더, type 식물 } from './stage.helper.js';

export async function 들어가기(game: GameDriver, 맵 = '소심한 눈사람') {
  if ((await 장면(game)) === 'MainMenu') {
    await game.click('QuickStartBtn');
    await 쉬기(1000);
  }
  return { 들어감: await 캐릭터선택으로(game), 맵 };
}

const 카드로가는키: Record<string, string[]> = {
  '불 꽃': [],
  '쌍둥이 꽃': ['RightArrow'],
  '눈 버섯': ['RightArrow', 'RightArrow'],
  독뿡이: ['DownArrow'],
  아기별꽃: ['DownArrow', 'RightArrow'],
};

async function 켜진카드이름(game: GameDriver): Promise<string> {
  const 모두 = ((await game.findAll('//*[@name=PlantInfo]//*', { inactive: true })) as { path: string; text?: string; active?: false }[]).filter((o) => o.active !== false);
  return 모두.find((o) => /PlantInfo\/[^/]+\/Text$/.test(o.path))?.text ?? '';
}

export async function 식물셋(game: GameDriver, 이름들: string[] = ['아기별꽃', '쌍둥이 꽃', '불 꽃'], 첫칸 = 0, 커서 = 0) {
  const 줄: string[] = [];
  for (let 칸 = 첫칸; 칸 < 첫칸 + 이름들.length; 칸++) {
    if ((await 켜진카드이름(game)) === '') {
      for (; 커서 < 칸; 커서++) {
        await game.key('RightArrow');
        await 쉬기(300);
      }
      await game.key('Return');
      await 쉬기(900);
    }
    const 처음 = await 켜진카드이름(game);
    for (const 키 of 카드로가는키[이름들[칸 - 첫칸]] ?? []) {
      await game.key(키);
      await 쉬기(400);
    }
    const 지금 = await 켜진카드이름(game);
    await game.key('Return');
    await 쉬기(900);
    줄.push(`칸${칸} 처음 ${처음} → ${지금}`);
  }
  return 줄;
}

export async function 들어가심기(game: GameDriver, 자리들: [number, number][], 장넘김들: number[] = [], 맵 = '소심한 눈사람') {
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 판 };
  const 처음 = await 판상태(game);
  const 심음 = await 여러곳심기(game, 자리들, 0, 장넘김들);
  return { 처음고기: 처음.고기, 심음: 심음.결과, 상태: 심음.상태 };
}

export async function 심기들(game: GameDriver, 자리들: [number, number][], 장넘김들: number[] = [], 거쳐: [number, number] | null = null) {
  if (거쳐) await 걸어가기(game, 거쳐[0], 거쳐[1], 5, 0.6);
  const 심음 = await 여러곳심기(game, 자리들, 0, 장넘김들);
  return { 심음: 심음.결과, 상태: 심음.상태 };
}

async function 식물값(game: GameDriver, p: 식물) {
  const 수 = async (칸: string) => Number(await game.get(p.주소, 칸).catch(() => NaN));
  const 체력 = await 수('PlantStatus.CurHP.Value');
  const 최대 = await 수('PlantStatus.MaxHP');
  return { 체력, 최대, 비율: 체력 / 최대, 먹인: await 수('PlantStatus.MeatNum.Value') };
}

export async function 식물보기(game: GameDriver) {
  const 줄: string[] = [];
  for (const p of await 심긴식물(game)) {
    const v = await 식물값(game, p);
    줄.push(`${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)} 체력${v.체력.toFixed(2)}/${v.최대} 먹인${v.먹인} ${p.주소}`);
  }
  return { 줄, 상태: await 판상태(game) };
}

export async function 먹이한번(game: GameDriver, 식물x: number, 식물z: number, 누름초 = 1) {
  const 식물들 = await 심긴식물(game);
  식물들.sort((a, b) => 거리([식물x, 식물z], [a.x, a.z]) - 거리([식물x, 식물z], [b.x, b.z]));
  const p = 식물들[0];
  if (!p || 거리([식물x, 식물z], [p.x, p.z]) > 1) return { 됐다: false, 까닭: '그 자리에 식물 없음' };
  const 간 = await 걸어가기(game, p.x - 1.3, p.z, 6, 0.35);
  if (!간.닿음) return { 됐다: false, 까닭: `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}` };
  await 오른쪽보기(game);
  const 고기앞 = (await 판상태(game)).고기;
  const 앞 = await 식물값(game, p);
  const 쌓임앞 = Number(await game.get(주소.고양이, 'PlayerStatus.GrowthFeedCount').catch(() => NaN));
  await game.key('C', { duration: 누름초 });
  await 쉬기(600);
  const 고기뒤 = (await 판상태(game)).고기;
  const 뒤 = await 식물값(game, p);
  const 쌓임뒤 = Number(await game.get(주소.고양이, 'PlayerStatus.GrowthFeedCount').catch(() => NaN));
  const 레벨뒤 = (await 심긴식물(game)).find((q) => 거리([q.x, q.z], [p.x, p.z]) < 0.5)?.레벨 ?? NaN;
  return {
    됐다: true,
    식물: `${p.종류}${p.레벨}`,
    고기있나: 고기앞 > 0 ? '있음' : '없음',
    구간: 고기앞 <= 0 ? '고기없음' : 앞.비율 < 0.8 ? '80아래' : '80위',
    체력늘음: 뒤.체력 > 앞.체력 + 0.01,
    먹인늘음: 뒤.먹인 > 앞.먹인,
    고기줆: 고기뒤 < 고기앞,
    고기: `${고기앞}→${고기뒤}`,
    체력: `${앞.체력.toFixed(2)}→${뒤.체력.toFixed(2)}/${앞.최대}`,
    먹인: `${앞.먹인}→${뒤.먹인}`,
    쌓임: `${쌓임앞}→${쌓임뒤}`,
    레벨: `${p.레벨}→${레벨뒤}`,
  };
}

export async function 먹이여러번(game: GameDriver, 식물x: number, 식물z: number, 누름초 = 0.3, 번 = 4) {
  const 줄: string[] = [];
  for (let i = 0; i < 번; i++) {
    const 앞고기 = (await 판상태(game)).고기;
    if (앞고기 <= 0) break;
    const r = await 먹이한번(game, 식물x, 식물z, 누름초);
    줄.push(r.됐다 ? `${r.구간} 고기${r.고기} 체력${r.체력} 먹인${r.먹인} 쌓임${r.쌓임} 레벨${r.레벨}` : `못함 ${r.까닭}`);
    await 쉬기(1500);
    const 뒤고기 = (await 판상태(game)).고기;
    줄.push(`  1.5초 뒤 고기${뒤고기} 쌓임${String(await game.get(주소.고양이, 'PlayerStatus.GrowthFeedCount').catch(() => '?'))}`);
  }
  return 줄;
}

export async function 식물지켜보기(game: GameDriver, 식물x: number, 식물z: number, 한도초 = 50) {
  const 시작 = Date.now();
  const 줄: string[] = [];
  let 영된때: number | null = null;
  let 앞체력 = NaN;
  while (Date.now() - 시작 < 한도초 * 1000) {
    const 초 = (Date.now() - 시작) / 1000;
    const p = (await 심긴식물(game)).find((q) => 거리([q.x, q.z], [식물x, 식물z]) < 1);
    if (!p) {
      줄.push(`${초.toFixed(1)}s 사라짐`);
      return { 사라짐: true, 영뒤초: 영된때 === null ? null : Number((초 - 영된때).toFixed(1)), ...(영된때 === null ? {} : { 영본뒤사라짐: 'true' }), 줄 };
    }
    const 체력 = Number(await game.get(p.주소, 'PlantStatus.CurHP.Value').catch(() => NaN));
    if (영된때 === null && 체력 <= 0) 영된때 = 초;
    if (Math.abs(체력 - 앞체력) > 0.04 || Number.isNaN(앞체력) || 체력 <= 0) {
      줄.push(`${초.toFixed(1)}s ${p.종류}${p.레벨} 체력${체력.toFixed(2)}`);
      앞체력 = 체력;
    }
    await 쉬기(250);
  }
  return { 사라짐: false, 영뒤초: null, 줄: 줄.slice(-20) };
}

export async function 맵들어가읽기(game: GameDriver, 맵 = '메리 크리스마스') {
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 판 };
  const 장면이름 = await 장면(game);
  const 모두 = (await 더(game).findAll("//*[contains(@name,'PlantBlocking') or contains(@name,'MonsterPath') or contains(@name,'Lumikantle')]").catch(() => [])) as { path: string }[];
  const 읽은 = await 나눠읽기(모두.slice(0, 120), async (o) => {
    const 자리 = await 위치(game, o.path).catch(() => null);
    const 크기 = await game.get(o.path, 'Transform.localScale').catch(() => null);
    const 크 = Array.isArray(크기) ? `${Number(크기[0]).toFixed(1)}x${Number(크기[2]).toFixed(1)}` : '';
    return 자리 ? `${o.path.split('/').slice(-2).join('/')} (${자리[0].toFixed(1)},${자리[1].toFixed(1)}) ${크}` : null;
  });
  return { 장면: 장면이름, 고양이: 판.자리, 상태: await 판상태(game), 오브젝트수: 모두.length, 읽은: 읽은.filter((x) => x !== null) };
}

export async function 자식자리(game: GameDriver, 뿌리들: string[] = ['/PlantBlocking', '/PlantBlocking_Completed', '/MonsterPath_bossroom3_2']) {
  const 결과: Record<string, string[]> = {};
  for (const 뿌리 of 뿌리들) {
    const 모두 = ((await 더(game).findAll(`${뿌리}//*`).catch(() => [])) as { path: string }[]).slice(0, 80);
    const 읽은 = await 나눠읽기(모두, async (o) => {
      const 자리 = await 위치(game, o.path).catch(() => null);
      const 크기 = await game.get(o.path, 'Transform.lossyScale').catch(() => null);
      const 크 = Array.isArray(크기) ? ` ${Number(크기[0]).toFixed(1)}x${Number(크기[2]).toFixed(1)}` : '';
      return 자리 ? `${o.path.slice(뿌리.length + 1)} (${자리[0].toFixed(1)},${자리[1].toFixed(1)})${크}` : null;
    });
    결과[뿌리] = 읽은.filter((x): x is string => x !== null);
  }
  return { 결과, 세계수: await 위치(game, '/Lumikantle').catch(() => null), 고양이: await 위치(game).catch(() => null) };
}

async function 미리보기값(game: GameDriver): Promise<string> {
  const 목록 = ((await game.findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string }[]);
  if (목록.length === 0) return '미리보기없음';
  const p = 목록[0].path;
  const 칸들: string[] = [];
  for (const 칸 of ['IsPlantable', 'IsPositionFree', 'IsArroundLumikantle', 'HasEnoughMeat'])칸들.push(`${칸.replace('Is', '')}=${String(await game.get(p, `PlantPreview.${칸}`).catch(() => '?'))}`);
  return 칸들.join(' ');
}

export async function 자리심기(game: GameDriver, 자리들: [number, number][], 장넘김들: number[] = [], 거쳐들: ([number, number] | null)[] = []) {
  const 줄: string[] = [];
  for (let i = 0; i < 자리들.length; i++) {
    const [x, z] = 자리들[i];
    const 거쳐 = 거쳐들[i];
    if (거쳐) await 걸어가기(game, 거쳐[0], 거쳐[1], 6, 0.6);
    const 간 = await 걸어가기(game, x, z, 8, 0.4);
    if (!간.닿음) {
      줄.push(`${x},${z} 못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`);
      continue;
    }
    const 앞 = (await 심긴식물(game)).length;
    if ((await 미리보기값(game)) === '미리보기없음') {
      await game.key('X');
      await 쉬기(500);
    }
    for (let k = 0; k < (장넘김들[i] ?? 0); k++) {
      await game.key('E');
      await 쉬기(250);
    }
    await 쉬기(300);
    const 값 = await 미리보기값(game);
    if (값.includes('Plantable=true')) {
      await game.key('X');
      await 쉬기(900);
    }
    const 뒤 = (await 심긴식물(game)).length;
    줄.push(`${x},${z} ${뒤 > 앞 ? '심음' : '안심김'} ${값}`);
  }
  return { 줄, 상태: await 판상태(game), 식물: (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`) };
}

async function 나눠읽기<T, R>(들: T[], 일: (x: T) => Promise<R>, 동시 = 5): Promise<R[]> {
  const 결과: R[] = [];
  for (let i = 0; i < 들.length; i += 동시) 결과.push(...(await Promise.all(들.slice(i, i + 동시).map(일))));
  return 결과;
}

export async function 악마체력보기(game: GameDriver, 초 = 30, 중심x = 25, 중심z = 27, 반경 = 9) {
  const 시작 = Date.now();
  const 앞: Map<string, number> = new Map();
  const 때들: string[] = [];
  const 동시수: Record<string, number> = {};
  const 피해들: Record<string, number> = {};
  let 번 = 0;
  while (Date.now() - 시작 < 초 * 1000) {
    번++;
    const 목록 = (await 더(game).findAll("//*[contains(@name,'Monster')]")).filter((o) => /Monster\w*\(Clone\)(\[\d+\])?$/.test(o.path) && !/Effect/.test(o.path));
    const 값들 = await 나눠읽기(목록, async (o) => {
      const 자리 = await 위치(game, o.path).catch(() => null);
      if (!자리 || 거리(자리, [중심x, 중심z]) > 반경) return null;
      const hp = Number(await game.get(o.path, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
      return { 주소: o.path, 자리, hp };
    });
    const 준: string[] = [];
    for (const v of 값들) {
      if (!v || Number.isNaN(v.hp)) continue;
      const 전 = 앞.get(v.주소);
      if (전 !== undefined && v.hp < 전) {
        const d = Math.round(전 - v.hp);
        피해들[d] = (피해들[d] ?? 0) + 1;
        준.push(`${v.주소.split('/').pop()}@${v.자리[0].toFixed(1)},${v.자리[1].toFixed(1)} ${전}→${v.hp}`);
      }
      앞.set(v.주소, v.hp);
    }
    if (준.length > 0) {
      동시수[준.length] = (동시수[준.length] ?? 0) + 1;
      if (때들.length < 40) 때들.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s ${준.join(' | ')}`);
    }
  }
  return { 번, 동시수, 피해들, 때들, 상태: await 판상태(game) };
}

async function 설정창켜짐(game: GameDriver): Promise<boolean> {
  const 목록 = (await game.findAll('//*[@name=SettingExitBtn]', { inactive: true }).catch(() => [])) as { active?: false }[];
  return 목록.some((o) => o.active !== false);
}

export async function 설정창닫기(game: GameDriver) {
  const 앞 = await 설정창켜짐(game);
  await game.key('Escape');
  await 쉬기(800);
  const Esc뒤 = await 설정창켜짐(game);
  let 버튼뒤: boolean | null = null;
  if (Esc뒤) {
    await game.click('SettingExitBtn');
    await 쉬기(800);
    버튼뒤 = await 설정창켜짐(game);
  }
  return { 앞, Esc뒤, 버튼뒤 };
}

export async function 기다리기(game: GameDriver, 초 = 20) {
  await 쉬기(초 * 1000);
  return { 상태: await 판상태(game), 자리: await 위치(game) };
}
