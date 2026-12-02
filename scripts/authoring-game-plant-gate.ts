// 학습 세션에서 놓기가 있는 맵 장면은 심기 지도를 만든 뒤에만 조작 도우미 · 지켜보기 --do 가 플레이를 연다 (도메인/게임 §3.10 "조작 도우미")
// 2026-12-02 사용자 "지도가 나오기 전에 액션 하지 않는다" — 16134 는 심기 지도 없이 손으로 계산한 자리에 심다 물 · 바위에 막혔다.
// 어느 판 함수가 심는지는 게임마다 달라 공통으로 알 수 없다. 그래서 심는 판만이 아니라 그 장면의 판을 모두 막는다(맵 훑기 · plant-ask 는 조작 도우미를 안 거쳐 막히지 않는다)
import { Game, type Link } from 'control-cli';

import { 지금지도 } from './authoring-game-find.js';
import { 심기지도읽기, 지도명령, 지도없음까닭 } from './authoring-game-nav-file.js';
import { 곳줄들 } from './authoring-learn-play.js';
import { 배우는중인가 } from './authoring-learn-retro.js';

/** 맵 훑기 · 심기 지도를 못 만드는 곳(스크립트로 진행하는 장면 · NavMeshAgent 가 없는 게임)이면 STAGE 줄 data 에 이 키로 이유를 적어 연다 */
export const 못만듦키 = '심기지도못만듦';
/** 장면 읽기를 기다리는 한도 — 장면을 여는 중에 답이 없으면 검사 없이 간다(옛 SDK 와 같다) */
const 장면기다림ms = 5000;

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** 안내 — 심기 지도가 다 된 곳이면 심을 자리 도우미 쓰는 법(막지 않는다) */
export interface 심기검사 { 막음: string | null; 못만듦: Array<{ 곳: string; 이유: string }>; 안내?: string }

/**
 * 그 장면의 곳 가운데 놓기가 있는 곳(data.맵.놓기 에 값 · 맵검사가 값을 강제한다)을 본다. 계획의 곳이 그 가운데 있으면 그 곳만 본다.
 * 한 장면을 여러 곳(레벨)이 쓰면 아직 못 간 곳은 훑을 수 없다 — 그중 한 곳이라도 심기 지도가 다 됐거나 못만듦 이유가 있으면 연다.
 * 맵 훑기를 한 곳이 하나도 없는 게임의 첫 맵도 막는다(판 여는 검사는 이때 안 막는다 · 물을 길이 없는 게임은 못만듦 이유로 연다)
 */
