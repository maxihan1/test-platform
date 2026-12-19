import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { HUD상단바, HUD알림, 색떼기 } from '../components/hud-window.component.js';
import { 채팅창 } from '../pages/chat.page.js';
import { 던전화면 } from '../pages/dungeon.page.js';
import { 감정표현막대창 } from '../pages/emote.page.js';
import { 로비화면 } from '../pages/lobby.page.js';
import { type 로그인값, 방로비로, 봇기록, 봇시키기, 봇켜기, 접속읽기, 캐릭터읽기 } from './game-state.helper.js';
import { GM, GM모두처치, GM부르기, GM상태, GM표, type 스킬값 } from './gm.helper.js';
import { 던전들어가기, 로그인화면으로, 로비로, 자리고르기, 지금장면 } from './play.helper.js';
import { 가방창, type 장착칸이름 } from '../pages/bag.page.js';
import { 일일퀘스트창 } from '../pages/quest.page.js';
import { 친구파티창 } from '../pages/friend-party.page.js';
import { 가방속개수, 장착칸비우기, 장착해두기, 우편받아두기 } from './items.helper.js';

export type 부를것 = 'imp' | 'thrower' | 'boss' | 'pot';

const 자리직업: readonly string[] = ['탱커', '탱커', '궁수', '궁수', '마법사', '마법사', '도적', '도적'];

const 부를것주소: Record<부를것, string> = {
  imp: 던전화면.임프,
  thrower: '/VandalImp(Clone)',
  boss: 던전화면.보스임프,
  pot: 던전화면.항아리,
};
const 적주소들 = [던전화면.임프, '/VandalImp(Clone)', 던전화면.보스임프];
const 입구출현기 = '/EntranceStaticNetworkObjects/EnemySpawnerRoom1';
const 보스방포털 = '/BossRoomStaticNetworkObjects/EnemySpawners/EnemySpawner[0]';
const 바닥스위치들 = ['/TransitionAreaStaticNetworkObjects/InteractiveFloorSwitch', '/TransitionAreaStaticNetworkObjects/InteractiveBossDoors/InteractiveFloorSwitch'];
const 보스문 = '/TransitionAreaStaticNetworkObjects/InteractiveBossDoors/InteractiveBossDoor';
const 보스방칸: readonly [[number, number], [number, number]] = [[74, 9], [112, 57]];

const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const 칸읽기 = (줄: string): Record<string, string> => Object.fromEntries([...줄.matchAll(/(\S+)=(.*?)(?=\s\S+=|$)/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]));

export function 부른것주소(종류: 부를것): string {
  return 부를것주소[종류];
}

export async function 던전인원(admin: APIRequestContext): Promise<number> {
  return (await 접속읽기(admin)).players.length;
}

export async function 단독던전으로(game: GameDriver, admin: APIRequestContext, 계정: 로그인값, 자리번호 = 0, 직업맞춤 = false): Promise<void> {
  if ((await 지금장면(game)) === '던전' && (await 던전인원(admin)) === 1) {
    if (!직업맞춤 || (await GM상태(game))['직업'] === 자리직업[자리번호]) {
      const 던전 = await 던전화면.열기(game);
      if (await 던전.안내창떠있나()) await 던전.안내창확인();
      return;
    }
  }
  await 로비로(game, admin, 계정.아이디, 계정.비밀번호);
  await 던전들어가기(game, 자리번호);
}

export async function 안내창두고던전들어가기(game: GameDriver, admin: APIRequestContext, 계정: 로그인값, 자리번호 = 0): Promise<던전화면> {
  await 로비로(game, admin, 계정.아이디, 계정.비밀번호);
  await 자리고르기(game, 자리번호);
  await (await 로비화면.열기(game)).준비누르기();
  const 던전 = await 던전화면.열기(game);
  await 던전.안내창기다리기();
  return 던전;
}

export async function 봇과던전으로(game: GameDriver, admin: APIRequestContext, 나: 로그인값, 둘째: 로그인값, 내자리 = 0, 봇자리 = 2): Promise<void> {
  const 상태 = await 접속읽기(admin);
  if ((await 지금장면(game)) === '던전' && 상태.players.length === 2 && 상태.players.some((p) => p.user === 둘째.아이디)) return;
  await 방로비로(admin);
  await 로비로(game, admin, 나.아이디, 나.비밀번호);
  await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
  await 봇시키기(admin, 둘째.아이디, `seat:${String(봇자리)}`);
  await 봇시키기(admin, 둘째.아이디, 'ready');
  await 던전들어가기(game, 내자리);
}


