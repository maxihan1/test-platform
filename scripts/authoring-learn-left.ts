// 스스로 끝낸 학습 세션이 남긴 것 — 배우기 단계는 남은 배울 것, 게임플레이 단계는 못 깬 곳 · 값 줄 없는 종류 · 열린 물음 · 덜 봄 · 추측 정리 (도메인/게임 §3.10 「끝내는 때」 · 「덜 봄 · 추측 정리」)
// authoring-learn 이 300줄에 닿아 끝 조건 계산을 떼어 냈다
// 쓰는 법: npx tsx scripts/authoring-learn-left.ts <자료 폴더> — 정리할 줄 열쇠와 지도에 없는 값 파일 필드를 한 줄에 하나씩, 아직 안 펼친 빌드 타입을 단서로 찍는다(폰 없이 파일만 읽는다)
import { pathToFileURL } from 'node:url';

import { 믿음 } from '../apps/admin/src/prd/gameKinds.js';
import { type 지도줄, 지금지도 } from './authoring-game-find.js';
import { 필드빠짐, 안펼친타입 } from './authoring-game-fields.js';
import { 안적은새것 } from './authoring-game-play-gate.js';
import { 곳정보남음, 이름글, 값빠짐찾기, 값파일들 } from './authoring-game-values.js';
import { 열린물음, 오늘글 } from './authoring-game-tree.js';
import { 값파일기록들, 대볼기록들, 판기록들 } from './authoring-learn-check.js';
import { 놀이시작뒤 } from './authoring-learn-io.js';
import { 목록글 } from './authoring-learn-map.js';
import { 남은깰곳 } from './authoring-learn-play.js';
import { 가른줄들, 있는번호들, 지금빌드 } from './authoring-learn-prd.js';
import { 남은배울것 } from './authoring-learn-retro.js';

/** 시험 뒤 다시 배우기에 정리할 줄이 남았으면 줄마다 더하는 시간과 상한 — 16116 은 15분 시험에서 예측 여덟도 못 쟀다(2026-11-29 사용자) */
const 정리줄_ms = 30_000;
const 정리상한_ms = 120 * 60_000;
export const 정리시간 = (기본_ms: number, 줄수: number): number => Math.min(기본_ms + 줄수 * 정리줄_ms, 정리상한_ms);

/**
 * 정리할 줄 — 요구가 될 수 있는데 덜 봄 · 추측이거나 확인인데 본 횟수가 모자라 지도에만 남은 줄의 열쇠. 대봄을 달아 확인으로 올리거나 data.안옮김 에 이유를 적어야 빠진다.
 * 치트로 봤거나 사람이 바로잡은 줄은 확인으로 올려도 PRD 로 못 가 뺀다. 16116 에서 이런 줄이 280 이었다(2026-11-29 사용자 「검증 가능한 건 모두 넣기」)
 */
export function 정리할줄(자료: string): string[] {
  const 지금 = 지금지도(자료);
  if (지금 === null) return [];
  // 확인으로 올렸어도 대봄이 맞은 판이 모자라면(고정 2 · 랜덤 10) 아직 못 간다 — 목록에서 빠지면 그대로 끝났다
  return 가른줄들(지금, 지금빌드(자료), 있는번호들(자료, []), 대볼기록들(자료)).flatMap(({ 줄, 가름 }) =>
    가름.갈래 === '지도' && (가름.까닭 === 믿음.SEEN || 가름.까닭 === 믿음.GUESS || /^\d+번 봄 — /.test(가름.까닭)) && !(줄.learned?.marks ?? []).some((m) => m === 'CHEAT' || m === 'HUMAN') ? [줄.key] : []);
}

/** 지도에 없는 값 파일 필드 수 — 헛이음 · 시험 뒤 다시 배우기가 정리할 줄과 같이 센다 */
export function 빠진필드수(자료: string): number {
  const 지도 = 지금지도(자료);
  return 지도 === null ? 0 : 필드빠짐(지도.줄들, 값파일기록들(자료)).length;
}

/** 빈 목록이면 끝이다. 단계가 없으면 배우기, 있으면 게임플레이 */
export function 끝조건남은것(자료: string, 게임플레이: boolean, 지도: { 줄들: 지도줄[]; 이름: Map<string, string> }, 지금: number, 빌드?: string): string[] {
  const 오늘 = 오늘글(지금);
  if (게임플레이) {
    const 열린 = 열린물음(지도, 오늘, 빌드).length;
    // 정리는 마지막 학습 단계에서만 본다 — 게임플레이가 줄을 더 만든다
    const 정리 = 정리할줄(자료);
    const 필드 = 필드빠짐(지도.줄들, 값파일기록들(자료));
    return [...남은깰곳(지도.줄들, 놀이시작뒤(자료, 판기록들(자료))), ...곳정보남음(지도.줄들, 자료), ...(열린 === 0 ? [] : [`열린 물음 ${열린}`]), ...(정리.length === 0 ? [] : [`덜 봄 · 추측 정리 ${정리.length}(${목록글(정리, 5)})`]), ...(필드.length === 0 ? [] : [`지도에 없는 값 파일 필드 ${필드.length}(${목록글(필드, 5)})`])];
  }
  const 안적은 = 안적은새것(자료, false);
  // 값 파일이 있는 종류는 안적은새것이 이름 글자로 안 보니, 값 줄이 없는 종류가 남았는지는 여기서 따로 본다
  const 빠짐 = 값빠짐찾기(값파일들(자료), 지도.줄들);
  return [
    ...남은배울것(지도, 오늘, 빌드, 안적은 === null ? [] : [...안적은.이름들, ...안적은.처음]),
    ...(빠짐 === null ? [] : [`${[...(빠짐.줄없음.length === 0 ? [] : [`값 줄 없는 종류 ${빠짐.줄없음.length}`]), ...(빠짐.치트없음.length === 0 ? [] : [`치트 표시 없는 종류 ${빠짐.치트없음.length}`])].join(' · ')}(${이름글([...빠짐.줄없음, ...빠짐.치트없음])})`]),
  ];
}

/** 목록 명령이 찍는 글 */
export function 남은목록글(자료: string): string {
  const 지도 = 지금지도(자료);
  const 값파일 = 값파일기록들(자료);
  const 정리 = 정리할줄(자료);
  const 필드 = 지도 === null ? [] : 필드빠짐(지도.줄들, 값파일);
  const 타입 = 안펼친타입(자료, 값파일);
  return [
    `# 덜 봄 · 추측 정리 ${정리.length}`, ...정리,
    `# 지도에 없는 값 파일 필드 ${필드.length} — 그 종류 값 줄 data 에 같은 이름 칸으로 적거나 data.안옮김칸 { "<칸>": "<이유>" } 에 적는다`, ...필드,
    `# 아직 안 펼친 빌드 타입 ${타입.length} — 단서일 뿐이다. 그 타입을 가진 오브젝트를 맵에서 찾아 펼친다(엔진 · 라이브러리 타입은 넘긴다)`, ...타입,
  ].join('\n');
}

if (process.argv[2] !== undefined && process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(남은목록글(process.argv[2]));
