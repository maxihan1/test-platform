import type { GameDriver } from '@platform/kit';

import { 걸어가기, 거리, 더, 쉬기, 심긴식물, 악마들, 위치, 판상태 } from './stage.helper.js';

const 짧게 = (주소: string) => 주소.replace(/^.*\//, '').replace('(Clone)', '');

async function 보스찾기(game: GameDriver) {
  return (await 악마들(game)).find((m) => /boss/i.test(m.주소)) ?? null;
}

async function 값(game: GameDriver, 주소: string, 칸: string) {
  return String(await game.get(주소, 칸).catch(() => '?'));
}

export async function 보스보기(game: GameDriver, 초 = 30, 사이ms = 300) {
  const 시작 = Date.now();
  const 줄: string[] = [];
  let 앞 = '';
  let 처음보스: number | null = null;
  while (Date.now() - 시작 < 초 * 1000) {
    const t = (Date.now() - 시작) / 1000;
    const 상태 = await 판상태(game);
    if (상태.끝) {
      줄.push(`${t.toFixed(1)}s 끝 나무${상태.세계수}`);
      break;
    }
    const 보스 = await 보스찾기(game);
    if (보스 && 처음보스 === null) 처음보스 = t;
    const 효과 = ((await 더(game).findAll("//*[contains(@name,'StunEffect')]").catch(() => [])) as { path: string; active?: false }[]).filter((o) => o.active !== false).map((o) => o.path);
    const 표: string[] = [];
    for (const p of await 심긴식물(game)) {
      const 표시 = await 값(game, p.주소, 'PlantAI.m_IsStunMarked');
      const 기절 = 효과.some((e) => e.startsWith(`${p.주소}/`) && /StunEffect$/.test(e) && !/Mark/.test(e));
      const 표시효과 = 효과.some((e) => e.startsWith(`${p.주소}/`) && /Mark/.test(e));
      if (표시 === 'true' || 기절 || 표시효과) 표.push(`${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}${표시 === 'true' ? ' 표시' : ''}${표시효과 ? ' 표시효과' : ''}${기절 ? ' 기절' : ''}`);
    }
    const 보스글 = 보스 ? `보스 ${await 값(game, 보스.주소, 'MonsterNetworkHP.HP.Value')} @${보스.x.toFixed(1)},${보스.z.toFixed(1)} 기절${await 값(game, 보스.주소, 'MonsterAI.IsStunned')}` : '보스 없음';
    const 다른효과 = 효과.filter((e) => !e.includes('_Level')).map(짧게);
    const 지금 = `${보스글} | 식물 ${표.join(' / ') || '-'} | 효과 ${다른효과.length}`;
    if (지금.replace(/보스 [\d.]+ @[\d.,-]+/, '') !== 앞) {
      줄.push(`${t.toFixed(1)}s w${상태.웨이브} 나무${상태.세계수} ${지금}`);
      앞 = 지금.replace(/보스 [\d.]+ @[\d.,-]+/, '');
    }
    await 쉬기(사이ms);
  }
  return { 처음보스, 줄: 줄.slice(-50), 식물: (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`) };
}

async function 바라보기(game: GameDriver, 나: [number, number], 곳: [number, number]) {
  const vx = 곳[0] - 나[0];
  const vz = 곳[1] - 나[1];
  await game.key(Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'RightArrow' : 'LeftArrow') : vz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.06 });
}

export async function 보스폭탄(game: GameDriver, 번 = 3, 떨어짐 = 5, 쉼ms = 2500) {
  const 줄: string[] = [];
  for (let i = 0; i < 번; i++) {
    const 보스 = await 보스찾기(game);
    if (!보스) {
      줄.push(`${i} 보스 없음`);
      break;
    }
    const 설곳: [number, number] = [보스.x, Math.max(보스.z - 떨어짐, 24.5)];
    const 간 = await 걸어가기(game, 설곳[0], 설곳[1], 5, 0.6);
    const 나 = await 위치(game);
    const 지금보스 = (await 보스찾기(game)) ?? 보스;
    await 바라보기(game, 나, [지금보스.x, 지금보스.z]);
    const 곁 = (await 악마들(game)).filter((m) => 거리(나, [m.x, m.z]) < 11);
    const 체력앞 = await 값(game, 지금보스.주소, 'MonsterNetworkHP.HP.Value');
    await game.key('Q');
    const 던진때 = Date.now();
    let 보스기절ms: number | null = null;
    const 기절한 = new Map<string, number>();
    while (Date.now() - 던진때 < 3500) {
      for (const m of 곁) {
        if (기절한.has(m.주소) || (m.주소 === 지금보스.주소 && 보스기절ms !== null)) continue;
        if ((await 값(game, m.주소, 'MonsterAI.IsStunned')) === 'true') {
          if (m.주소 === 지금보스.주소) 보스기절ms = Date.now() - 던진때;
          else 기절한.set(m.주소, Date.now() - 던진때);
        }
      }
    }
    const 체력뒤 = await 값(game, 지금보스.주소, 'MonsterNetworkHP.HP.Value');
    const 다른 = 곁.filter((m) => m.주소 !== 지금보스.주소);
    줄.push(`${i} 나${나.map((v) => v.toFixed(1)).join(',')}${간.닿음 ? '' : '(못감)'} 보스${지금보스.x.toFixed(1)},${지금보스.z.toFixed(1)} 거리${거리(나, [지금보스.x, 지금보스.z]).toFixed(1)} 보스기절${보스기절ms ?? '없음'} 보스체력${체력앞}→${체력뒤} 곁${다른.length} 곁기절${다른.filter((m) => 기절한.has(m.주소)).map((m) => `${짧게(m.주소)}@${거리(나, [m.x, m.z]).toFixed(1)}:${기절한.get(m.주소)}`).join(' ') || '없음'}`);
    await 쉬기(쉼ms);
  }
  const 상태 = await 판상태(game);
  return { 줄, 상태 };
}
