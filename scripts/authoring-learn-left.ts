// 스스로 끝낸 학습 세션이 남긴 것 — 배우기 단계는 남은 배울 것 · 값 줄 없는 종류 · 덜 봄 · 추측 정리 · 지도에 남길 것, 옛 게임플레이 단계는 못 깬 곳 · 열린 물음까지 (도메인/게임 §3.10 「끝내는 때」 · 「덜 봄 · 추측 정리」)
// authoring-learn 이 300줄에 닿아 끝 조건 계산을 떼어 냈다
// 쓰는 법: npx tsx scripts/authoring-learn-left.ts <자료 폴더> — 정리할 줄 열쇠 · 지도에 없는 값 파일 필드 · 안 펼친 빌드 데이터 · 빠진 속성 규칙 · 다시 넘길 맵을 한 줄에 하나씩 찍는다(폰 없이 파일만 읽는다)
import { pathToFileURL } from 'node:url';

import { 믿음 } from '../apps/admin/src/prd/gameKinds.js';
import { type 지도줄, 지금지도 } from './authoring-game-find.js';
import { 빌드인스턴스, 속성빠짐, 안펼친데이터, 안펼친요약, 필드빠짐 } from './authoring-game-fields.js';
import { 다시넘길곳들 } from './authoring-game-info.js';
import { 넘기기출현기 } from './authoring-game-info-unseen.js';
import { 안적은새것 } from './authoring-game-play-gate.js';
import { 곳정보남음, 이름글, 값빠짐찾기, 값파일들, 지금원소거절 } from './authoring-game-values.js';
import { 열린물음, 오늘글 } from './authoring-game-tree.js';
import { 값파일기록들, 대볼기록들, 판기록들 } from './authoring-learn-check.js';
import { 놀이시작뒤 } from './authoring-learn-io.js';
import { 목록글 } from './authoring-learn-map.js';
import { 남은깰곳 } from './authoring-learn-play.js';
import { 가른줄들, 대봄틀림, 빌드근거, 안받은안옮김, 있는번호들, 지금빌드 } from './authoring-learn-prd.js';
import { 남은배울것 } from './authoring-learn-retro.js';

/** 시험 뒤 다시 배우기에 정리할 줄이 남았으면 줄마다 더하는 시간과 상한 — 16116 은 15분 시험에서 예측 여덟도 못 쟀다(2026-11-29 사용자) */
const 정리줄_ms = 30_000;
const 정리상한_ms = 120 * 60_000;
export const 정리시간 = (기본_ms: number, 줄수: number): number => Math.min(기본_ms + 줄수 * 정리줄_ms, 정리상한_ms);

/**
 * 정리할 줄 — 요구가 될 수 있는데 덜 봄 · 추측이거나 확인인데 본 횟수가 모자라 지도에만 남은 줄의 열쇠. 대봄을 달아 확인으로 올리거나 data.안옮김 에 이유를 적어야 빠진다.
 * 치트로 봤거나 사람이 바로잡은 줄은 확인으로 올려도 PRD 로 못 가 뺀다. 16116 에서 이런 줄이 280 이었다(2026-11-29 사용자 「검증 가능한 건 모두 넣기」)
 * 안 받는 안옮김 이유(판 기록 없음 · 곳 닫힘)와 빌드 데이터 근거 줄도 다시 내민다 — 16119 는 앞 것으로 약 200줄이 빠졌고 뒤 것은 확인으로 PRD 에 갔다
 */
export function 정리할줄(자료: string): string[] {
  const 지금 = 지금지도(자료);
  if (지금 === null) return [];
  // 확인으로 올렸어도 대봄이 맞은 판이 모자라면(고정 2 · 랜덤 10) 아직 못 간다 — 목록에서 빠지면 그대로 끝났다.
  // 대봄이 지금 판 기록과 안 맞는 확인 줄(새 판이 어긋난 모순 · 확인 기준에 못 미침)도 덜 봄으로 내리고 물음을 열 때까지 남는다(AIM-F6-01)
  const 다시 = (까닭: string): boolean => 까닭 === 믿음.SEEN || 까닭 === 믿음.GUESS || 까닭 === 빌드근거 || 까닭.startsWith(안받은안옮김) || 까닭.startsWith(대봄틀림) || /^\d+번 봄 — /.test(까닭);
  return 가른줄들(지금, 지금빌드(자료), 있는번호들(자료, []), 대볼기록들(자료)).flatMap(({ 줄, 가름 }) =>
    가름.갈래 === '지도' && 다시(가름.까닭) && !(줄.learned?.marks ?? []).some((m) => m === 'CHEAT' || m === 'HUMAN') ? [줄.key] : []);
}

