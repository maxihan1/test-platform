// fun QA 작성 — 시작 검사 · 지표를 정하는 세션 글 · 지도의 지표 줄 · 게임플레이 끝 조건 · 리포트 세션 글 · 리포트 파일 읽기 (도메인/게임 §3.10 「fun QA 작성」 결정 42)
// 리포트 모양은 서버 끝내기와 같은 함수(apps/admin/src/authoring/funQa.ts)로 본다 — 서버가 400 으로 거절하기 전에 같은 까닭으로 AI 에게 다시 묻는다
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 리포트검사, type 펀QA리포트 } from '../apps/admin/src/authoring/funQa.js';
import { 게임자리, 요소상한 } from './authoring-game.js';
import { type 지도줄, 지금지도, 지도읽기 } from './authoring-game-find.js';
import { 부른다 } from './authoring-io.js';
import { type 판기록, 앞조각들, 판기록들, 플레이조각 } from './authoring-learn-check.js';
import { 놀이시작뒤, 상태읽기 } from './authoring-learn-io.js';
import { type 곳플레이, type 학습닫힘, 곳플레이들, 무향상상한, 저장읽기, 최고플레이, 측정플레이들, 학습닫힘셈 } from './authoring-funqa-learn.js';
import { 곳셈, 남은깰곳 } from './authoring-learn-play.js';
import { 계정섞였나, 사유거르기 } from './authoring-reverse.js';
import { type 화면통로, 안전히읽기 } from './authoring-screens-keep-io.js';
import { type 글필드, 결과걸림 } from './authoring-words.js';

/** 리포트 세션 한 번의 마감 — 판 기록을 읽고 세기만 한다 */
export const 리포트마감ms = 30 * 60_000;

/** 이번 fun QA 가 한 판 수 — 계획으로 해 본 기록만 · 웨이브 넘기기(치트)는 빼고 · 놀이시작 뒤 것만 */
export const 이번판수 = (자료: string): number => 놀이시작뒤(자료, 판기록들(자료)).filter((r) => r.값기록 !== undefined && r.치트 !== true).length;

/** AI 가 리포트를 쓰는 자리 — 자료 폴더 안 */
export const 리포트자리 = 'funqa-report.json';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/**
 * fun QA 시작 검사 — 자료 대신 서버 학습 지도에 깰 곳(data.결과 가 있는 STAGE)이 있나. 막으면 사유, 아니면 null.
 * claude 를 부르기 전에 본다 — 깰 곳이 없으면 게임플레이가 끝나지 않고 지표도 스테이지에 못 단다
 */
export async function 펀QA시작막힘(통로: 화면통로): Promise<string | null> {
  const 못받음 = (왜: string): string => `학습 지도를 못 받았다(${왜}) — fun QA 는 게임 기능 작성이 배운 지도로 실행한다`;
  try {
    const 답 = await 부른다(통로.주소기지, 통로.토큰, `/authoring/requests/${통로.번호}/game-map`);
    const 글 = (답.몸 as { text?: unknown } | null)?.text;
    if (답.status !== 200 || typeof 글 !== 'string') return 못받음(`서버 ${답.status}`);
    return 곳셈(지도읽기(글).줄들, []).length > 0 ? null : '학습 지도에 클리어할 스테이지(data.결과 가 있는 STAGE)가 없다 — 게임 기능 작성으로 먼저 배운다';
  } catch (e) {
    return 못받음(e instanceof Error ? e.message : String(e));
  }
}

/** 학습이 닫힌 뒤 지표마다 이만큼 측정해야 게임플레이가 끝난다 — 리포트 화면이 "횟수 적음"을 붙이는 기준(셋보다 적으면)과 같다 */
export const 지표횟수 = 3;

/** 지도의 fun QA 지표 — 스테이지는 그 지표를 재는 STAGE 열쇠, 못잼은 잴 수 없는 이유 */
export interface 지표 { 열쇠: string; 번호: string; 이름: string; 스테이지?: string; 못잼?: string }

/** data.영역 "funqa" 에 data.번호 를 단 줄 — 뒤집힌 줄도 든다. 뒤집힌 지표의 번호도 이미 쓴 번호라 다시 주지 않는다 */
const 번호줄들 = (줄들: readonly 지도줄[]): (지도줄 & { 번호: string })[] =>
  줄들.flatMap((x) => {
    const d = 객체(x.learned?.data);
    return x.learned !== null && d.영역 === 'funqa' && 글인가(d.번호) ? [{ ...x, 번호: d.번호 }] : [];
  });

