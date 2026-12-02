// 멈춰 가며 하기 — 조작 함수를 부르기 직전에 멈춘 게임을 풀고, 끝난 바로 뒤에 다시 멈춘다 (authoring-game-play 의 돌린다가 쓴다)
import type { Game } from 'control-cli';

import { 멈춤표시읽기, 멈춤표시쓰기, 멈춤표시지우기 } from './authoring-game-freeze.js';
import { 배우는중인가 } from './authoring-learn-retro.js';

/** 돌린다의 해본다 — 던지면 못한것에 적고 null */
export type 해보기 = <T>(무엇: string, 일: () => Promise<T>) => Promise<T | null>;

const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export interface 풀림 {
  /** 함수가 도는 배율 — 풀었으면 푼 뒤 값 */
  배율: number | null;
  알림말: string[];
  /** 표시가 있는데 못 풀었다 */
  멈춘채: boolean;
}

/**
 * 부르기 앞 값(배율)을 읽은 뒤 함수를 부르기 직전에 부른다. 표시가 있고 0배면 푼다 — 멈춘 채 부르면 함수가 한도를 넘겨 「짐」으로 굳는다.
 * 표시가 없으면 0배여도 안 푼다 — 게임이 스스로 멈춘 화면을 덮지 않는다
 */
export async function 풀기(게임: Pick<Game, 'setTimeScale'>, 자료: string | undefined, 앞배율: number | null, 해본다: 해보기): Promise<풀림> {
  const r: 풀림 = { 배율: 앞배율, 알림말: [], 멈춘채: false };
  const 표시 = 자료 === undefined ? null : 멈춤표시읽기(자료);
  if (자료 === undefined || 표시 === null) {
    if (앞배율 === 0) r.알림말.push('지금 시간 배율이 0 이다 — 이 명령이 멈춘 것이 아니라 풀지 않았다(일시정지 창이거나 손으로 멈춤). 판이 안 흐른다');
    return r;
  }
  // 게임을 다시 켰거나 손으로 푼 것이다 — 표시만 지운다
  if (앞배율 === 0 && 표시.배율 !== 0) {
    if ((await 해본다('멈춘 게임 풀기', () => 게임.setTimeScale(표시.배율))) === null) {
      r.멈춘채 = true;
      r.알림말.push('멈춰 둔 게임을 못 풀었다 — 판이 안 흐른다');
      return r;
    }
    r.배율 = 표시.배율;
  } else if (앞배율 === 0) {
    // 게임이 스스로 멈춘 채 불렸던 판을 멈춰 풀 값이 0 으로 적혔다 — 풀 것이 없지만 말없이 두면 판이 왜 안 흐르는지 모른다
    r.알림말.push('지금 시간 배율이 0 이다 — 멈춤 표시의 풀 값도 0 이라 풀지 않았다. 판이 안 흐른다');
  }
  if (앞배율 !== null) 멈춤표시지우기(자료);
  return r;
}

export interface 멈춤 {
  /** 멈추고 되읽은 값 — 멈추기를 안 했으면(이미 0배 · 자료 폴더 모름) 없다 */
  멈춘뒤배율?: number | null;
  알림말: string[];
}

/**
 * 함수가 끝난 바로 뒤 — 입력을 놓기 전에 멈춘다. 표시를 먼저 쓰고 멈춘다(멈춘 뒤 표시가 안 써지면 아무도 못 푼다).
 * 풀 값은 함수가 배율을 바꿨으면 부르기 앞 값, 아니면 지금 값이다
 */
export async function 멈추기(게임: Pick<Game, 'timeScale' | 'setTimeScale'>, 자료: string | undefined, 풀린배율: number | null, 배율바꿈: boolean, 해본다: 해보기): Promise<멈춤> {
  const 지금 = await 해본다('시간 배율 읽기', () => 게임.timeScale());
  if (지금 === null) return { 멈춘뒤배율: null, 알림말: [] };
  // 함수가 스스로 0 으로 만들고 끝난 것은 우리가 멈춘 것과 같이 표시를 남긴다 — 안 남기면 다음에 아무도 못 풀어 게임이 0배에 갇힌다
  const 함수가멈춤 = 지금 === 0 && 배율바꿈 && 풀린배율 !== null && 풀린배율 !== 0;
  if (지금 === 0 && !함수가멈춤) return { 알림말: ['게임이 이미 멈춰 있다(시간 배율 0) — 멈춤 표시를 안 썼으니 다음에 불러도 풀지 않는다'] };
  // 표시를 못 남기면 멈추지 않는다. 되읽은 값을 안 돌려주면(함수가 멈춘 판) 돌린다가 부르기 앞 배율로 되돌린다
  const 못남김 = (왜: string): 멈춤 => ({ ...(지금 === 0 ? {} : { 멈춘뒤배율: 지금 }), 알림말: [왜] });
  if (자료 === undefined) return 못남김('자료 폴더를 몰라 멈춤 표시를 못 써서 멈추지 않았다');
  try {
    멈춤표시쓰기(자료, 배율바꿈 && 풀린배율 !== null ? 풀린배율 : 지금);
  } catch (e) {
    return 못남김(`멈춤 표시를 못 써서 멈추지 않았다(${까닭(e)})`);
  }
  if (함수가멈춤) return { 멈춘뒤배율: 0, 알림말: [] };
  await 해본다('시간 배율 멈추기', () => 게임.setTimeScale(0));
  const 뒤 = await 해본다('시간 배율 되읽기', () => 게임.timeScale());
  // 못 멈췄으면 표시가 거짓이다 — 남기면 다음에 0배가 아닌 게임에서 헛되이 지워질 뿐이지만 깨끗이 치운다
  if (뒤 !== null && 뒤 !== 0) 멈춤표시지우기(자료);
  return { 멈춘뒤배율: 뒤, 알림말: [] };
}

/**
 * 게임 시간을 건드리는 도구(멈춘 게임을 풀어 움직이는 도구 · 배율을 변경해 묻는 도구)는 끝날 때 이것을 부른다. 새 도구도 따로 쓰지 말고 이것을 부른다.
 * 배우는 중이고 판이 진행 중이면(그냥 두면 질 수 있다) 멈춘 채 돌려주고 다음 도구가 풀기로 푼다. AI 가 결과를 읽고 생각하는 몇 분 동안 판이 혼자 흘러 졌다
 * (16054 조작 도우미가 한도로 끝난 뒤 · 16098 계획으로 부른 판 · 16133 정보 모으기 뒤).
 * 판중은 도구가 정한다. 늘 판 안에서 부르는 도구(정보 모으기 · 맵 훑기 · 심기 묻기)는 참이고, 조작 도우미는 한도로 끝났거나 계획으로 부른 판만 참이다.
 * 메뉴 이동 · 맵 들어가기처럼 계획 없이 스스로 끝난 함수 뒤에 멈추면 게임 시간으로 기다리는 로딩 · 장면 전환이 안 넘어가고, AI 가 control-cli 로 직접 누를 때 0 배인 줄 모른다(16133).
 * 멈추라(--freeze · 판 중간 멈춤)면 배우는 중이 아니어도 멈춘다. 안 멈추면 null
 */
export async function 끝에멈추기(게임: Pick<Game, 'timeScale' | 'setTimeScale'>, 자료: string | undefined, 풀린배율: number | null, 배율바꿈: boolean, 해본다: 해보기, o: { 판중: boolean; 멈추라?: boolean }): Promise<멈춤 | null> {
  return o.멈추라 === true || (o.판중 && 배우는중인가(자료)) ? 멈추기(게임, 자료, 풀린배율, 배율바꿈, 해본다) : null;
}
