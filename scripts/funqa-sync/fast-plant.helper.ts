// fun QA 싱크 측정용 CAT 빠른 손동작 ② 식물 · 근접 — 빠른 미리보기 심기 · 식물에 닿기 · C 먹이 · 한 대 치기
import { 고양이, 쉬기, 위치 } from '../../tests/cat/helpers/move.helper.js';
import { 악마주소들 } from '../../tests/cat/helpers/observe.helper.js';
import { 고기수 } from '../../tests/cat/helpers/plant.helper.js';
import type { GameDriver } from '@platform/kit';
import { type 점, type 식물줄, 방향, type 방향키, 수, 거리, 식물들, 한쪽으로밀기, 카드닫기, 카드열기, 팔방, 키맞추기, 멈춤, 이동, 손상태 } from './fast-move.helper.js';

export const 받침대 = "//*[@name='RivalryCeremony']";

export async function 미리보기거리재기(game: GameDriver, 종류: string): Promise<number> {
  if (손상태.미리보기거리 > 0) return 손상태.미리보기거리;
  const 미 = await 카드열기(game, 종류);
  if (미 === null) return 0.7;
  const 잰 = 거리(await 위치(game, 미), await 위치(game));
  await 카드닫기(game);
  if (잰 > 0.3 && 잰 < 1.2) 손상태.미리보기거리 = 잰;
  return 손상태.미리보기거리 > 0 ? 손상태.미리보기거리 : 0.7;
}

// 빠른 미리보기 맞추기 — 따라가기가 심을 자리까지 걸어온 뒤 부른다. 8방향 중 가장 가까운 쪽으로 자리 뒤(떨어짐 + 1.5)까지 물러났다가
// 키를 떼지 않고 u 방향키만 눌러 1.2 들어가 선다. 돌아서는 데 0.23초(초당 800도)라 마지막 걸음을 1.2 로 둬야 몸이 자리를 다 본다. 카드를 열면 미리보기가 몸 앞 떨어짐에 뜬다.
// 0.3 모자라게 서서 앞으로만 톡톡 민다(몸 방향과 같은 키라 미리보기가 안 돈다). 안 맞으면 null — 부르는 쪽이 예전 방법으로 한다
export const 팔방벡터 = (k: number): 점 => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)];
export async function 빠른미리보기(game: GameDriver, 종류: string, 자리: 점, 떨어짐: number, 까지: number): Promise<{ 미: string; 놓일: 점; 틀린거리: number; 걷기초: number; 카드초: number } | null> {
  const 시작 = Date.now();
  const 나 = await 위치(game);
  const 뒤곳 = (k: number): 점 => { const u = 팔방벡터(k); return [자리[0] - u[0] * (떨어짐 + 1.5), 자리[1] - u[1] * (떨어짐 + 1.5)]; };
  // 먼저 걸어온 방향(몸이 향한 쪽)으로 들어간다 — 그 뒤쪽은 방금 걸어온 길이라 막힘이 없다. 아무 방향이나 고르면 구조물에 막혀 시간만 쓰고 5초 마감을 넘겼다(12-11 실제 5번 심기 실패 9건 중 6건)
  const 앞 = String(await game.get(고양이, 'Transform.forward').catch(() => '')).split(',').map(Number);
  const 몸쪽 = Number.isFinite(앞[0]) && Number.isFinite(앞[2]) && Math.hypot(앞[0]!, 앞[2]!) > 0.1 ? ((Math.round(Math.atan2(앞[2]!, 앞[0]!) / (Math.PI / 4)) % 8) + 8) % 8 : -1;
  const 차례 = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => (a === 몸쪽 ? -1 : b === 몸쪽 ? 1 : 거리(나, 뒤곳(a)) - 거리(나, 뒤곳(b))));
  for (const k of 차례.slice(0, 2)) {
    if (Date.now() > 까지) return null;
    const u = 팔방벡터(k);
    const 설곳: 점 = [자리[0] - u[0] * (떨어짐 + 0.3), 자리[1] - u[1] * (떨어짐 + 0.3)];
    if (!(await 이동(game, 뒤곳(k), 0.25, 1800))) { await 멈춤(game); continue; }
    // 마지막 1.2 는 u 방향키만 누른 채 간다 — 목표 쪽으로 방향을 다시 잡으면 8방향 옆 칸으로 걸어 몸이 45도 틀어진다(12-11 옆 어긋남 0.52)
    await 키맞추기(game, 팔방(u[0], u[1]));
    손상태.움직임중 = true;
    const 마감 = Date.now() + 1000;
    let 닿음 = false;
    while (Date.now() < 마감) {
      const p = await 위치(game);
      if ((설곳[0] - p[0]) * u[0] + (설곳[1] - p[1]) * u[1] <= 0) { 닿음 = true; break; }
    }
    await 멈춤(game);
    if (!닿음) continue;
    const 걷기초 = (Date.now() - 시작) / 1000;
    const 미 = await 카드열기(game, 종류);
    if (미 === null) return null;
    const 카드초 = (Date.now() - 시작) / 1000;
    let 놓일 = await 위치(game, 미);
    const 키 = 팔방(u[0], u[1]).join('+');
    for (let 톡 = 0; 톡 < 5 && Date.now() < 까지; 톡++) {
      const 앞으로 = (자리[0] - 놓일[0]) * u[0] + (자리[1] - 놓일[1]) * u[1];
      if (앞으로 < 0.08) break;
      await game.key(키, { duration: Math.min(0.12, Math.max(0.03, 앞으로 / 3)) });
      await 쉬기(50);
      놓일 = await 위치(game, 미);
    }
    const 틀린거리 = 거리(자리, 놓일);
    // 따라가기는 0.5 넘게 어긋나면 판을 멈춘다 — 0.45 안에서만 심는다
    if (틀린거리 <= 0.45) return { 미, 놓일, 틀린거리, 걷기초, 카드초 };
    await 카드닫기(game);
  }
  return null;
}

