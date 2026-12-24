// 조작 도우미 부르기 — 게임 작성 AI 가 잡은 디바이스에서 tests/<폴더>/helpers/ 의 함수(첫 인자 game)를 한 프로세스로 돌린다 (도메인/게임 §3.10 「조작 도우미」)
// control-cli 는 명령마다 화면이 멎기를 기다렸다 찍어 움직임이 끊긴다. 이 명령은 묶음을 한 번에 돌리고, 어떻게 끝나든 눌러 둔 입력을 놓는다
// 쓰는 법: npx tsx scripts/authoring-game-play.ts <테스트 폴더> <도우미 파일 이름> <함수> ['<인자 JSON 배열>'] [--max <초>] [--shots <초>] [--freeze] — game 은 케이스 몸통이 받는 것과 같은 드라이버다

import { pathToFileURL } from 'node:url';

import { gameLink, openGame } from '@platform/kit/game';
import { type 따라간기록, 새기록, 순서대로함수 } from '@platform/kit/gameplay';

import type { 조작결과 } from './authoring-game-play-result.js';
import { Game, flatten, type Command, type Link } from 'control-cli';

import { 판에치트달기 } from './authoring-game-cheat-mark.js';
import { 멈춤표시읽기 } from './authoring-game-freeze.js';
import { type 덧, 기본화면초, 녹화읽기, 부를준비 } from './authoring-game-play-call.js';
import { 끝에멈추기, 풀기 } from './authoring-game-play-freeze.js';
import { 기록남기기, 덧줄, 몇줄 } from './authoring-game-play-log.js';
import { 간격정하기, 찍기시작 } from './authoring-game-play-shots.js';
import { 세기시작, 지도글 } from './authoring-game-play-spawns.js';
import { 맵걷기준비 } from './authoring-game-play-map.js';
import { 막힘글 } from './authoring-game-play-gate.js';
import { 장면심기검사, 장면읽기 as 장면한도읽기, 플레이곳들 } from './authoring-game-plant-gate.js';
import { 시간재기 } from './authoring-game-play-time.js';
import { 멈춤보기시작 } from './authoring-game-play-stop.js';
import { 값읽기시작 } from './authoring-game-play-values.js';
import { 결과글 } from './authoring-game-state.js';
import { 부름글 } from './authoring-game-made-path.js';
import { 정리알림, 지금지도 } from './authoring-game-find.js';
import { 수로, 판기록들 } from './authoring-learn-check.js';
import { 곳맵줄 } from './authoring-learn-play.js';
import { 계획없이초, 배우는중인가, 배움막기 } from './authoring-learn-retro.js';
import { 펀QA준비 } from './authoring-funqa-real.js';
import { 비밀가리기 } from './authoring-reverse.js';

/** 보낸 명령의 답을 기다리는 한도 — 팜이 명령 하나를 20초 안에 끊는다. 답 전에 거두면 늦게 닿은 누르기가 눌린 채 남는다 */
const 답기다림ms = 20_000;
/** 맵을 걷는 동안의 도중 화면 간격(초). 7분을 걷고, 화면을 읽는 만큼 걷기가 느려진다 */
const 맵화면초 = 30;

const 이유 = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const 쉼 = (ms: number): Promise<void> => new Promise((깨운다) => setTimeout(깨운다, ms));

export type { 조작결과 } from './authoring-game-play-result.js';

/**
 * 함수를 돌리고 거둔다. 끝나면(끝까지 · 던짐 · 한도 · 밖에서 끊음) 함수가 보내는 명령부터 막고 보낸 것의 답을 기다렸다 입력을 놓는다.
 * 막힌 명령은 답하지 않는다 — 던지면 오류를 삼키고 다시 부르는 반복이 쉬지 않고 돌아 거두는 시간이 안 온다.
 * 시간 배율은 함수가 바꿨을 때만 되돌린다(멈춤이면 멈추고 표시에 앞 값을 둔다) — 게임이 스스로 멈추고 푼 것(일시정지 창)을 덮지 않게
 */
