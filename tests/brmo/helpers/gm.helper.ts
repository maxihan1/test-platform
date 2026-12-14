import type { GameDriver } from '@platform/kit';

const 채팅창 = '/Showcase HUD/Window 채팅';
const 창이름들 = ['가방', '상점', '일일 퀘스트', '우편함', '친구 · 파티', '길드', '채팅'];

const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

export async function 열린창모두닫기(game: GameDriver): Promise<void> {
  for (const 이름 of 창이름들) {
    if ((await game.find(`/Showcase HUD/Window ${이름}`)) !== null) {
      await game.click(`/Showcase HUD/Window ${이름}/Panel ${이름}/Button 닫기`);
      await game.waitFor(`/Showcase HUD/Window ${이름}`, { gone: true, timeoutMs: 5_000 });
    }
  }
}

async function 채팅줄들(game: GameDriver): Promise<string[]> {
  return (await game.findAll(`${채팅창}/Panel 채팅/Scroll/Content/Row/Text`)).flatMap((t) => (t.text ?? '').split('\n')).map(색떼기).filter((x) => x !== '');
}

async function 알림줄들(game: GameDriver): Promise<string[]> {
  return (await game.findAll('/Showcase HUD/Toasts/*/Text')).map((t) => 색떼기(t.text ?? '')).filter((x) => x !== '');
}

function 새로온줄(앞: readonly string[], 지금: readonly string[]): string[] {
  for (let 밀림 = 0; 밀림 <= 앞.length; 밀림 += 1) {
    const 남은앞 = 앞.slice(밀림);
    if (남은앞.every((줄, 자리) => 지금[자리] === 줄)) return 지금.slice(남은앞.length);
  }
  return [...지금];
}

export async function GM(game: GameDriver, 명령: string, 기다릴글: readonly string[] = [], 한도초 = 20): Promise<string[]> {
  if ((await game.find(채팅창)) === null) {
    await 열린창모두닫기(game);
    await game.click('ChatStrip');
    await game.waitFor(`${채팅창}/Panel 채팅/Button 보내기`, { timeoutMs: 10_000 });
  }
  await game.click(`${채팅창}/Panel 채팅/Button 전체`);
  const 앞줄 = await 채팅줄들(game);
  const 앞알림 = await 알림줄들(game);
  await game.type('Input 메시지 입력 (100자)', 명령);
  await game.click(`${채팅창}/Panel 채팅/Button 보내기`);
  const 머리 = `[GM] ${명령.replace(/^\/gm\s+/, '').split(' ')[0] ?? ''}`;
  const 바라는글 = 기다릴글.length > 0 ? 기다릴글 : [머리];
  const 끝 = Date.now() + 한도초 * 1000;
  let 본글: string[] = [];
  let 됨 = false;
  while (!됨 && Date.now() < 끝) {
    const 줄 = await 채팅줄들(game);
    const 새알림 = (await 알림줄들(game)).filter((x) => !앞알림.includes(x));
    const 새줄 = 새로온줄(앞줄, 줄);
    본글 = [...새줄, ...새알림];
    됨 = 바라는글.every((글) => 본글.some((x) => x.includes(글)));
  }
  if (!됨) throw new Error(`GM ${명령} — ${바라는글.join(' · ')} 가 ${String(한도초)}초 안에 안 떴다 · 본 글: ${본글.slice(-6).join(' / ')}`);
  await 열린창모두닫기(game);
  return 본글.filter((x) => x.includes('[GM]'));
}

const 칸읽기 = (줄: string): Record<string, string> => Object.fromEntries([...줄.matchAll(/(\S+)=(.*?)(?=\s\S+=|$)/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]));

export async function GM상태(game: GameDriver): Promise<Record<string, string>> {
  const 던전 = (await game.find('/BossRoomHudCanvas')) !== null;
  const 줄들 = await GM(game, '/gm stat', 던전 ? ['저장대기=', '직업='] : ['저장대기=']);
  return Object.assign({}, ...줄들.filter((줄) => 줄.includes('[GM] stat ')).map((줄) => 칸읽기(줄.slice(줄.indexOf('[GM] stat ') + 10))));
}

