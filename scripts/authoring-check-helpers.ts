// 도우미 인수인계 검사. 도우미 목록을 안 보고 도우미를 쓰거나 고쳤나 · 보조의 draft 도우미가 남았나 막고, 이미 있는 도우미 이름을 품은 신규 도우미를 짚는다
// 이름만 넘겨 CGP 는 맵 들어가기 함수가 약 20개가 됐다(2026-12-03 사용자 "지침을 제대로 지키는지 검사도구도 있어야해"). 정본은 도메인/작성 §3.6 팬아웃 공용 도우미 줄
import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import type { 파일글 } from './authoring-check-proc.js';
import { 내보낸이름들, 읽기 } from './authoring-check-smell.js';
import { 폴더인가 } from './authoring-screens-keep-io.js';

/** 도우미 목록 명령이 실행될 때마다 자료 폴더에 한 줄씩 남기는 파일. 이 검사가 목록을 봤나 확인한다 */
export const 목록표시 = 'helper-list.log';

/** 목록 명령이 부른다. 자료 폴더가 없거나 링크면 남기지 않는다 */
export function 목록표시남기기(자료: string | undefined, 폴더: string, 지금 = new Date()): void {
  if (!자료 || !폴더인가(자료)) return;
  appendFileSync(join(자료, 목록표시), `${지금.toISOString()} ${폴더}\n`);
}

const 도우미파일 = (경로: string): boolean => /\/(helpers|components)\/[^/]+\.ts$/.test(경로) && !경로.endsWith('.test.ts');
const 이름최소 = 4;

/** 막음. 이번에 도우미 파일을 쓰거나 고쳤는데 이 작성에서 도우미 목록을 한 번도 안 봤다. 자료 폴더를 모르면(웹 · API · 사람 세션) 못 가려 안 본다 */
export function 목록안봄(바뀐: readonly 파일글[], 자료: string | undefined): string[] {
  if (!자료) return [];
  const 도우미 = 바뀐.filter((f) => 도우미파일(f.경로));
  if (도우미.length === 0 || existsSync(join(자료, 목록표시))) return [];
  return [`${도우미[0]!.경로}:1 이번 작성에서 도우미 목록을 한 번도 안 보고 도우미 파일 ${도우미.length}개를 쓰거나 고쳤다. npx tsx scripts/authoring-helper-list.ts <폴더> 로 같은 일을 하는 도우미가 있는지 보고 맞춘다`];
}

/** 막음. 보조가 남긴 draft 도우미가 합친 뒤에도 남았다(fanout-game.md 합칠 때 · 정해 둔 도우미 파일로 옮기고 지운다) */
export function 남은draft(폴더글들: readonly 파일글[]): string[] {
  return 폴더글들.filter((f) => /\/helpers\/draft-[^/]+\.helper\.ts$/.test(f.경로)).map((f) => `${f.경로}:1 보조가 남긴 draft 도우미가 남았다. 정해 둔 도우미 파일로 옮기고 지운다`);
}

/**
 * 경고. 이번에 생긴 도우미 이름이 이미 있는 도우미 이름을 품거나 그 안에 들어간다(맵들어가기 · 셋째맵들어가기).
 * 같은 일이면 있는 것을 인자로 넓혀 쓴다(tpx-cases game.md §3). 기준 글을 못 읽으면 무엇이 새로 생겼나 몰라 안 본다
 */
export function 겹친이름(바뀐: readonly 파일글[], 폴더글들: readonly 파일글[], 기준글들: ReadonlyMap<string, string> | null): string[] {
  if (기준글들 === null) return [];
  const 바뀐경로 = new Set(바뀐.map((f) => f.경로));
  const 이름들 = (f: 파일글) => 내보낸이름들(읽기(f));
  const 있던: { 이름: string; 경로: string }[] = [];
  const 생긴: { 이름: string; 경로: string; 줄: number }[] = [];
  for (const f of 폴더글들.filter((x) => 도우미파일(x.경로))) {
    if (!바뀐경로.has(f.경로)) {
      있던.push(...이름들(f).map((e) => ({ 이름: e.이름, 경로: f.경로 })));
      continue;
    }
    const 기준 = 기준글들.get(f.경로);
    const 기준이름 = new Set(기준 === undefined ? [] : 이름들({ 경로: f.경로, 글: 기준 }).map((e) => e.이름));
    for (const e of 이름들(f)) (기준이름.has(e.이름) ? 있던 : 생긴).push({ ...e, 경로: f.경로 });
  }
  return 생긴.flatMap((n) => {
    const 짝 = [...있던, ...생긴].find((e) => e.이름 !== n.이름 && Math.min(e.이름.length, n.이름.length) >= 이름최소 && (n.이름.includes(e.이름) || e.이름.includes(n.이름)));
    return 짝 === undefined ? [] : [`${n.경로}:${n.줄} 신규 도우미 ${n.이름} 의 이름이 ${짝.이름}(${짝.경로})과 겹친다. 같은 일이면 있는 것을 인자로 넓혀 쓴다`];
  });
}