export async function 서버장면기다리기(admin: APIRequestContext, 바라는: string, 한도초 = 60): Promise<{ 장면: string; 걸린초: number }> {
  const 시작 = Date.now();
  let 장면 = '';
  while (Date.now() - 시작 < 한도초 * 1000) {
    장면 = (await 접속읽기(admin)).scene;
    if (장면 === 바라는) break;
  }
  return { 장면, 걸린초: (Date.now() - 시작) / 1000 };
}

export async function 장면바뀔때까지(game: GameDriver, 바라는: string, 한도초 = 30): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금: string = await 지금장면(game);
  while (지금 !== 바라는 && Date.now() < 끝) 지금 = await 지금장면(game);
  return 지금;
}

export async function 봇만던전글(admin: APIRequestContext, 봇: string): Promise<string> {
  const 상태 = await 접속읽기(admin);
  const 있음 = 상태.players.some((p) => p.user === 봇);
  return `${상태.scene} · 인원 ${String(상태.players.length)}명 · 두 번째 플레이어 ${있음 ? '있음' : '없음'}`;
}

export async function 봇만던전으로(game: GameDriver, admin: APIRequestContext, 둘째: 로그인값, 봇자리 = 2): Promise<void> {
  await 로그인화면으로(game);
  await 방로비로(admin);
  await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
  await 봇시키기(admin, 둘째.아이디, `seat:${String(봇자리)}`);
  await 봇시키기(admin, 둘째.아이디, 'ready');
  const 결과 = await 서버장면기다리기(admin, 'BossRoom', 60);
  if (결과.장면 !== 'BossRoom') throw new Error(`두 번째 플레이어 봇만 던전에 못 들어갔다 · 서버 장면 ${결과.장면}`);
}

async function 봇상태(admin: APIRequestContext, 봇: string, 한도초 = 15): Promise<Record<string, string>> {
  const 줄들 = async (): Promise<string[]> =>
    (await 봇기록(admin, 봇)).map((줄) => String(줄.data['Text'] ?? '')).filter((글) => 글.includes('[GM] stat '));
  const 앞수 = (await 줄들()).length;
  await 봇시키기(admin, 봇, 'gm:stat');
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 지금 = await 줄들();
    const 새줄 = 지금.slice(앞수);
    if (새줄.some((글) => 글.includes('직업='))) return Object.assign({}, ...새줄.map((글) => 칸읽기(글.slice(글.indexOf('[GM] stat ') + 10))));
  }
  throw new Error(`봇 ${봇} 의 /gm stat 줄이 ${String(한도초)}초 안에 안 왔다`);
}

export async function 봇체력(admin: APIRequestContext, 봇: string): Promise<string> {
  return ((await 봇상태(admin, 봇))['체력'] ?? '').split('/')[0] ?? '';
}

export async function 봇체력바뀔때까지(admin: APIRequestContext, 봇: string, 앞: string, 한도초 = 20): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 체력 = 앞;
  while (체력 === 앞 && Date.now() < 끝) 체력 = await 봇체력(admin, 봇);
  return 체력;
}

export async function 봇쓰러뜨리기(admin: APIRequestContext, 봇: string, 한도초 = 15): Promise<string> {
  await 봇시키기(admin, 봇, 'gm:faint');
  const 끝 = Date.now() + 한도초 * 1000;
  let 체력 = '';
  while (Date.now() < 끝) {
    체력 = await 봇체력(admin, 봇);
    if (체력 === '0') return 체력;
  }
  return 체력;
}

export async function 봇일으키기(admin: APIRequestContext, 봇: string, 한도초 = 15): Promise<string> {
  await 봇시키기(admin, 봇, 'gm:heal');
  const 끝 = Date.now() + 한도초 * 1000;
  let 체력 = '0';
  while (Date.now() < 끝) {
    체력 = await 봇체력(admin, 봇);
    if (체력 !== '0' && 체력 !== '') return 체력;
  }
  return 체력;
}

export async function 봇던전글(game: GameDriver, admin: APIRequestContext, 봇: string): Promise<string> {
  const 상태 = await 접속읽기(admin);
  const 있음 = 상태.players.some((p) => p.user === 봇);
  return `${await 지금장면(game)} · 인원 ${String(상태.players.length)}명 · 두 번째 플레이어 ${있음 ? '있음' : '없음'}`;
}