export async function GM표(game: GameDriver, 종류: 'item' | 'skill' | 'monster' | 'bag'): Promise<Record<string, Record<string, string>>> {
  const 줄들 = await GM(game, `/gm data ${종류}`, [`[GM] data ${종류} 끝`]);
  const 답: Record<string, Record<string, string>> = {};
  for (const 줄 of 줄들) {
    const 몸 = 줄.slice(줄.indexOf(`[GM] data ${종류} `) + `[GM] data ${종류} `.length);
    if (몸.startsWith('끝') || !몸.includes('=')) continue;
    const 이름 = 몸.slice(0, 몸.search(/\s\S+=/)).trim();
    답[종류 === 'bag' ? `${이름}#${String(Object.keys(답).filter((k) => k.startsWith(`${이름}#`)).length)}` : 이름] = 칸읽기(몸.slice(이름.length));
  }
  return 답;
}

export async function GM퀘스트처음(game: GameDriver): Promise<void> {
  await GM(game, '/gm quest reset');
}

export async function GM퀘스트채우기(game: GameDriver): Promise<void> {
  await GM(game, '/gm quest done');
}

export async function GM골드(game: GameDriver, 골드: number): Promise<void> {
  await GM(game, `/gm gold ${String(골드)}`, [`[GM] gold ${String(골드)}`]);
}

export async function GM레벨(game: GameDriver, 레벨: number): Promise<void> {
  await GM(game, `/gm level ${String(레벨)}`, [`[GM] level ${String(레벨)}`]);
}

export async function GM경험치(game: GameDriver, 경험치: number): Promise<void> {
  await GM(game, `/gm exp ${String(경험치)}`, ['[GM] exp']);
}

export async function GM체력(game: GameDriver, 체력: number): Promise<void> {
  await GM(game, `/gm hp ${String(체력)}`, [`[GM] hp ${String(체력)}`]);
}

export async function GM회복(game: GameDriver): Promise<void> {
  await GM(game, '/gm heal');
}

export async function GM모두처치(game: GameDriver): Promise<void> {
  await GM(game, '/gm killall');
}

export async function GM부르기(game: GameDriver, 종류: 'imp' | 'thrower' | 'boss' | 'pot'): Promise<void> {
  await GM(game, `/gm spawn ${종류}`, [`[GM] spawn ${종류}`]);
}

export async function GM무적(game: GameDriver, 켬: boolean): Promise<void> {
  const 줄 = await GM(game, '/gm god', ['[GM] god']);
  const 지금켬 = 줄.some((x) => x.includes('[GM] god on'));
  if (지금켬 !== 켬) await GM(game, '/gm god', [켬 ? '[GM] god on' : '[GM] god off']);
}

export async function GM순간이동(game: GameDriver, 곳: 'boss' | 'switch'): Promise<void> {
  await GM(game, `/gm tp ${곳}`, [`[GM] tp ${곳} 도착`], 30);
}

export async function GM보스처치(game: GameDriver): Promise<void> {
  await GM(game, '/gm killboss');
}

export async function GM쓰러지기(game: GameDriver): Promise<void> {
  await GM(game, '/gm faint');
}

export async function GM전리품(game: GameDriver, 고정: string): Promise<void> {
  await GM(game, `/gm loot ${고정}`, ['[GM] loot']);
}

export interface 스킬값 {
  값: number;
  사거리: number;
  재사용초: number;
}

export async function GM스킬표(game: GameDriver): Promise<Record<string, 스킬값>> {
  const 표 = await GM표(game, 'skill');
  const 답: Record<string, 스킬값> = {};
  for (const 줄 of Object.values(표)) {
    for (const m of (줄['스킬'] ?? '').matchAll(/([^,(]+)\(값 (-?[\d.]+) · 사거리 ([\d.]+) · 재사용 ([\d.]+)초\)/g)) {
      답[(m[1] ?? '').trim()] = { 값: Number(m[2]), 사거리: Number(m[3]), 재사용초: Number(m[4]) };
    }
  }
  return 답;
}

export function 스킬글(v: 스킬값 | undefined, 꼴: '피해' | '설정' | '사거리' | '회복'): string | null {
  if (v === undefined) return null;
  const 재사용 = `재사용 ${String(v.재사용초)}초`;
  if (꼴 === '설정') return `설정값 ${String(v.값)} · ${재사용}`;
  if (꼴 === '사거리') return `사거리 ${String(v.사거리)} · ${재사용}`;
  if (꼴 === '회복') return `회복 ${String(Math.abs(v.값))} · 사거리 ${String(v.사거리)} · ${재사용}`;
  return `피해 ${String(v.값)} · 사거리 ${String(v.사거리)} · ${재사용}`;
}
