// 웨이브 넘기기 앞 멈춘 채 읽기 — 시간을 멈춘 채 출현기와 풀에 꺼진 채 있는 종류를 먼저 펼친다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ③)
// 16120 첫 맵은 4~6웨이브 악마와 보스가 판 시작 때부터 풀에 꺼진 채 있었다(손으로 펼쳐 값 파일 10 → 43). 풀에 없는 종류만 시간을 풀어 넘기며 펼친다
import type { Found, Game } from 'control-cli';

import { 값파일있나, 넘겨본값다시읽을까, 장면별종류, 종류 } from './authoring-game-bundles.js';
import { 펼칠상한 } from './authoring-game-play-expand.js';
import { 멈추기, type 해보기 } from './authoring-game-play-freeze.js';
import { 펼쳐남기기 } from './authoring-game-props.js';
import { 이름만, 화면그림인가 } from './authoring-game-watch-report.js';

const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const 주소로 = (f: Found): string => (f.id === undefined ? f.path : `//*[@id=${f.id}]`);

/** 꺼진 오브젝트도 읽는 게임 — 펼치기가 부르는 세 명령에 inactive 를 붙인다 */
const 꺼진것도 = (game: Game): Game =>
  Object.assign(Object.create(game) as Game, {
    components: (t: string) => game.components(t, { inactive: true }),
    members: (t: string, c: string) => game.members(t, c, { inactive: true }),
    get: (t: string, p: string) => game.get(t, p, { inactive: true }),
  });

/**
 * 출현기(--wave · --call 자리)와 풀에 꺼진 채 있는 맨 위 종류 가운데 값 파일이 없는 것을 시간을 멈춘 채 펼친다.
 * 멈출 때 멈춤 표시를 남겨 다음 풀기(authoring-game-play-freeze)가 원래 배율로 되돌린다. 펼칠 것이 없으면 멈추지 않는다.
 * ponytail: 부모가 켜진 꺼진 것만 맨 위로 본다 — 풀 묶음 자체가 꺼진 게임이면 묶음만 세진다. 그런 게임이 나오면 꺼진 묶음 아래로 한 칸 더 내려간다
 */
export async function 멈춘채읽기(game: Game, o: { 자료: string; 주소들: readonly string[]; 덧: { 진행만: true; call: string[] }; 마감: number; 해본다: 해보기 }): Promise<{ 펼침: string[]; 못한것: string[]; 알림말: string[] }> {
  const 못한것: string[] = [];
  const 할것 = new Map<string, Found>();
  const 장면 = await o.해본다('장면 읽기', () => game.scenes().then((s) => (typeof s.active === 'string' ? s.active : null)));
  const 넣기 = (f: Found, k: string): void => {
    if (종류(f.path) === '' || 할것.has(k) || (값파일있나(o.자료, k) && !넘겨본값다시읽을까(o.자료, k, true, true))) return;
    할것.set(k, f);
  };
  // 출현기는 맵마다 웨이브가 달라 값 파일을 맵마다 따로 남긴다(다음 맵에서 다시 펼친다). 장면을 못 읽으면 맵을 가릴 수 없어 안 남긴다
  for (const 주소 of new Set(o.주소들)) {
    const f = 장면 === null ? null : await o.해본다(`출현기 찾기 ${주소}`, () => game.find(주소, { inactive: true }));
    if (f !== null && 장면 !== null) 넣기(f, 장면별종류(f.path, 장면));
  }
  const 들 = (await o.해본다('꺼진 오브젝트 찾기', () => game.findAll('//*', { inactive: true }))) ?? [];
  const 꺼진경로 = new Set(들.filter((f) => f.active === false).map((f) => f.path));
  for (const f of 들) if (f.active === false && !꺼진경로.has(f.path.slice(0, f.path.lastIndexOf('/'))) && !화면그림인가(f.path)) 넣기(f, 종류(f.path));
  if (할것.size === 0) return { 펼침: [], 못한것, 알림말: [] };

  // 이미 멈춰 있으면 그대로 읽는다 — 그 멈춤은 남은 표시대로 다음 풀기가 맡는다
  const 앞배율 = await o.해본다('시간 배율 읽기', () => game.timeScale());
  const 멈춤 = 앞배율 === 0 ? { 알림말: [] } : await 멈추기(game, o.자료, null, false, o.해본다);
  const 꺼진게임 = 꺼진것도(game);
  const 펼침: string[] = [];
  const 남은 = [...할것].slice(0, 펼칠상한);
  for (const [k, f] of 남은) {
    if (Date.now() > o.마감) break;
    try {
      // 출현기는 켜진 채 찾은 것이라 꺼진채가 아니다 — 꺼진채로 남기면 다시 읽힐 길이 없어 끝 조건에 갇힌다
      await 펼쳐남기기(꺼진게임, 주소로(f), 이름만(f.path), { 종류: k, 장면, 자료: o.자료, 덧: o.덧, ...(f.active === false ? { 꺼진채: true as const } : {}) });
      펼침.push(k);
    } catch (e) {
      못한것.push(`멈춘 채 펼치기 ${k}: ${까닭(e)}`);
    }
  }
  const 안함 = 할것.size - 펼침.length - 못한것.length;
  return { 펼침, 못한것, 알림말: [...멈춤.알림말, ...(안함 > 0 ? [`멈춘 채 못 펼친 종류 ${안함}개(상한 ${펼칠상한} · 한도) — 넘기다 나오면 펼친다`] : [])] };
}