/** fun QA 작성 세션이 정한 지표 줄 — 다음 fun QA 가 같은 번호로 다시 잰다(뒤집힌 줄은 측정하지 않는다) */
export const 지표들 = (줄들: readonly 지도줄[]): 지표[] =>
  번호줄들(줄들).flatMap((x) => {
    const d = 객체(x.learned?.data);
    if (x.learned?.belief === 'OVERTURNED') return [];
    return [{ 열쇠: x.key, 번호: x.번호, 이름: x.name, ...(글인가(d.스테이지) ? { 스테이지: d.스테이지 } : {}), ...(글인가(d.못잼) ? { 못잼: d.못잼 } : {}) }];
  });

/** 접두사의 영숫자만 — 서버 리포트검사(apps/admin/src/authoring/funQa.ts)와 같게 정규식에 넣는다 */
const 접두사만 = (접두사: string): string => 접두사.replace(/[^A-Za-z0-9]/g, '');

/** 지표 줄의 틀린 곳 — 번호 형태(리포트 항목 id 와 같다) · 번호 겹침(뒤집힌 줄 포함) · 스테이지가 깰 곳(data.결과 가 있는 STAGE)이 아님. 리포트 항목은 모두 스테이지에 속하고, 게임플레이는 깰 곳의 판만 센다 */
export function 지표걸림(줄들: readonly 지도줄[], 접두사: string): string[] {
  const 들 = 지표들(줄들);
  const 모든 = 번호줄들(줄들);
  const 곳 = new Set(곳셈(줄들, []).map((x) => x.열쇠));
  const 꼴 = new RegExp(`^${접두사만(접두사)}-FQ-\\d{3}$`);
  return [
    ...(들.length === 0 ? ['지표 줄이 없다(data.영역 "funqa" · data.번호 를 단 줄)'] : []),
    ...들.filter((x) => !꼴.test(x.번호)).map((x) => `${x.열쇠} 의 번호 ${x.번호} 는 ${접두사}-FQ-<3자리> 형태가 아니다`),
    ...들.filter((x) => 모든.some((y) => y.번호 === x.번호 && y.key !== x.열쇠)).map((x) => `번호 ${x.번호} 가 ${x.열쇠} 와 다른 줄에 겹친다(뒤집힌 지표의 번호도 다시 쓰지 않는다)`),
    ...들.filter((x) => x.스테이지 === undefined || !곳.has(x.스테이지)).map((x) => `${x.열쇠} 의 data.스테이지 ${x.스테이지 ?? '(없음)'} 가 클리어할 스테이지(data.결과 가 있는 STAGE 줄 키)가 아니다`),
    ...들.filter((x) => x.못잼 !== undefined && !정당한못잼(x.못잼)).map((x) => `${x.열쇠} 의 data.못잼 "${x.못잼!.slice(0, 40)}" 은 못잼 이유가 아니다 — 시뮬불가 · 미클리어 · 횟수를 못 채움은 플레이로 측정한다(진 플레이도 측정값 · 학습 · 측정 모두 플레이 상한이 없다). 게임에서 그 값을 읽을 자리가 아예 없을 때만 못잼을 적는다`),
  ];
}

/** 자료 폴더 지도(배운 줄 얹은 것)의 지표 걸림 — 지표 세션 뒤 에이전트와 AI 가 스스로 보는 명령이 같이 쓴다 */
export const 지도지표걸림 = (자료: string, 접두사: string): string[] => 지표걸림(지금지도(자료)?.줄들 ?? [], 접두사);

/** 이어 달 번호 — 지도에 있는 가장 큰 번호(뒤집힌 지표 포함) 다음 */
export const 다음지표번호 = (줄들: readonly 지도줄[], 접두사: string): string =>
  `${접두사}-FQ-${String(Math.max(0, ...번호줄들(줄들).map((x) => Number(/-FQ-(\d{3})$/.exec(x.번호)?.[1] ?? 0))) + 1).padStart(3, '0')}`;