/** 지도에 남길 것 — 값 파일 필드 · 안 펼친 빌드 데이터 · 속성 규칙 · 다시 넘길 맵. 지도를 못 읽으면 빈 것 */
function 지도빠짐(자료: string): { 필드: string[]; 펼침: string[]; 속성: string[]; 인스턴스: Map<string, string[]>; 다시: { 곳: string; 안본: string[] }[] } {
  const 지도 = 지금지도(자료);
  const 값파일 = 값파일기록들(자료);
  const 인스턴스 = 지도 === null ? new Map<string, string[]>() : 빌드인스턴스(자료);
  return 지도 === null
    ? { 필드: [], 펼침: [], 속성: [], 인스턴스, 다시: [] }
    : { 필드: 필드빠짐(지도.줄들, 값파일), 펼침: 안펼친데이터(인스턴스, 지도.줄들, 값파일, 지금원소거절(자료)), 속성: 속성빠짐(자료, 지도.줄들, 값파일), 인스턴스, 다시: 다시넘길곳들(자료, 지도.줄들, 판기록들(자료), 넘기기출현기(자료)) };
}

/** 지도에 남길 것의 수 — 헛이음 · 시험 뒤 다시 배우기가 정리할 줄과 같이 센다 */
export function 지도빠짐수(자료: string): number {
  const 빠짐 = 지도빠짐(자료);
  return 빠짐.필드.length + 빠짐.펼침.length + 빠짐.속성.length + 빠짐.다시.length;
}

/** 다시 넘길 맵 한 줄 — 안펼침 이유로 닫히지 않는다. 다시 넘겨 끝까지 간 기록이 생겨야 빠진다 */
const 다시줄 = (x: { 곳: string; 안본: string[] }): string =>
  `${x.곳} 는 출현기가 부르는 프리팹 ${x.안본.length}건(${목록글(x.안본, 5)})을 아직 못 봤다. 그 맵에서 npx tsx scripts/authoring-game-info.ts 를 다시 부른다(한 번 더 처음부터 넘긴다). 앞서 적은 data.안펼침 이유 가운데 이번에 펼친 것은 지운다. 판이 계속 져서 끝 웨이브까지 못 넘기면 그 STAGE data.정보못모음 에 이유를 적는다`;

/** 정리 · 지도에 남길 것 — 게임 작성의 마지막 학습 단계(게임 배우기)가 끝나기 전에 다 채워야 한다 */
export function 정리남은것(자료: string): string[] {
  const 정리 = 정리할줄(자료);
  const { 필드, 펼침, 속성, 인스턴스, 다시 } = 지도빠짐(자료);
  return [
    ...(정리.length === 0 ? [] : [`덜 봄 · 추측 정리 ${정리.length}(${목록글(정리, 5)})`]),
    ...(다시.length === 0 ? [] : [`다시 넘길 맵 ${다시.length}(${목록글(다시.map((x) => x.곳), 5)})`]),
    ...(필드.length === 0 ? [] : [`지도에 없는 값 파일 필드 ${필드.length}(${목록글(필드, 5)})`]),
    ...(펼침.length === 0 ? [] : [`안 펼친 빌드 데이터 ${펼침.length}(${목록글(안펼친요약(인스턴스, 펼침), 5)})`]),
    ...(속성.length === 0 ? [] : [`속성 규칙 빠짐 ${속성.length}(${목록글(속성, 5)})`]),
  ];
}