export async function 다가가기(game: GameDriver, 대상: 점, 떨어짐: number, 남김 = 0.15): Promise<방향키 | null> {
  const 나 = await 위치(game);
  const 차례 = (Object.keys(방향) as 방향키[]).sort((a, b) => 거리(나, [대상[0] - 방향[a][0] * 떨어짐, 대상[1] - 방향[a][1] * 떨어짐]) - 거리(나, [대상[0] - 방향[b][0] * 떨어짐, 대상[1] - 방향[b][1] * 떨어짐]));
  for (const 키 of 차례) {
    const [ux, uz] = 방향[키];
    const 설곳: 점 = [대상[0] - ux * 떨어짐, 대상[1] - uz * 떨어짐];
    const 앞곳: 점 = [설곳[0] - ux, 설곳[1] - uz];
    // 설 자리 앞까지는 빠른 이동으로 간다 — 옛 눌러가기는 점마다 키를 뗐다
    const 갔다 = await 이동(game, 앞곳, 0.35, 5000);
    await 멈춤(game);
    if (!갔다) continue;
    const 옆: [number, number] = [uz, ux];
    for (let 번 = 0; 번 < 4; 번++) {
      const 자 = await 위치(game);
      const 옆차 = (설곳[0] - 자[0]) * 옆[0] + (설곳[1] - 자[1]) * 옆[1];
      if (Math.abs(옆차) <= 0.1) break;
      const 옆키 = (Object.keys(방향) as 방향키[]).find((k) => 방향[k][0] === Math.sign(옆차) * 옆[0] && 방향[k][1] === Math.sign(옆차) * 옆[1]);
      if (옆키 === undefined) break;
      await game.key(옆키, { duration: Math.min(0.1, Math.max(0.03, Math.abs(옆차) / 5)) });
      await 쉬기(100);
    }
    if (await 한쪽으로밀기(game, 키, 설곳, 2500, 남김)) return 키;
  }
  return null;
}