/**
 * 못잼으로 안 받는 이유 — 시뮬불가 · 미클리어 · 횟수를 못 채움 · 상한은 플레이 결과라 측정값이다(진 플레이도 잰다).
 * 못잼은 게임에서 그 값을 읽을 자리가 아예 없을 때만이다(2026-12-05 사용자 · #16175 는 60건 모두에 "게이트가 맞추기 판을 2판까지만 열어" 를 적었다)
 */
// "사망 횟수" 처럼 지표 이름에 든 말로 정당한 이유가 막히지 않게 플레이 결과를 말하는 꼴만 본다
const 못잼아닌이유 = /시뮬|미클리어|클리어(하지)? ?못|못 ?깨|못 ?깬|못 ?깸|맞추기 ?판|(플레이|판) ?상한|게이트가|\d ?(회|판)를? ?(못|다 못|채우지)|(측정|플레이) ?\d ?회/u;
export const 정당한못잼 = (글: string): boolean => !못잼아닌이유.test(글);

/** 측정할 지표가 있는 스테이지 — 깰 곳에 단 · 정당한 못잼이 없는 지표. 이 스테이지만 학습 → 측정 두 단계로 센다 */
export const 측정할곳 = (줄들: readonly 지도줄[]): Set<string> => {
  const 깰곳 = new Set(곳셈(줄들, []).map((x) => x.열쇠));
  return new Set(지표들(줄들).flatMap((x) => (x.스테이지 !== undefined && 깰곳.has(x.스테이지) && (x.못잼 === undefined || !정당한못잼(x.못잼)) ? [x.스테이지] : [])));
};

/**
 * fun QA 스테이지 하나의 단계 — 학습(아직 안 닫힘) · 측정(닫혔고 측정 플레이가 지표횟수보다 적다) · 끝. 측정할 지표가 없는 스테이지면 null.
 * 측정 수는 학습이 닫힌 뒤의 플레이만 센다(2026-12-05 사용자 "그전에 학습을 제대로 해야 의미가 있을텐데"). 최고는 측정에 쓸 작전을 낸 학습 플레이
 */
export function 펀QA곳(줄들: readonly 지도줄[], 기록들: readonly 판기록[], 곳: string, 저장: Readonly<Record<string, 학습닫힘>> = {}): { 단계: '학습' | '측정' | '끝'; 닫힘: 학습닫힘 | null; 측정수: number; 최고: 곳플레이 | null } | null {
  if (!측정할곳(줄들).has(곳)) return null;
  const 닫힘 = 학습닫힘셈(줄들, 기록들, 곳, 저장);
  if (닫힘 === null) return { 단계: '학습', 닫힘, 측정수: 0, 최고: null };
  const 들 = 곳플레이들(줄들, 기록들, 곳);
  const 측정수 = 측정플레이들(들, 닫힘).length;
  return { 단계: 측정수 < 지표횟수 ? '측정' : '끝', 닫힘, 측정수, 최고: 최고플레이(들, 닫힘) };
}

/** 측정이 남은 지표 — 그 스테이지의 학습이 안 닫혔거나, 닫힌 뒤 측정 플레이가 지표횟수보다 적은 것 */
function 측정남은지표(줄들: readonly 지도줄[], 기록들: readonly 판기록[], 저장: Readonly<Record<string, 학습닫힘>>): { 번호: string; 스테이지: string; 놀이: number; 학습중: boolean }[] {
  const 곳들 = 측정할곳(줄들);
  return 지표들(줄들).flatMap((x) => {
    if (x.스테이지 === undefined || !곳들.has(x.스테이지) || (x.못잼 !== undefined && 정당한못잼(x.못잼))) return [];
    const 곳 = 펀QA곳(줄들, 기록들, x.스테이지, 저장)!;
    return 곳.단계 === '끝' ? [] : [{ 번호: x.번호, 스테이지: x.스테이지, 놀이: 곳.측정수, 학습중: 곳.단계 === '학습' }];
  });
}

/**
 * 스테이지마다 측정 플레이 이름 — 학습이 닫힌 뒤의 플레이만이다. 리포트 세션이 이것만 잰다(학습 플레이는 측정에 안 센다 · 결정 46).
 * 조각 — 시간 한도로 끊겨 이어 부른 플레이의 앞 조각 이름(마지막 조각 이름 → 앞 조각들). 앞 웨이브 2초 기록이 앞 조각에 있어 리포트가 같이 읽는다
 */