/**
 * 빈 목록이면 끝이다. 단계가 없으면 배우기, 있으면 게임플레이(옛 상태로 이어 하는 작성만 — 게임 작성은 이제 게임플레이로 안 넘어간다 · 2026-11-29 사용자 「게임 기능 · fun QA 분리」).
 * 정리 · 지도에 남길 것은 두 단계 다 본다 — 게임 배우기가 마지막 학습 단계다
 */
export function 끝조건남은것(자료: string, 게임플레이: boolean, 지도: { 줄들: 지도줄[]; 이름: Map<string, string> }, 지금: number, 빌드?: string): string[] {
  const 오늘 = 오늘글(지금);
  if (게임플레이) {
    const 열린 = 열린물음(지도, 오늘, 빌드).length;
    return [...남은깰곳(지도.줄들, 놀이시작뒤(자료, 판기록들(자료))), ...곳정보남음(지도.줄들, 자료), ...(열린 === 0 ? [] : [`열린 물음 ${열린}`]), ...정리남은것(자료)];
  }
  const 안적은 = 안적은새것(자료, false);
  // 값 파일이 있는 종류는 안적은새것이 이름 글자로 안 보니, 값 줄이 없는 종류가 남았는지는 여기서 따로 본다
  const 빠짐 = 값빠짐찾기(값파일들(자료), 지도.줄들);
  return [
    ...남은배울것(지도, 오늘, 빌드, 안적은 === null ? [] : [...안적은.이름들, ...안적은.처음]),
    ...(빠짐 === null ? [] : [`${[...(빠짐.줄없음.length === 0 ? [] : [`값 줄 없는 종류 ${빠짐.줄없음.length}`]), ...(빠짐.치트없음.length === 0 ? [] : [`치트 표시 없는 종류 ${빠짐.치트없음.length}`])].join(' · ')}(${이름글([...빠짐.줄없음, ...빠짐.치트없음])})`]),
    ...정리남은것(자료),
  ];
}

/** 목록 명령이 찍는 글 */
export function 남은목록글(자료: string): string {
  const 정리 = 정리할줄(자료);
  const { 필드, 펼침, 속성, 인스턴스, 다시 } = 지도빠짐(자료);
  return [
    `# 덜 봄 · 추측 정리 ${정리.length}`, ...정리,
    `# 다시 넘길 맵 ${다시.length} — 클리어했거나 끝까지 넘긴 맵이어도 출현기가 부르는 프리팹을 못 본 것이 남았다`, ...다시.map(다시줄),
    `# 지도에 없는 값 파일 필드 ${필드.length} — 그 종류 값 줄 data 에 같은 이름 칸으로 적거나 data.안옮김칸 { "<칸>": "<이유>" } 에 적는다`, ...필드,
    `# 안 펼친 빌드 데이터 ${펼침.length}(${안펼친요약(인스턴스, 펼침).join(' · ')}) — 그 인스턴스를 쓰는 오브젝트를 실행 중에 펼친다(판 안에만 생기면 그 상태를 만든다). 못 펼치면 아무 줄 data.안펼침 { "<타입>/<인스턴스>": "<이유>" } 에 적는다. 「목록 원소라 못 펼친다」 이유는 값 파일 목록칸에 「원소 [i] 를 못 읽음」(지금 빌드에서 옛 SDK 가 거절한 기록)이 남았을 때만 받는다 — 지금 빌드에서 그 목록을 가진 오브젝트(출현기)를 다시 펼친다(깼거나 끝까지 넘긴 맵도 그 맵에서 npx tsx scripts/authoring-game-info.ts 를 다시 부른다. 출현기 값 파일에 웨이브 데이터가 없으면 펼치기만 하고, 출현기가 부르는 프리팹 가운데 안 본 것이 남았으면 처음부터 한 번 더 넘긴다)`, ...펼침,
    `# 속성 규칙 빠짐 ${속성.length} — 판정 칸 · 막는 물체 묶음 · 비용 칸마다 규칙 줄 하나(data.속성 에 이 이름 · 대봄 · data.표본). 규칙이 아닌 칸은 data.안옮김칸 에 이유`, ...속성,
  ].join('\n');
}

if (process.argv[2] !== undefined && process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(남은목록글(process.argv[2]));
