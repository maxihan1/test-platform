// fun QA 작성 — 게임플레이가 끝난 뒤 AI 가 쓸 리포트 세션 글 · 리포트 파일 읽기 · 게임플레이 끝 조건 (도메인/게임 §3.10 「fun QA 작성」 결정 42)
// 리포트 모양은 서버 끝내기와 같은 함수(apps/admin/src/authoring/funQa.ts)로 본다 — 서버가 400 으로 거절하기 전에 같은 까닭으로 AI 에게 다시 묻는다
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 리포트검사, type 펀QA리포트 } from '../apps/admin/src/authoring/funQa.js';
import { 게임자리, 요소상한 } from './authoring-game.js';
import { 판기록들 } from './authoring-learn-check.js';
import { 놀이시작뒤, 상태읽기 } from './authoring-learn-io.js';
import { 남은깰곳 } from './authoring-learn-play.js';
import { 계정섞였나, 사유거르기 } from './authoring-reverse.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';
import { type 글필드, 결과걸림 } from './authoring-words.js';

/** 리포트 세션 한 번의 마감 — 판 기록을 읽고 세기만 한다 */
export const 리포트마감ms = 30 * 60_000;

/** 이번 fun QA 가 한 판 수 — 계획으로 해 본 기록만 · 웨이브 넘기기(치트)는 빼고 · 놀이시작 뒤 것만 */
export const 이번판수 = (자료: string): number => 놀이시작뒤(자료, 판기록들(자료)).filter((r) => r.값기록 !== undefined && r.치트 !== true).length;

/** AI 가 리포트를 쓰는 자리 — 자료 폴더 안 */
export const 리포트자리 = 'funqa-report.json';

/**
 * fun QA 게임플레이의 끝 — 깰 곳마다 깸 · 못깸 · 시뮬불가만 본다.
 * 정리할 줄 · 열린 물음 · 지도에 남길 것은 게임 기능 작성(PRD)의 끝 조건이라 fun QA 는 안 본다
 */
export const 펀QA남은것 = (자료: string, 줄들: Parameters<typeof 남은깰곳>[0]): string[] => 남은깰곳(줄들, 놀이시작뒤(자료, 판기록들(자료)));

/** 리포트 세션 글 — 무엇을 잴지는 AI 가 정한다. 쓰는 법은 지침 funqa-report.md 가 정본이다 */
export function 리포트프롬프트(서비스: string, 자료: string): string {
  const 시작 = 상태읽기(자료).놀이시작;
  return [
    `\`[단계] fun QA 리포트\` 를 말하고 시작해라. ${서비스} 게임의 fun QA 플레이가 끝났다. 이제 다시 플레이하지 않는다. 디바이스도 놓았다.`,
    '지침 `.claude/skills/tpx-author/references/funqa-report.md` 를 먼저 읽고 그대로 한다.',
    `- 이번 fun QA 의 플레이 기록: ${join(자료, 게임자리.조작기록)} 에서 이름(UTC 17자리 시각)이 ${시작 ?? '(놀이시작 없음 · 폴더의 모든 기록)'} 이후인 것만 측정한다. 그 앞 것은 게임 기능 작성이 남긴 기록이다`,
    `- 게임 지도: ${join(자료, 게임자리.지도)}. \`STAGE\` 줄이 스테이지다. \`data.영역\` 이 \`funqa\` 인 줄은 게임 배우기가 남긴 측정할 거리다`,
    `- 시뮬 입력 · 계산: ${join(자료, 'game-calc')} · 값 파일: ${join(자료, 게임자리.값파일)}`,
    `- 리포트는 ${join(자료, 리포트자리)} 에 JSON 하나로 쓴다. 항목 번호는 \`${서비스}-FQ-001\` 부터 차례로 단다`,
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

// AI 가 리포트를 쓰고 스스로 보는 명령 — `npx tsx scripts/authoring-funqa.ts <자료 폴더> <접두사>`
if (process.argv[1] !== undefined && process.argv[2] !== undefined && process.argv[3] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = 리포트읽기(process.argv[2], process.argv[3]);
  if ('까닭' in r) {
    console.log(`리포트 틀림 — ${r.까닭}`);
    process.exitCode = 2;
  } else console.log(`리포트 맞음 — 스테이지 ${r.리포트.stages.length} · 항목 ${r.리포트.items.length}`);
}