export function 심기지도검사(자료: string, 장면: string, 곳?: string): 심기검사 {
  const 놓는곳 = 놓는곳들(자료, 장면);
  const 볼곳 = 놓는곳.some((x) => x.key === 곳) ? 놓는곳.filter((x) => x.key === 곳) : 놓는곳;
  const 못만듦 = 볼곳.flatMap((x) => {
    const 이유 = 객체(x.learned?.data)[못만듦키];
    return 글인가(이유) ? [{ 곳: x.key, 이유: 이유.trim() }] : [];
  });
  const 모자람 = 볼곳.filter((x) => !못만듦.some((y) => y.곳 === x.key)).map((x) => ({ 곳: x.key, 까닭: 지도없음까닭(자료, x.key) ?? (심기지도읽기(자료, x.key) === null ? '맵 훑기와 심기 지도가 없다' : null) }));
  // 지도가 있어도 앞 기록 자리 · 들어간 자리에 그대로 심다 세 번 졌다(16136). 막지 않고 자리 구하는 명령을 알린다(한 장면을 여러 곳이 쓰면 곳마다)
  const 다됨 = 모자람.filter((x) => x.까닭 === null);
  const 안내 = 다됨.length === 0 ? undefined : `[조작 도우미] 심을 자리는 ${다됨.map((x) => `\`npx tsx scripts/authoring-game-plant-spot.ts ${자료} "${x.곳}" <가로,세로>\``).join(' · ')} 로 심기 지도에서 구하고(지금 캐릭터 자리를 --출발 로 준다), 찍힌 거쳐 갈 점으로 걸어간 뒤 미리보기를 띄우고 좌표 대신 --지금 을 주어 실제 미리보기 자리를 보고 누른다. 미리보기는 캐릭터 앞에 떠서 서는 자리와 심기는 자리가 다르다. 앞 기록 자리나 들어간 자리에 그대로 심지 않는다`;
  if (볼곳.length === 0 || 못만듦.length > 0 || 다됨.length > 0) return { 막음: null, 못만듦, ...(안내 === undefined ? {} : { 안내 }) };
  const 막음 = [
    `[조작 도우미] 장면 ${장면} 은 놓기가 있는 곳인데 심기 지도가 모자라 플레이를 안 연다(지도가 나오기 전에는 그 맵에서 플레이하지 않는다 · 학습 세션만). 지금 들어와 있는 곳의 명령을 순서대로 끝까지 부른 뒤 다시 부른다`,
    ...모자람.map((x) => `- ${x.곳}: ${x.까닭}. ${지도명령(자료, x.곳)}`),
    `미리보기는 판 함수가 아니라 control-cli 로 직접 띄운다. 이 장면에서 맵 훑기나 심기 지도를 정말 못 만들면(스크립트로 진행하는 장면 · NavMeshAgent 가 없는 게임) 그 곳 STAGE 줄 data 에 "${못만듦키}": "<이유>" 를 적으면 연다`,
  ].join('\n');
  return { 막음, 못만듦 };
}

/** 그 장면을 쓰는 곳 가운데 data.맵 의 종류들 중 하나라도 값이 있는 곳 */
const 값있는곳들 = (자료: string, 장면: string, 종류들: readonly string[]) =>
  곳줄들(지금지도(자료)?.줄들 ?? []).filter((x) => {
    const data = 객체(x.learned?.data);
    return data.장면 === 장면 && 종류들.some((k) => 객체(객체(data.맵)[k]).값 !== undefined);
  });
/** 놓기가 있는 곳(data.맵.놓기 에 값). 심기 지도 검사가 본다 */
export const 놓는곳들 = (자료: string, 장면: string) => 값있는곳들(자료, 장면, ['놓기']);
/** 플레이 장면의 곳. 놓기 · 적 · 지킬것 가운데 하나라도 값이 있다(메뉴 · 캐릭터 선택 · 로딩 장면은 모두 없음이다 · 놓기가 없는 게임도 든다) */
export const 플레이곳들 = (자료: string, 장면: string) => 값있는곳들(자료, 장면, ['놓기', '적', '지킬것']);

/** 지금 장면 이름. 한도 안에 못 읽으면(옛 SDK · 장면을 여는 중) null */
export async function 장면읽기(게임: Pick<Game, 'scenes'>, 한도ms = 장면기다림ms): Promise<string | null> {
  let 시계: NodeJS.Timeout | undefined;
  const 장면 = await Promise.race([
    게임.scenes().then((x) => (typeof x.active === 'string' ? x.active : null), () => null),
    new Promise<null>((끝) => (시계 = setTimeout(() => 끝(null), 한도ms))),
  ]);
  clearTimeout(시계);
  return 장면;
}

/** 학습 세션이면 지금 장면을 읽어 검사한다 — 학습 세션이 아니거나 장면을 못 읽으면(옛 SDK · 답 없음) null */
export async function 장면심기검사(자료: string | undefined, 링크: Link, 곳?: string): Promise<심기검사 | null> {
  if (자료 === undefined || !배우는중인가(자료)) return null;
  const 장면 = await 장면읽기(new Game(링크));
  return 장면 === null ? null : 심기지도검사(자료, 장면, 곳);
}