export function 측정플레이목록(자료: string, 줄들: readonly 지도줄[]): { 스테이지: string; 닫힘: 학습닫힘 | null; 이름들: string[]; 조각?: Record<string, string[]> }[] {
  const 기록들 = 놀이시작뒤(자료, 판기록들(자료));
  const 저장 = 저장읽기(자료);
  const 앞 = 앞조각들(기록들);
  return [...측정할곳(줄들)].map((곳) => {
    const 닫힘 = 학습닫힘셈(줄들, 기록들, 곳, 저장);
    const 들 = 닫힘 === null ? [] : 측정플레이들(곳플레이들(줄들, 기록들, 곳), 닫힘);
    const 조각 = Object.fromEntries(들.flatMap((p) => { const 앞들 = 플레이조각(앞, p.기록).slice(0, -1).map((x) => x.이름); return 앞들.length === 0 ? [] : [[p.기록.이름, 앞들]]; }));
    return { 스테이지: 곳, 닫힘, 이름들: 들.map((p) => p.기록.이름), ...(Object.keys(조각).length === 0 ? {} : { 조각 }) };
  });
}

/**
 * fun QA 게임플레이의 끝 — 지표마다 그 스테이지 학습이 닫히고(클리어 · 점수 무향상) 그 뒤 지표횟수만큼 플레이했거나 정당한 data.못잼 이 있어야 한다.
 * 지표 줄이 없는 옛 실행만 깰 곳으로 끝낸다. 정리할 줄 · 열린 물음 · 지도에 남길 것은 게임 기능 작성(PRD)의 끝 조건이라 fun QA 는 안 본다. 막힘(헛이음 · 빈손)은 에이전트가 따로 끊는다
 */
export function 펀QA남은것(자료: string, 줄들: readonly 지도줄[]): string[] {
  const 기록들 = 놀이시작뒤(자료, 판기록들(자료));
  // 측정할 지표(깰 곳에 단 · 정당한 못잼이 없는)가 하나도 없으면 깰 곳으로 끝낸다 — 플레이 0회로 리포트로 가지 않게
  if (측정할곳(줄들).size === 0) return 남은깰곳(줄들, 기록들);
  const 남은 = 측정남은지표(줄들, 기록들, 저장읽기(자료));
  const 학습 = [...new Set(남은.filter((x) => x.학습중).map((x) => x.스테이지))];
  const 측정 = 남은.filter((x) => !x.학습중).map((x) => `${x.번호} ${x.놀이}회`);
  return [
    ...(학습.length === 0 ? [] : [`학습이 안 닫힌 스테이지 ${학습.length}(${학습.slice(0, 5).join(' · ')}) — 클리어하거나 점수 최고 기록이 ${무향상상한}번 이어 안 오를 때까지 작전표를 계산하고 검산한 뒤 플레이한다. 지면 틀린 가정 하나를 고쳐 다른 작전으로 한다`]),
    ...(측정.length === 0 ? [] : [`학습이 닫힌 뒤 측정 ${지표횟수}회가 안 된 지표 ${측정.length}(${측정.slice(0, 5).join(' · ')}) — 학습에서 가장 좋았던 작전으로 그 스테이지를 더 플레이한다. 이기든 지든 측정값이고 학습 · 측정 모두 플레이 상한이 없다. 못잼은 게임에서 그 값을 읽을 자리가 아예 없을 때만 적는다(시뮬불가 · 미클리어 · 횟수를 못 채움은 못잼 이유가 아니다)`]),
  ];
}

/** 지표 세션이 틀린 채 끝냈을 때 같은 대화에 한 번 되묻는 글 */
export const 지표다시글 = (걸림: readonly string[]): string =>
  `지표가 아직 틀렸다 — ${걸림.slice(0, 10).join(' / ')}. 지표 줄을 고쳐 적고 \`npx tsx scripts/authoring-funqa.ts <자료 폴더> <접두사> 지표\` 가 "지표 맞음" 을 낼 때까지 본 뒤 "지표 끝" 한 줄만 쓰고 끝낸다.`;

