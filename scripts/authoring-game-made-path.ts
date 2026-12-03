// 값 파일의 만든길 — 그 값이 생긴 장면에 들어온 판 기록부터 읽은 부름까지의 조작 도우미 · 정보 모으기 차례 (도메인/게임 §3.10 "게임 정보 먼저 쌓기" ②)
// 값 파일과 판 기록이 이어져 있지 않아 케이스 작성 AI 가 준비 단계를 짐작으로 짰다 — 풀에서 읽은 레벨 2~5 식물을 맵에 들어가자마자 읽는 케이스가 나왔다(2026-12-03 #16145)
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

const 기록이름꼴 = /^\d{17}-[^/\\]+\.json$/;
/** 거슬러 읽을 판 기록 수 — 한 판이 이보다 길면 앞쪽(장면 들어오기)이 잘린다. ponytail: 잘리면 생략만 적는다 */
const 거슬러상한 = 80;
const 인자글상한 = 160;
/** 판 기록 하나 상한 — 자식이 쓰는 폴더라 큰 파일 · 링크는 안 읽는다 */
const 기록글상한 = 4_000_000;
/** 한 부름 안에서는 판 기록이 안 늘어 같은 결과다 — 판 도중 펼치기가 종류마다 80건을 다시 읽지 않게 마지막 하나만 둔다 */
let 앞것: { 열쇠: string; 길: string[] } | null = null;

/** 부름 하나의 글 — `함수(인자 JSON)`. 인자가 길면 자른다 */
export function 부름글(함수: string, 인자: readonly unknown[]): string {
  let 글: string;
  try {
    글 = JSON.stringify(인자).slice(1, -1);
  } catch {
    글 = '(JSON 으로 못 바꾸는 인자)';
  }
  return `${함수}(${글.length > 인자글상한 ? `${글.slice(0, 인자글상한)}…` : 글})`;
}

/**
 * 그 장면의 판에서 지금까지 부른 차례 — 판 기록을 새것부터 거슬러, 끝 장면이 다른 기록(앞 판)을 만나면 그치고 처음 장면이 다른 기록(장면에 들어온 부름)까지 넣는다.
 * 장면을 모르는 기록(정보 모으기처럼 장면을 안 남긴 것)은 넣고 더 거슬러 간다. 지금 부르는 중이면 그 부름을 끝에 붙인다. 장면을 모르면 지금 부름만.
 * ponytail: 같은 장면을 다시 연 판(진 뒤 같은 맵 다시 시작)은 장면 이름으로 못 가른다 — 앞 판 기록까지 섞인다. 판 시작 표시가 생기면 그것으로 가른다
 */
export function 만든길(자료: string, 장면: string | null, 지금부름?: string): string[] {
  const 끝 = 지금부름 === undefined ? [] : [지금부름];
  if (장면 === null) return 끝;
  const 폴더 = join(자료, 게임자리.조작기록);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더).filter((x) => 기록이름꼴.test(x) && !/^\d{17}-지켜보기/.test(x)).sort();
  } catch {
    return 끝;
  }
  const 열쇠 = [자료, 장면, 이름들.length, 이름들.at(-1)].join('\0');
  if (앞것?.열쇠 !== 열쇠) 앞것 = { 열쇠, 길: 판길(폴더, 이름들, 장면) };
  return [...앞것.길, ...끝];
}

function 판길(폴더: string, 이름들: readonly string[], 장면: string): string[] {
  const 길: string[] = [];
  let 그침 = false;
  for (const 이름 of 이름들.slice(-거슬러상한).reverse()) {
    let 몸: { 함수?: unknown; 인자?: unknown; 장면들?: unknown };
    try {
      몸 = JSON.parse(안전히읽기(폴더, 이름, 기록글상한) ?? 'null') as typeof 몸;
      if (몸 === null || typeof 몸 !== 'object') continue;
    } catch {
      continue;
    }
    const 장면들 = Array.isArray(몸.장면들) ? 몸.장면들.filter((x): x is string => typeof x === 'string') : [];
    if (장면들.length > 0 && 장면들.at(-1) !== 장면) {
      그침 = true;
      break;
    }
    // 정보 모으기 · 함수 부르기 기록의 첫 인자는 작성 폴더 경로다 — 케이스로 옮길 것이 아니라 뺀다
    const 인자 = Array.isArray(몸.인자) ? (몸.함수 === '정보모으기' || 몸.함수 === '함수부르기' ? 몸.인자.slice(1) : 몸.인자) : [];
    if (typeof 몸.함수 === 'string') 길.unshift(`${부름글(몸.함수, 인자)} · ${게임자리.조작기록}/${이름}`);
    if (장면들.length > 0 && 장면들[0] !== 장면) {
      그침 = true;
      break;
    }
  }
  const 잘림 = !그침 && 이름들.length > 거슬러상한 ? [`… 앞 기록은 ${거슬러상한}건 넘게 거슬러 생략`] : [];
  return [...잘림, ...길];
}