export async function 몇마리(game: GameDriver, 종류: 부를것): Promise<number> {
  return (await game.findAll(부를것주소[종류])).length;
}

export async function 한마리만부르기(game: GameDriver, 종류: 부를것, 한도초 = 15): Promise<number> {
  await GM모두처치(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 남은적 = 1;
  while (남은적 > 0 && Date.now() < 끝) {
    남은적 = 0;
    for (const 주소 of 적주소들) 남은적 += (await game.findAll(주소)).length;
  }
  await GM부르기(game, 종류);
  let 수 = await 몇마리(game, 종류);
  while (수 < 1 && Date.now() < 끝 + 10_000) 수 = await 몇마리(game, 종류);
  return 수;
}

export async function 체력바뀔때까지(game: GameDriver, 대상: string, 앞: number, 한도초 = 10): Promise<number> {
  const 던전 = await 던전화면.열기(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = 앞;
  while (지금 === 앞 && Date.now() < 끝) {
    if ((await game.find(대상)) === null) return 0;
    지금 = await 던전.대상체력(대상);
  }
  return 지금;
}

export async function 처치할때까지(game: GameDriver, 대상: string, 한도초 = 30): Promise<void> {
  const 던전 = await 던전화면.열기(game);
  const 끝 = Date.now() + 한도초 * 1000;
  await 던전.대상공격(대상);
  while (Date.now() < 끝) {
    const 다음누름 = Date.now() + 1500;
    while (Date.now() < 다음누름) if ((await game.find(대상)) === null) return;
    await 던전.공격();
  }
  if ((await game.find(대상)) === null) return;
  throw new Error(`${대상} 을 ${String(한도초)}초 안에 처치 못 했다 · 마지막 체력 ${String(await 던전.대상체력(대상))}`);
}

export async function 알림들(game: GameDriver): Promise<string[]> {
  const 띠 = 색떼기(await new HUD상단바(game).채팅띠글());
  return [띠, ...(await new HUD알림(game).알림글들())].filter((글) => 글 !== '');
}

export async function 새알림띠기다리기(game: GameDriver, 앞: readonly string[], 조각: string, 한도초 = 10): Promise<string | null> {
  const 끝 = Date.now() + 한도초 * 1000;
  const 본: string[] = [];
  while (Date.now() < 끝) {
    for (const 글 of await 알림들(game)) {
      if (앞.includes(글)) continue;
      if (글.includes(조각)) return 글;
      if (!본.includes(글)) 본.push(글);
    }
  }
  return 본.join(' / ') || null;
}

export async function 새알림띠모으기(game: GameDriver, 앞: readonly string[], 한도초 = 4): Promise<string[]> {
  const 끝 = Date.now() + 한도초 * 1000;
  const 본: string[] = [];
  while (Date.now() < 끝) {
    for (const 글 of await 알림들(game)) if (!앞.includes(글) && !본.includes(글)) 본.push(글);
  }
  return 본;
}

export async function GM보낸시각(game: GameDriver, 명령: string): Promise<number> {
  const 채팅 = await 채팅창.열기(game);
  await 채팅.탭('전체');
  await 채팅.보내기(명령);
  return Date.now();
}

export async function 내이동속도(game: GameDriver): Promise<number> {
  return Number(await game.get(await (await 던전화면.열기(game)).내캐릭터주소(), 'ServerCharacter.m_CharacterClass.Speed'));
}

export async function 든물건번호(game: GameDriver, 한도초 = 10): Promise<number> {
  const 나 = await (await 던전화면.열기(game)).내캐릭터주소();
  const 끝 = Date.now() + 한도초 * 1000;
  let 번호 = 0;
  while (번호 === 0 && Date.now() < 끝) 번호 = Number(await game.get(나, 'ServerCharacter.HeldNetworkObject.Value'));
  return 번호;
}

export async function 스위치밟힘(game: GameDriver): Promise<boolean> {
  for (const 스위치 of 바닥스위치들) if ((await game.get(스위치, 'FloorSwitch.IsSwitchedOn.Value')) === true) return true;
  return false;
}

export async function 보스문열림(game: GameDriver): Promise<boolean> {
  return (await game.get(보스문, 'SwitchedDoor.IsOpen.Value')) === true;
}

export async function 보스문바뀔때까지(game: GameDriver, 앞: boolean, 한도초 = 10): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 보스문열림(game);
  while (지금 === 앞 && Date.now() < 끝) 지금 = await 보스문열림(game);
  return 지금;
}

export async function 지금구역(game: GameDriver): Promise<string> {
  const [x, z] = ((await GM상태(game))['위치'] ?? '').split(',').map(Number);
  if (x === undefined || z === undefined || Number.isNaN(x) || Number.isNaN(z)) return '모름';
  const [[x1, z1], [x2, z2]] = 보스방칸;
  return x >= x1 && x <= x2 && z >= z1 && z <= z2 ? '보스 방' : '보스 방 밖';
}

async function 숫자칸(game: GameDriver, 주소: string, 칸: string): Promise<string> {
  return String(await game.get(주소, 칸));
}

export async function 입구출현기글(game: GameDriver): Promise<string> {
  const 칸 = (이름: string): Promise<string> => 숫자칸(game, 입구출현기, `ServerWaveSpawner.${이름}`);
  return `동시 ${await 칸('m_MaxSpawnCap')}마리 · 웨이브 ${await 칸('m_NumberOfWaves')}번 · 웨이브마다 ${await 칸('m_SpawnsPerWave')}마리 · 다시 시작 ${await 칸('m_RestartDelay')}초`;
}

export async function 보스방출현기글(game: GameDriver): Promise<string> {
  const 칸 = (이름: string): Promise<string> => 숫자칸(game, 보스방포털, `ServerWaveSpawner.${이름}`);
  return `동시 ${await 칸('m_MaxSpawnCap')}마리 · 웨이브 ${await 칸('m_NumberOfWaves')}번 · 웨이브마다 ${await 칸('m_SpawnsPerWave')}마리 · 다시 시작 ${await 칸('m_RestartDelay')}초`;
}

export async function 보스방포털글(game: GameDriver): Promise<string> {
  return `체력 ${await 숫자칸(game, 보스방포털, 'NetworkHealthState.HitPoints.Value')} · 수정 ${await 숫자칸(game, 보스방포털, 'EnemyPortal.m_BreakableElements.Count')}개 · 잠듦 ${await 숫자칸(game, 보스방포털, 'EnemyPortal.m_DormantCooldown')}초`;
}

function 몬스터스킬들(줄: Record<string, string> | undefined): 스킬값[] {
  return [...(줄?.['스킬'] ?? '').matchAll(/[^,(]+\(값 (-?[\d.]+) · 사거리 ([\d.]+) · 재사용 ([\d.]+)초\)/g)].map((m) => ({ 값: Number(m[1]), 사거리: Number(m[2]), 재사용초: Number(m[3]) }));
}

export function 몬스터줄글(줄: Record<string, string> | undefined, 순번: number, 이름표: string | null): string | null {
  const 스킬 = 몬스터스킬들(줄)[순번];
  if (줄 === undefined || 스킬 === undefined) return null;
  const 앞 = 이름표 === null ? '피해' : `체력 ${줄['체력'] ?? ''} · ${이름표} 피해`;
  return `${앞} ${String(스킬.값)} · 사거리 ${String(스킬.사거리)} · 재사용 ${String(스킬.재사용초)}초`;
}

export async function GM전리품줄(game: GameDriver, 고정: string): Promise<string> {
  return (await GM(game, `/gm loot ${고정}`, ['[GM] loot'])).join(' / ');
}

export async function 가방개수바뀔때까지(game: GameDriver, 이름: string, 앞: number, 한도초 = 12): Promise<number> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = 가방속개수(await GM표(game, 'bag'), 이름);
  while (지금 === 앞 && Date.now() < 끝) 지금 = 가방속개수(await GM표(game, 'bag'), 이름);
  return 지금;
}

export async function 서버가방개수(admin: APIRequestContext, 캐릭터: string, 아이템: string): Promise<number> {
  return (await 캐릭터읽기(admin, 캐릭터)).가방[아이템] ?? 0;
}

export async function 서버가방바뀔때까지(admin: APIRequestContext, 캐릭터: string, 아이템: string, 앞: number, 한도초 = 25): Promise<number> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 서버가방개수(admin, 캐릭터, 아이템);
  while (지금 === 앞 && Date.now() < 끝) {
    await 쉬기(1000);
    지금 = await 서버가방개수(admin, 캐릭터, 아이템);
  }
  return 지금;
}