/** 지표를 정하는 세션 글 — 플레이 앞에 한 번. 무엇을 잴지는 AI 가 지도를 보고 정한다. 쓰는 법은 지침 funqa-author.md 가 정본이다 */
export function 지표프롬프트(서비스: string, 자료: string): string {
  const 줄들 = 지금지도(자료)?.줄들 ?? [];
  const 있는 = 지표들(줄들);
  const 못잰 = 있는.filter((x) => x.못잼 !== undefined);
  return [
    `\`[단계] fun QA 작성\` 을 말하고 시작해라. ${서비스} 게임의 fun QA 에서 측정할 지표를 정한다. 플레이하지 않고 디바이스도 잡지 않는다 — 플레이는 다음 세션이 한다.`,
    '지침 `.claude/skills/tpx-author/references/funqa-author.md` 를 먼저 읽고 그대로 한다.',
    '이 실행에는 답할 사람이 없다. AskUserQuestion · git · gh · 서브에이전트를 쓰지 마라. 계정 값 · 비밀번호를 글 · 파일에 적지 마라.',
    `- 게임 지도: 찾기 \`npx tsx scripts/authoring-game-find.ts ${자료}\` · 적기 \`npx tsx scripts/authoring-learn-note.ts ${자료}\`(줄은 표준 입력 JSON). 통째로 읽지 마라`,
    `- 값 파일: ${join(자료, 게임자리.값파일)} · 시뮬 입력 · 계산: ${join(자료, 'game-calc')}`,
    있는.length === 0
      ? `- 지도에 지표가 아직 없다. 번호는 \`${서비스}-FQ-001\` 부터 단다`
      : `- 앞 fun QA 가 정한 지표 ${있는.length}건(${있는.slice(0, 10).map((x) => x.번호).join(' · ')}) — 번호와 뜻을 바꾸지 않는다. 이번 빌드에 필요한 지표만 \`${다음지표번호(줄들, 서비스)}\` 부터 더한다`,
    '- 못잼은 게임에서 그 값을 읽을 자리가 아예 없을 때만 적는다. 시뮬레이션상 불가 · 미클리어 · 측정 횟수를 못 채울 것 같음은 이유가 아니다 — 학습 · 측정 모두 그 스테이지의 플레이 상한이 없고 진 플레이도 측정값이다(검사가 그런 못잼을 짚는다)',
    ...(못잰.length === 0 ? [] : [`- 앞 fun QA 가 못 잰 지표 ${못잰.length}건(${못잰.slice(0, 10).map((x) => `${x.번호}: ${(x.못잼 ?? '').slice(0, 60)}`).join(' · ')}) — 이번 빌드에서 잴 수 있게 됐으면 그 줄의 data.못잼 을 빼고 다시 적는다. 여전히 못 재면 이유를 이번 빌드 기준으로 고쳐 적는다`]),
    `- 다 적으면 \`npx tsx scripts/authoring-funqa.ts ${자료} ${서비스} 지표\` 로 본다. "지표 맞음" 이 나올 때까지 고친다`,
    '다 했으면 "지표 끝" 한 줄만 쓰고 끝낸다. 진행 글은 한국어 해요체로 쓴다.',
  ].join('\n');
}