export async function 돌린다(길: Link, 함수: (game: unknown) => unknown, 환경: Record<string, string | undefined>, 한도ms: number, 끊김?: AbortSignal, 덧?: 덧): Promise<조작결과> {
  let 막음 = false;
  let 보내는중 = 0;
  let 배율바꿈 = false;
  let 통신오류: string | null = null;
  let 입력못놓음 = false;
  const 재 = 시간재기();
  const 문: Link = async (cmd: Command) => {
    if (막음) return new Promise<never>(() => {});
    const c = cmd as unknown as Record<string, unknown>;
    if (c.cmd === 'timescale-set' || (c.cmd === 'static-set' && String(c.prop).endsWith('timeScale'))) 배율바꿈 = true;
    보내는중 += 1;
    try {
      return await 재.재서(c.cmd, () => 길(cmd));
    } catch (e) {
      통신오류 ??= 이유(e);
      throw e;
    } finally {
      보내는중 -= 1;
    }
  };
  const game = await openGame(환경, 문);
  const 맨게임 = new Game(길);
  const 못한것: string[] = [];
  const 해본다 = async <T,>(무엇: string, 일: () => Promise<T>): Promise<T | null> => {
    try {
      return await 일();
    } catch (e) {
      못한것.push(`${무엇}: ${이유(e)}`);
      return null;
    }
  };
  // 옛 SDK 에는 없는 명령이 있다 — 못 읽어도 조작은 한다
  const 앞 = {
    배율: await 해본다('시간 배율 읽기', () => 맨게임.timeScale()),
    로그: (await 해본다('로그 읽기', () => 맨게임.logs(0)))?.last ?? null,
    오류: (await 해본다('오류 읽기', () => 맨게임.errors(0)))?.last ?? null,
    알림: (await 해본다('알림 읽기', () => 맨게임.events(0)))?.last ?? null,
  };
  const 풀림 = await 풀기(맨게임, 덧?.자료, 앞.배율, 해본다);
  const { 배율 } = 풀림;
  // 함수가 따로 띄운 일이 던지면 node 가 바로 꺼져 거두지 못한다 — 적어 두고 거두기까지 간다
  const 버려진 = (e: unknown): void => void 못한것.push(`기다리지 않은 일이 던짐: ${이유(e)}`);
  process.on('unhandledRejection', 버려진);
  const 시작 = Date.now();
  재.켠다(시작);
  // 멈춰 둔 게임을 못 풀었으면 함수를 부르지 않는다 — 안 흐르는 판에서 한도까지 돌다 「넘겼습니다」로 끝나면 이유가 묻힌다
  const 돌릴까 = !풀림.멈춘채;
  const 간격ms = !돌릴까 || 덧?.도중화면ms === undefined || 덧.도중화면ms <= 0 ? 0 : 간격정하기(덧.도중화면ms, 한도ms);
  const 찍기 = 간격ms === 0 ? null : 찍기시작(맨게임, 간격ms, 시작);
  // 10판 확인처럼 화면을 끈 판은 원래 속도만 본다 — 세기도 같이 끈다
  const 세기 = 간격ms === 0 ? null : 세기시작(맨게임, 간격ms, 시작, 지도글(덧?.자료), 덧?.자료, undefined, 덧?.부름);
  await 세기?.준비;
  const 출발자리 = 덧?.출발;
  const 출발 = 출발자리 === undefined ? undefined : 수로(await 해본다('나아감 읽기', () => (출발자리.칸 === undefined ? 맨게임.text(출발자리.주소) : 맨게임.get(출발자리.주소, 출발자리.칸))));
  // 옛 SDK 는 장면을 못 읽는다. 못 읽어도 조작은 하고 못한것에도 안 적는다(5초 안에 답이 없어도 같다)
  const 장면읽기 = (): Promise<string | null> => 장면한도읽기(맨게임);
  const 첫장면 = await 장면읽기();
  const 읽기 = !돌릴까 || 덧?.볼 === undefined ? null : 값읽기시작(맨게임, 덧.볼.계획, 덧.볼.볼값, 덧.볼.기대, 시작, undefined, 덧.볼.위치, 첫장면);
  // 계획으로 해 볼 때만 — 걸리면 넘음을 거절해 함수를 끊고 아래에서 멈춘다
  let 판멈춤: (왜: string) => void = () => {};
  let 멈춘이유: string | null = null;
  // 한도로 끝난 뒤 AI 가 회고를 쓰는 동안 판이 흘러 졌다(16054) — 학습 세션이면 --freeze 가 없어도 멈춘 채 돌려준다. 계획으로 부른 판은 함수가 스스로 끝나도 멈춘다(16098 첫 맵 5/6 세계수 49 판이 35초 동안 흘러 졌다)
  let 한도끝 = false;
  const 멈춰보기 = 읽기 === null ? null : 멈춤보기시작(맨게임, 시작, { 값: 읽기.지금, 나온: () => 세기?.지금() ?? null, 로그앞: 앞.로그 }, (왜) => ((멈춘이유 = 왜), 판멈춤(왜)), undefined, 덧?.볼?.따라갈 === undefined);
  let 값: unknown;
  let 오류: string | undefined = 돌릴까 ? undefined : '멈춰 둔 게임을 못 풀어 함수를 부르지 않았다 — `npx control-cli -s=g timescale-set 1` 로 풀고 다시 부른다';
  let 시계: NodeJS.Timeout | undefined;
  try {
    const 넘음 = new Promise<never>((_, 거절) => {
      시계 = setTimeout(() => ((한도끝 = true), 거절(new Error(`제한 시간 ${한도ms / 1000}초를 넘겼습니다 — 함수를 나누거나 --max 를 늘립니다`))), 한도ms);
      const 끊음 = (): void => 거절(new Error('밖에서 명령을 끊었습니다'));
      판멈춤 = (왜) => 거절(new Error(`판 중간 멈춤 — ${왜}. 게임을 멈춰 뒀다(아래 멈춤 보고)`));
      if (끊김?.aborted === true) 끊음();
      else 끊김?.addEventListener('abort', 끊음, { once: true });
    });
    if (돌릴까) 값 = await Promise.race([Promise.resolve().then(() => 함수(game)), 넘음]);
  } catch (e) {
    오류 = 이유(e);
  } finally {
    clearTimeout(시계);
  }
  const 걸린ms = Date.now() - 시작;
  찍기?.그친다();
  세기?.그친다();
  읽기?.그친다();
  멈춰보기?.그친다();
  // 계획 없이 스스로 끝난 함수도 시작부터 끝까지 같은 플레이 장면(놓기 · 적 · 지킬것 값이 있는 곳)에 있었으면 멈춘다. 16136 은 그런 짧은 함수 뒤에 혼자 흘러 세 번 졌다.
  // 장면이 바뀐 함수(맵 들어가기 · 메뉴 이동)와 메뉴 · 로딩 장면은 로딩 · 카운트다운이 게임 시간으로 흘러야 해서 안 멈춘다(16133). 끝 장면은 판이 흐르는 동안 읽으니 1초만 기다린다
  // ponytail: 아직 STAGE 줄이 없는 새 맵 장면은 플레이 장면인지 몰라 안 멈춘다. 맵을 적으면 그다음 부르기부터 멈춘다
  const 끝장면 = 돌릴까 && 덧?.판장면멈춤 === true ? await 장면한도읽기(맨게임, 1000) : null;
  const 판중 = 한도끝 || 덧?.볼 !== undefined || (덧?.판장면멈춤 === true && 배우는중인가(덧?.자료) && 끝장면 !== null && 끝장면 === 첫장면 && 플레이곳들(덧!.자료!, 끝장면).length > 0);
  const 멈춤 = 돌릴까 ? await 끝에멈추기(맨게임, 덧?.자료, 배율, 배율바꿈, 해본다, { 판중, 멈추라: 덧?.멈춤 === true || 멈춘이유 !== null }) : null;
  막음 = true;
  for (const 끝 = Date.now() + 답기다림ms; 보내는중 > 0 && Date.now() < 끝; ) await 쉼(50);
  try {
    await 맨게임.resetInput();
  } catch (e) {
    입력못놓음 = true;
    오류 = `${오류 === undefined ? '' : `${오류} · `}입력을 못 놓았습니다(${이유(e)}) — control-cli input-reset 으로 놓습니다`;
  }
  // 정말 멈췄을 때만 안 되돌린다 — 멈추라 했는데 못 멈춘 판(거절 · 표시를 못 씀)에 함수가 바꾼 배율이 남으면 게임이 그 속도로 계속 흐른다
  if (배율바꿈 && 배율 !== null && 멈춤?.멈춘뒤배율 !== 0) await 해본다('시간 배율 되돌리기', () => 맨게임.setTimeScale(배율));
  const 로그 = 앞.로그 === null ? null : await 해본다('로그 읽기', () => 맨게임.logs(앞.로그!));
  const 게임오류 = 앞.오류 === null ? null : await 해본다('오류 읽기', () => 맨게임.errors(앞.오류!));
  const 알림 = 앞.알림 === null ? null : await 해본다('알림 읽기', () => 맨게임.events(앞.알림!));
  const 찍기못함 = await 찍기?.끝난다();
  if (찍기못함 !== null && 찍기못함 !== undefined) 못한것.push(찍기못함);
  const 셈 = await 세기?.끝난다();
  if (typeof 셈?.못함 === 'string') 못한것.push(셈.못함);
  const 읽은 = await 읽기?.끝난다();
  if (typeof 읽은?.못함 === 'string') 못한것.push(읽은.못함);
  const 멈춘 = await 멈춰보기?.끝난다();
  if (typeof 멈춘?.못함 === 'string') 못한것.push(멈춘.못함);
  const 트리 = await 해본다('끝 화면 글 읽기', () => 맨게임.tree());
  // 옛 SDK · 가짜 게임은 트리 형태가 다를 수 있다 — 못 읽으면 끝 글 없이 간다
  const 끝글 = !Array.isArray(트리?.tree) ? undefined : flatten(트리.tree).flatMap((e) => (e.node.text === undefined || e.node.text === '' ? [] : [{ 주소: e.address, 경로: e.path, 글: e.node.text }]));
  const 장면들 = [...new Set([첫장면, ...(셈?.나온?.장면바뀜.map((x) => x.장면) ?? []), 끝장면 ?? (await 장면읽기())].filter((x): x is string => x !== null))];
  const 화면 = await 해본다('화면 찍기', () => 맨게임.screenshot());
  process.off('unhandledRejection', 버려진);
  for (const [이름, 답] of [['게임 로그', 로그], ['게임 오류', 게임오류], ['알림', 알림]] as const) {
    if ((답?.dropped ?? 0) > 0) 못한것.push(`${이름} 앞쪽 ${답!.dropped}줄은 밀려나 없다`);
    if (답?.restarted === true) 못한것.push(`${이름} 번호가 다시 시작됐다 — 도중에 게임이 다시 켜졌다`);
  }
  return {
    ...(오류 === undefined ? { 값 } : { 오류 }),
    걸린ms,
    로그: (로그?.logs ?? []).map((l) => `${l.occurredAt} ${l.type} ${l.message}`),
    게임오류: (게임오류?.errors ?? []).map((l) => `${l.occurredAt ?? l.time} ${l.type} ${l.message}${l.stack === '' ? '' : `\n${l.stack}`}`),
    알림: (알림?.events ?? []).map((e) => `${e.occurredAt} ${e.type}${'scene' in e ? ` ${e.scene}` : ''}`),
    ...(화면 === null ? {} : { 화면 }),
    못한것,
    배율,
    배율바꿈,
    통신오류,
    입력못놓음,
    도중화면: 찍기?.장들 ?? [],
    도중간격ms: 간격ms,
    ...(돌릴까 ? { 시간표: 재.끝낸다(시작 + 걸린ms) } : {}),
    ...(멈춤?.멈춘뒤배율 === undefined ? {} : { 멈춘뒤배율: 멈춤.멈춘뒤배율 }),
    알림말: [...풀림.알림말, ...(멈춤?.알림말 ?? [])],
    멈춘채: 풀림.멈춘채,
    ...(셈?.나온 ? { 나온것: 셈.나온 } : {}),
    ...(읽은 === undefined ? {} : { 값기록: 덧?.볼?.계산 === undefined ? 읽은.기록 : { ...읽은.기록, 계산: 덧.볼.계산 }, ...(읽은.사진 === undefined ? {} : { 어긋난사진: 읽은.사진 }) }),
    ...(끝글 === undefined ? {} : { 끝글 }),
    ...(출발 === undefined ? {} : { 출발 }),
    ...(장면들.length === 0 ? {} : { 장면들 }),
    ...((멈춘?.멈춤 ?? null) === null ? {} : { 멈춤: 멈춘!.멈춤!, ...(멈춘!.사진 === undefined ? {} : { 멈춤사진: 멈춘!.사진 }) }),
  };
}