export function 곡선글(상태: Record<string, string>, 다음레벨까지 = true): string {
  const 공격 = Math.round((Number(상태['공격배율']) - 1) * 100);
  const 방어 = Math.round(Number(상태['방어율']) * 100);
  const 다음 = 다음레벨까지 ? ` 다음 레벨까지 ${Number(상태['다음레벨']).toLocaleString('en-US')} ·` : '';
  return `레벨 ${상태['레벨'] ?? ''}${다음} 공격 배율 +${String(공격)}% · 방어율 ${String(방어)}%`;
}

export async function 감정막대열림기다리기(game: GameDriver, 한도초 = 5): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) if (await 감정표현막대창.열렸나(game)) return true;
  return 감정표현막대창.열렸나(game);
}

export async function 물약글바뀔때까지(game: GameDriver, 앞: string, 한도초 = 10): Promise<string> {
  const 던전 = await 던전화면.열기(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 던전.물약버튼글();
  while (지금 === 앞 && Date.now() < 끝) 지금 = await 던전.물약버튼글();
  return 지금;
}

export async function 내체력바뀔때까지(game: GameDriver, 앞: number, 한도초 = 20): Promise<number> {
  const 던전 = await 던전화면.열기(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 던전.내체력막대값();
  while (지금 === 앞 && Date.now() < 끝) 지금 = await 던전.내체력막대값();
  return 지금;
}

export async function 상단바글바뀔때까지(game: GameDriver, 앞: string, 한도초 = 10): Promise<string> {
  const 바 = new HUD상단바(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 바.레벨이름글();
  while (지금 === 앞 && Date.now() < 끝) 지금 = await 바.레벨이름글();
  return 지금;
}

export async function 골드바뀔때까지(game: GameDriver, 앞: number, 한도초 = 10): Promise<number> {
  const 바 = new HUD상단바(game);
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 바.골드();
  while (지금 === 앞 && Date.now() < 끝) 지금 = await 바.골드();
  return 지금;
}

export async function 캐릭터있나(admin: APIRequestContext, 이름: string): Promise<boolean> {
  try {
    await 캐릭터읽기(admin, 이름);
    return true;
  } catch (오류) {
    if (오류 instanceof Error && 오류.message.includes('결과 없음')) return false;
    throw 오류;
  }
}

export async function 한번싸우기(game: GameDriver, 종류: 부를것, 초 = 6): Promise<void> {
  const 주소 = 부를것주소[종류];
  if ((await game.findAll(주소)).length === 0) await GM부르기(game, 종류);
  const 던전 = await 던전화면.열기(game);
  await 던전.대상다시고르기(주소);
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    if ((await game.find(주소)) === null) return;
    await 던전.공격();
    const 사라짐 = await game.waitFor(주소, { gone: true, timeoutMs: 1200 }).then(
      () => true,
      () => false,
    );
    if (사라짐) return;
  }
}

export async function 맞으며서있기(game: GameDriver, 종류: 부를것, 초 = 4): Promise<void> {
  if ((await game.findAll(부를것주소[종류])).length === 0) await GM부르기(game, 종류);
  const 던전 = await 던전화면.열기(game);
  const 앞 = await 던전.내체력막대값();
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝 && (await 던전.내체력막대값()) === 앞);
}

export async function 장비갖춰두기(game: GameDriver, admin: APIRequestContext, 캐릭터: string, 장비: readonly [string, 장착칸이름][]): Promise<void> {
  await 장착칸비우기(game);
  for (const [이름, 칸] of 장비) {
    await 우편받아두기(game, admin, 캐릭터, `QA GS ${이름}`, [{ itemName: 이름, quantity: 1 }]);
    await 장착해두기(game, 이름, 칸);
  }
}

export async function 내장비글(game: GameDriver): Promise<string> {
  const 가방 = await 가방창.열기(game);
  const 이름들: string[] = [];
  for (const 칸 of ['무기', '갑옷', '장신구'] as const) {
    const 이름 = (await 가방.장착칸(칸)).이름;
    if (이름 !== '' && 이름 !== '비어 있음') 이름들.push(이름);
  }
  await 가방.닫기();
  return 이름들.join(' · ') || '장비 없음';
}

export async function 여럿과던전으로(game: GameDriver, admin: APIRequestContext, 나: 로그인값, 봇들: readonly 로그인값[], 내자리 = 0): Promise<void> {
  await 방로비로(admin);
  await 로비로(game, admin, 나.아이디, 나.비밀번호);
  for (const [순번, 봇] of 봇들.entries()) {
    await 봇켜기(admin, 봇.아이디, 봇.비밀번호);
    await 봇시키기(admin, 봇.아이디, `seat:${String(2 + 순번 * 2)}`);
    await 봇시키기(admin, 봇.아이디, 'ready');
  }
  await 던전들어가기(game, 내자리);
}

export async function 쓰러진봇수(admin: APIRequestContext, 봇들: readonly string[]): Promise<number> {
  let 수 = 0;
  for (const 봇 of 봇들) if ((await 봇체력(admin, 봇)) === '0') 수 += 1;
  return 수;
}

export async function 봇값(admin: APIRequestContext, 봇: string, 칸: string): Promise<number> {
  return Number((await 봇상태(admin, 봇))[칸]);
}

export async function 퀘스트진행(game: GameDriver, 이름: string): Promise<number> {
  const 창 = await 일일퀘스트창.열기(game);
  const 진행 = (await 창.줄글(이름)).진행;
  await 창.닫기();
  const 수 = /(\d+)\s*\//.exec(진행)?.[1];
  if (수 === undefined) throw new Error(`"${이름}" 진행 글을 못 읽었다 · ${진행}`);
  return Number(수);
}

export async function 퀘스트진행글들(game: GameDriver): Promise<string> {
  const 창 = await 일일퀘스트창.열기(game);
  const 글들: string[] = [];
  for (const 이름 of await 창.퀘스트이름들()) 글들.push((await 창.줄글(이름)).진행);
  await 창.닫기();
  return 글들.join(' · ');
}

export async function 퀘스트보상받기(game: GameDriver, 이름: string, 한도초 = 10): Promise<void> {
  const 창 = await 일일퀘스트창.열기(game);
  await 창.보상받기(이름);
  const 끝 = Date.now() + 한도초 * 1000;
  let 받음 = (await 창.줄글(이름)).받음;
  while (받음 === null && Date.now() < 끝) 받음 = (await 창.줄글(이름)).받음;
  await 창.닫기();
  if (받음 === null) throw new Error(`"${이름}" 보상 받기 뒤 ${String(한도초)}초 안에 "받음" 이 안 떴다`);
}

export function 누적경험치(상태: Record<string, string>): number {
  let 합 = 0;
  for (let 레벨 = 1; 레벨 < Number(상태['레벨']); 레벨 += 1) 합 += Math.floor(100 * 레벨 ** 1.5);
  return 합 + Number(상태['경험치']);
}

export function 짝수반올림(값: number): number {
  const 아래 = Math.floor(값);
  const 차 = 값 - 아래;
  if (Math.abs(차 - 0.5) > 1e-9) return Math.round(값);
  return 아래 % 2 === 0 ? 아래 : 아래 + 1;
}

export async function 파티인원(game: GameDriver): Promise<number> {
  const 창 = await 친구파티창.열기(game);
  const 수 = (await 창.줄목록()).filter((줄) => 줄.구역 === '파티' && !줄.머리).length;
  await 창.닫기();
  return 수;
}

export async function 무적인가(game: GameDriver): Promise<boolean> {
  const 뒤집은뒤 = (await GM(game, '/gm god', ['[GM] god'])).some((줄) => 줄.includes('[GM] god on'));
  await GM(game, '/gm god', [뒤집은뒤 ? '[GM] god off' : '[GM] god on']);
  return !뒤집은뒤;
}

export function 레벨셈(누적: number): number {
  let 레벨 = 1;
  let 남은 = 누적;
  while (레벨 < 30 && 남은 >= Math.floor(100 * 레벨 ** 1.5)) {
    남은 -= Math.floor(100 * 레벨 ** 1.5);
    레벨 += 1;
  }
  return 레벨;
}

export function 인원글(인원: number, 쓰러진: number): string {
  if (인원 === 1) return '혼자';
  const 수말 = ['', '하나', '둘', '셋'][쓰러진] ?? String(쓰러진);
  return 쓰러진 === 0 ? `던전 ${String(인원)}명` : `던전 ${String(인원)}명(봇 ${수말} 쓰러짐)`;
}

export async function 로비자리수(game: GameDriver, 한도 = 16): Promise<number> {
  const 로비 = await 로비화면.열기(game);
  for (let 자리번호 = 0; 자리번호 < 한도; 자리번호 += 1) {
    try {
      await 로비.자리버튼켜짐(자리번호);
    } catch (오류) {
      if (오류 instanceof Error && 오류.message.includes('자리 버튼을 못 찾았다')) return 자리번호;
      throw 오류;
    }
  }
  return 한도;
}