/** 리포트 세션 글 — 지도의 지표를 그 번호로 채운다. 쓰는 법은 지침 funqa-report.md 가 정본이다 */
export function 리포트프롬프트(서비스: string, 자료: string): string {
  const 시작 = 상태읽기(자료).놀이시작;
  const 줄들 = 지금지도(자료)?.줄들 ?? [];
  const 있는 = 지표들(줄들);
  const 측정 = 측정플레이목록(자료, 줄들);
  return [
    `\`[단계] fun QA 리포트\` 를 말하고 시작해라. ${서비스} 게임의 fun QA 플레이가 끝났다. 이제 다시 플레이하지 않는다. 디바이스도 놓았다.`,
    '지침 `.claude/skills/tpx-author/references/funqa-report.md` 를 먼저 읽고 그대로 한다.',
    `- 이번 fun QA 의 플레이 기록: ${join(자료, 게임자리.조작기록)} 에서 이름(UTC 17자리 시각)이 ${시작 ?? '(놀이시작 없음 · 폴더의 모든 기록)'} 이후인 것만 측정한다. 그 앞 것은 게임 기능 작성이 남긴 기록이다`,
    ...(측정.length === 0 ? [] : [`- 지표는 스테이지마다 아래 측정 플레이(학습이 닫힌 뒤 · 가장 좋은 작전으로 한 플레이)만 잰다. 학습 플레이는 작전을 바꿔 가며 한 것이라 지표 값 · plays 에 넣지 않는다(결정 46): ${측정.map((x) => `${x.스테이지} ${x.닫힘 === null ? '학습 안 닫힘 · 측정 0회' : `학습 닫힘(${x.닫힘.까닭}) · 측정 ${x.이름들.length}회(${x.이름들.map((n) => (x.조각?.[n] === undefined ? n : `${n} + 시간 한도로 끊긴 앞 조각 ${x.조각[n].join(' · ')}`)).join(' · ') || '없음'})`}`).join(' / ')}. 앞 조각이 붙은 플레이는 조각을 합쳐 한 플레이로 잰다(앞 웨이브 기록이 앞 조각에 있다)`]),
    `- 게임 지도: ${join(자료, 게임자리.지도)}. \`STAGE\` 줄이 스테이지다`,
    `- 시뮬 입력 · 계산: ${join(자료, 'game-calc')} · 값 파일: ${join(자료, 게임자리.값파일)}`,
    있는.length === 0
      ? `- 지도에 지표 줄이 없다 — 측정할 지표를 스스로 정하고 항목 번호는 \`${서비스}-FQ-001\` 부터 차례로 단다`
      : `- 측정할 지표 ${있는.length}건은 fun QA 작성 세션이 지도에 정해 두었다(목록 \`npx tsx scripts/authoring-funqa.ts ${자료} ${서비스} 지표\`). 항목 id 는 그 지표 번호를 그대로 쓰고 지표마다 항목 하나다. 못 잰 지표(data.못잼 · 미플레이 스테이지)는 항목을 빼고 그 스테이지 note 에 이유를 적는다. 지도에 없는 지표는 만들지 않는다`,
    `- 리포트는 ${join(자료, 리포트자리)} 에 JSON 하나로 쓴다`,
    `- 다 쓰면 \`npx tsx scripts/authoring-funqa.ts ${자료} ${서비스}\` 로 모양을 본다. 「리포트 맞음」이 나올 때까지 고친다`,
    '숫자는 플레이 기록에서 센 것만 쓴다. 지어내거나 어림하지 않는다. 미플레이 스테이지는 지표 없이 `note` 에 사정만 적는다. 글은 클리어 · 실패 · 미플레이 · 플레이 N회로 쓴다.',
    '다 했으면 「리포트 끝」 한 줄만 쓰고 끝낸다. 진행 글은 한국어 해요체로 쓴다.',
  ].join('\n');
}

/**
 * QA 리포트에 그대로 나가는 글 필드 — §1 로 본다(2026-12-01 사용자). 스테이지 · 항목 이름(name)은 게임 안의 이름이라 안 본다.
 * value · unit 은 값, log 는 플레이 기록 원문이다
 */
const 리포트글필드: 글필드 = { summary: '화면', caveat: '화면', line: '화면', note: '화면', sub: '화면', ai: '화면', where: '화면', span: '화면', agg: '화면', text: '화면', label: '화면' };
export const 리포트걸림 = (r: 펀QA리포트): string[] => 결과걸림(r, 리포트글필드);

/**
 * AI 가 쓴 리포트를 읽는다 — 없거나 · JSON 이 아니거나 · 모양이 틀리면 고칠 수 있는 까닭.
 * 단어가 참이면 쓰지 않는 말도 까닭으로 낸다 — AI 가 스스로 보는 명령과 첫 끝내기가 쓴다
 */
export function 리포트읽기(자료: string, 서비스: string, 단어 = true): { 리포트: 펀QA리포트 } | { 까닭: string } {
  const 글 = 안전히읽기(자료, 리포트자리, 요소상한);
  if (글 === null || 글.trim() === '') return { 까닭: `${리포트자리} 가 없다` };
  let 값: unknown;
  try {
    값 = JSON.parse(글);
  } catch (e) {
    return { 까닭: `${리포트자리} 가 JSON 이 아니다 — ${e instanceof Error ? e.message : String(e)}` };
  }
  const 본 = 리포트검사(값, 서비스);
  // 지도에 지표가 있으면 항목 id 는 그 번호여야 한다 — 같은 번호가 같은 지표라는 약속(결정 45)을 서버는 안 본다
  const 번호들 = new Set(지표들(지금지도(자료)?.줄들 ?? []).map((x) => x.번호));
  const 모름 = '리포트' in 본 && 번호들.size > 0 ? 본.리포트.items.filter((x) => !번호들.has(x.id)).map((x) => x.id) : [];
  if (모름.length > 0) return { 까닭: `항목 id ${모름.slice(0, 10).join(' · ')} 가 지도의 지표 번호가 아니다 — 지도의 지표 번호를 그대로 쓰고 지도에 없는 지표는 만들지 않는다` };
  const 걸림 = 단어 && '리포트' in 본 ? 리포트걸림(본.리포트) : [];
  return 걸림.length === 0 ? 본 : { 까닭: `docs/WORDS.md 에서 쓰지 않는 말이 있다(게임 화면 문구면 " " 안에 원문 그대로 둔다) — ${걸림.join(' / ')}` };
}