/** 0 끝까지 돌았다 · 1 함수가 던졌거나 한도를 넘겼다 · 2 부를 수 없다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link): Promise<number> {
  const 것 = await 부를준비('authoring-game-play', '[조작 도우미]', 인자, 트리, env);
  if (것 === null) return 2;
  const { 이름, 넘길, 환경, 비밀들, 자료 } = 것;
  // 학습 세션에서 계획 없이 --max 도 안 줬으면 짧은 재기다 — 기본 90초를 60초로 줄인다
  const 초 = 배우는중인가(자료) && 것.계획 === undefined && !것.초준 ? Math.min(것.초, 계획없이초) : 것.초;
  const 막힘 = 막힘글(자료);
  if (막힘 !== null) {
    console.error(막힘);
    return 2;
  }
  // 학습 세션만 — 앞 회고 · 계획 · 손만 고친 되풀이 · 다섯 번 안 늚을 본다
  const 지도줄 = (자료 === undefined ? null : 지금지도(자료))?.줄들 ?? [];
  const 막 = 배움막기(자료, 초, 것.계획, 지도줄, 자료 === undefined ? [] : 판기록들(자료));
  if (막 !== null && '막음' in 막) {
    console.error(`[조작 도우미] ${막.막음}`);
    return 2;
  }
  if (막 === null && 것.계획 !== undefined) console.error('[조작 도우미] 학습 세션이 아니라 --plan 을 안 쓴다 — 볼값을 안 읽는다');
  let 링크: Link;
  try {
    링크 = 길 ?? (await gameLink(환경));
  } catch (e) {
    console.error(`[조작 도우미] 게임에 못 붙었다 — ${비밀가리기(이유(e), 비밀들)}`);
    return 2;
  }
  // 학습 세션만 — 놓기가 있는 맵 장면은 심기 지도를 만든 뒤에 연다
  const 심기 = await 장면심기검사(자료, 링크, 막?.곳);
  if (심기?.막음 != null) {
    console.error(심기.막음);
    return 2;
  }
  if (심기?.안내 !== undefined) console.error(심기.안내);
  // 시뮬이 고른 순서가 있으면 판은 조작 도우미가 그 순서대로 한다 — 판 함수는 손동작만 돌려준다. 행동기록은 여기 것이라 함수가 끊겨도 남는다
  // 멈춰 둔 판을 같은 계획으로 이어 부르면 앞 기록에 이어 붙인다(시간 한도를 넘는 판은 여러 번에 나눠 돈다)
  const 따라감: 따라간기록 | undefined = 막?.따라갈 === undefined ? undefined : 새기록(자료 !== undefined && 멈춤표시읽기(자료) !== null ? 판기록들(자료).filter((r) => r.값기록?.계획 === 것.계획).at(-1) : undefined);
  // fun QA 실제 플레이 — 시뮬 최선 작전으로 따라 하고 기록을 그 맵 기록 파일에 잇는다. 끊겨도 이어 부를 수 있게 게임을 멈춘 채 둔다
  const 펀 = 것.펀QA === undefined ? null : 자료 === undefined ? '자료 폴더가 없어 --funqa 를 쓸 수 없다 — 작성 세션 안에서 부른다' : 펀QA준비(자료, 것.펀QA, {}, 것.펀QA확인 === true ? '확인' : '실제', 녹화읽기(트리));
  if (typeof 펀 === 'string') {
    console.error(`[조작 도우미] ${펀}`);
    return 2;
  }
  const 맵 = 것.맵 === undefined ? null : 자료 === undefined ? '자료 폴더가 없어 --map 을 쓸 수 없다' : 맵걷기준비(자료, 것.맵, 초 * 1000);
  if (typeof 맵 === 'string') {
    console.error(`[맵 걷기] ${맵}`);
    return 2;
  }
  const 함수 = 맵 !== null ? 맵.함수(것.함수) : 펀 !== null ? 펀.함수(것.함수) : 따라감 === undefined ? 것.함수 : 순서대로함수(것.함수, 막!.따라갈!, 따라감);
  let r: 조작결과;
  // 셸이 한도에서 끊으면 SIGTERM 이 온다 — 눌러 둔 입력을 놓고 끝낸다
  const 끊기 = new AbortController();
  const 끊음 = (): void => 끊기.abort();
  process.once('SIGTERM', 끊음);
  process.once('SIGINT', 끊음);
  try {
    r = await 돌린다(링크, 함수, 환경, 초 * 1000, 끊기.signal, { 도중화면ms: (것.화면초 ?? (맵 === null ? 기본화면초 : 맵화면초)) * 1000, 멈춤: 것.멈춤 || 펀 !== null, 자료, 판장면멈춤: true, 부름: 부름글(이름, 넘길), ...(막 === null ? {} : { 볼: 막 }) });
  } catch (e) {
    console.error(`[조작 도우미] 게임에 못 붙었다 — ${비밀가리기(이유(e), 비밀들)}`);
    return 2;
  } finally {
    process.off('SIGTERM', 끊음);
    process.off('SIGINT', 끊음);
  }
  if (따라감 !== undefined) r.따라감 = 따라감;
  const 펀끝 = 펀?.남기기();
  const 맵끝 = 맵?.남기기() ?? [];
  if ((심기?.못만듦.length ?? 0) > 0) r.심기지도못만듦 = 심기!.못만듦;
  판에치트달기(자료, r);
  const 기록 = 기록남기기(자료, 이름, 넘길, r, 비밀들);
  const 글 = [
    `[조작 도우미] ${이름} ${r.오류 === undefined ? '끝' : '멈춤'} · ${(r.걸린ms / 1000).toFixed(1)}초${기록 === null ? '' : ` · 기록 ${기록}.json${r.화면 === undefined ? '' : ' · 끝 화면 .jpg'}`}`,
    ...덧줄(r, 기록),
    ...(r.멈춤 === undefined || 막 === null || 막.곳 === undefined ? [] : 곳맵줄(지도줄, 막.곳)),
    ...(r.오류 === undefined ? [] : [`오류: ${r.오류}`]),
    ...(펀 === null ? [] : [펀끝 === null ? 'fun QA 플레이 기록 없음 — 게임에 못 들어갔다. 판 함수가 그 맵 · 인원 · 캐릭터 · 설치물로 들어가는지 본다' : 펀끝 === undefined ? 'fun QA 플레이 이어 하기 — 판이 끝나지 않았다. 같은 명령을 다시 부르면 이어 한다' : `fun QA 플레이 끝 — ${펀끝}`]),
    ...맵끝,
    ...몇줄('게임 로그', r.로그),
    ...몇줄('게임 오류', r.게임오류),
    ...몇줄('알림', r.알림),
    ...(r.못한것.length === 0 ? [] : [`못 한 것: ${r.못한것.join(' · ')}`]),
  ].join('\n');
  console.log(비밀가리기(글, 비밀들));
  // 정리하라는 알림은 판을 하는 동안에도 보여야 한다 — 값을 찍은 뒤 맨 끝에 붙인다
  const 알림 = 자료 === undefined ? [] : 정리알림(자료);
  if (r.오류 === undefined) console.log(결과글(r.값, 비밀들));
  if (알림.length > 0) console.log(알림.join('\n'));
  return r.오류 === undefined ? 0 : 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // 막힌 명령을 기다리는 함수가 남아 있을 수 있다 — 바로 끝낸다
  process.exit(await 실행(process.argv.slice(2)));
}