export async function 가까운식물(game: GameDriver, 종류: string, 자리: 점): Promise<식물줄 | undefined> {
  return (await 식물들(game)).filter((p) => p.종류 === 종류).sort((a, b) => 거리(a.자리, 자리) - 거리(b.자리, 자리))[0];
}

export async function 닿은식물이름(game: GameDriver): Promise<string> {
  const 글 = String(await game.get(고양이, 'PlayerStatus.plantInteractable.ContactedPlant').catch(() => 'null'));
  return 글 === 'null' ? '' : 글;
}

export async function 식물에닿기(game: GameDriver, 식물: 식물줄): Promise<boolean> {
  await 카드닫기(game);
  const 이름 = (식물.주소.split('/').pop() ?? '').replace(/\[\d+\]$/, '');
  if ((await 닿은식물이름(game)).startsWith(이름) && 거리(await 위치(game), 식물.자리) < 1.3) return true;
  const 키 = await 다가가기(game, 식물.자리, 1.3);
  if (키 === null) return false;
  const 끝 = Date.now() + 2000;
  await game.keyDown(키);
  try {
    while (Date.now() < 끝) if ((await 닿은식물이름(game)) !== '') return true;
  } finally {
    await game.keyUp(키);
  }
  return (await 닿은식물이름(game)) !== '';
}

// C 는 움직이는 중(MoveState 가 0 이 아님)이면 게임이 무시한다(PlayerInputSender.TryStartPlantInteract) — 식물 쪽으로 밀던 키를 떼자마자 누르면 헛누름이다(12-11 먹이 실패 · 고기 29)
export async function 멈춰서기(game: GameDriver): Promise<void> {
  for (let i = 0; i < 10; i++) {
    if (String(await game.get(고양이, 'PlayerMovement.MoveState.Value').catch(() => '0')) === '0') return;
    await 쉬기(50);
  }
}
export const 동작없음 = async (game: GameDriver): Promise<boolean> => String(await game.get(고양이, 'ActionHandler.CurrentActionId').catch(() => '')).includes('(-1)');

export async function C로먹이기(game: GameDriver, 됐나: () => Promise<boolean>, 한도ms: number): Promise<void> {
  // C 를 눌러 둔 채로 채운다 — 게임이 0.2초마다 고기 1 로 체력 1 을 채우고 80% 를 넘으면 스스로 멈춘다(PlayerPlantHPAction · FeedInterval)
  const 끝 = Date.now() + 한도ms;
  await 멈춰서기(game);
  await game.keyDown('C');
  try {
    while (Date.now() < 끝) {
      if (await 됐나()) return;
      if ((await 고기수(game)) <= 0) return;
      await 쉬기(100);
    }
  } finally {
    await game.keyUp('C');
  }
}

export async function 가까운악마(game: GameDriver, 자리: 점): Promise<{ 주소: string; 자리: 점 } | undefined> {
  let 가장: { 주소: string; 자리: 점 } | undefined;
  for (const 주소 of await 악마주소들(game)) {
    const p = await 위치(game, 주소).catch(() => null);
    if (p !== null && (가장 === undefined || 거리(p, 자리) < 거리(가장.자리, 자리))) 가장 = { 주소, 자리: p };
  }
  return 가장;
}

export async function 한대치기(game: GameDriver, 자리: 점): Promise<boolean> {
  await 카드닫기(game);
  const 악마 = await 가까운악마(game, 자리);
  if (악마 === undefined) return false;
  const 나 = await 위치(game);
  const dx = 악마.자리[0] - 나[0];
  const dz = 악마.자리[1] - 나[1];
  if (Math.hypot(dx, dz) > 2.5) return false;
  const 키 = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow';
  const 앞 = await 수(game, 악마.주소, 'MonsterNetworkHP.HP.Value');
  await game.key(키, { duration: 0.04 });
  await game.key('Z');
  for (let i = 0; i < 6; i++) {
    await 쉬기(100);
    const 뒤 = await 수(game, 악마.주소, 'MonsterNetworkHP.HP.Value');
    if (!Number.isFinite(뒤) || 뒤 < 앞) return true;
  }
  return false;
}