/** 리포트를 다시 쓰라고 같은 대화에 줄 글 */
export const 리포트다시글 = (까닭: string): string =>
  `리포트가 틀렸다 — ${까닭}. ${리포트자리} 를 고쳐 쓰고 \`npx tsx scripts/authoring-funqa.ts <자료 폴더> <접두사>\` 가 「리포트 맞음」을 낼 때까지 본 뒤 「리포트 끝」 한 줄만 쓰고 끝낸다.`;

/**
 * 끝내기 몸 — 리포트가 틀리면 같은 대화를 한 번 되묻는다(되묻기가 몸을 주면 멈춤 · 한도 · 거두기 실패라 그대로 끝낸다).
 * 또 틀리면 실패다. 리포트 글에 계정 원문이 섞였으면 올리지 않는다(§3.6 「★ 역방향」 남는 한계와 같은 까닭)
 */
export async function 펀QA끝몸(자료: string, 서비스: string, 비밀: readonly string[], 되묻기: (글: string) => Promise<Record<string, unknown> | null>): Promise<Record<string, unknown>> {
  let 읽음 = 리포트읽기(자료, 서비스);
  if ('까닭' in 읽음) {
    const 끝 = await 되묻기(리포트다시글(읽음.까닭));
    if (끝 !== null) return 끝;
    // 두 번째는 모양만 본다 — 단어만 남았으면 로그에 남기고 올린다
    읽음 = 리포트읽기(자료, 서비스, false);
    const 남은 = '리포트' in 읽음 ? 리포트걸림(읽음.리포트) : [];
    if (남은.length > 0) console.error(`[단어] fun QA 리포트를 다시 받아도 쓰지 않는 말이 남았다: ${남은.join(' / ')}`);
  }
  if ('까닭' in 읽음) return { status: 'FAILED', error: 사유거르기(`fun QA 리포트가 틀렸다 — ${읽음.까닭}`, 비밀) };
  if (계정섞였나([JSON.stringify(읽음.리포트)], 비밀)) return { status: 'FAILED', error: 'fun QA 리포트에 계정 원문이 섞였다 — 업로드하지 않는다' };
  return { status: 'DONE', result: { funQa: 읽음.리포트 } };
}

// AI 가 리포트를 쓰고 스스로 보는 명령 — `npx tsx scripts/authoring-funqa.ts <자료 폴더> <접두사>`. 끝에 `지표` 를 붙이면 지도의 지표 줄을 본다
if (process.argv[1] !== undefined && process.argv[2] !== undefined && process.argv[3] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[4] === '지표') {
  const 줄들 = 지금지도(process.argv[2])?.줄들 ?? [];
  const 걸림 = 지도지표걸림(process.argv[2], process.argv[3]);
  if (걸림.length > 0) {
    console.log(`지표 틀림 — ${걸림.join(' / ')}`);
    process.exitCode = 2;
  } else console.log([`지표 맞음 — ${지표들(줄들).length}건`, ...지표들(줄들).map((x) => `  ${x.번호} ${x.이름} · ${x.스테이지}${x.못잼 === undefined ? '' : ` · 못 잼: ${x.못잼}`}`)].join('\n'));
} else if (process.argv[1] !== undefined && process.argv[2] !== undefined && process.argv[3] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = 리포트읽기(process.argv[2], process.argv[3]);
  if ('까닭' in r) {
    console.log(`리포트 틀림 — ${r.까닭}`);
    process.exitCode = 2;
  } else console.log(`리포트 맞음 — 스테이지 ${r.리포트.stages.length} · 항목 ${r.리포트.items.length}`);
}
