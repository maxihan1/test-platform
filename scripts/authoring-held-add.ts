// 보류 등록 명령 — 케이스 held · 프로시저 차례 · 첫 케이스 계정 칸 · 목록 문서 표 · 파일 시각을 한 번에 맞추고, 근거 없는 보류는 아무것도 쓰지 않고 거절한다 (도메인/작성-케이스 "보류는 등록 명령 하나로 단다" · AHI-F2-06)
// 보류 하나에 AI 가 다섯 곳을 따로 맞추다 하나를 놓치면 문제없는 케이스가 Fail 했다. MDA 는 첫 케이스를 보류한 뒤 계정 칸이 빈 채 실행된 것이 5건 · 13번이었다(2026-12-17 측정)
// 실행: npx tsx scripts/authoring-held-add.ts <tcId> '<held 사유>' [--찾아본 '<무엇을 찾아봤나>'] [--해본 '<무엇을 해 봤나>'] [--확인 '<①>,<②>,<③>,<④>'] [--할일 '<사람이 해 주면 되는 것>']
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 앱맞대기자리, 이번기록들 as 앱이번기록들 } from './authoring-app-compare.js';
import { 다름기준밖이유, 다름읽기, 배운값만번호들, 출처읽개 } from './authoring-app-differs.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 이번기록들 as 게임이번기록들 } from './authoring-check-game-held.js';
import { 내용때잇기 } from './authoring-file-times.js';
import { 어드민키 } from './authoring-game-state.js';
import { 케이스tcId들 } from './authoring-held-apply.js';
import { 넘긴근거들, 이어받은기록 } from './authoring-held-carried.js';
import { type 근거, type 판정재료, 근거거절, 등록적기, 출처글, 표에쓰나, 할일거절, 할일붙인held } from './authoring-held-evidence.js';
import { 계정칸옮기기, 맨뒤로, 보류달기, 절맨뒤로, 출처쓰기 } from './authoring-held-move.js';
import { 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 갈래들 } from './authoring-run3-phone-base.js';
import { 웹기록머리 } from './authoring-run3-web-fail.js';

type 환경 = Readonly<Record<string, string | undefined>>;

const 쓰임 = "쓰임: npx tsx scripts/authoring-held-add.ts <tcId> '<held 사유>' [--찾아본 '<무엇을 찾아봤나>'] [--해본 '<무엇을 해 봤나>'] [--확인 '<①>,<②>,<③>,<④>'] [--할일 '<사람이 해 주면 되는 것>']";
const 근거이름 = new Map<string, keyof 근거 | '할일'>([['--찾아본', '찾아본'], ['--해본', '해본'], ['--확인', '확인'], ['--할일', '할일']]);

function 인자읽기(인자: readonly string[]): { tcId: string; held: string; 근거: 근거; 할일?: string } | null {
  const 자리: string[] = [];
  const 받은: 근거 & { 할일?: string } = {};
  for (let i = 0; i < 인자.length; i += 1) {
    const a = 인자[i]!;
    if (!a.startsWith('--')) {
      자리.push(a);
      continue;
    }
    const 키 = 근거이름.get(a);
    const 값 = 인자[i + 1];
    if (키 === undefined || 값 === undefined) return null;
    받은[키] = 값;
    i += 1;
  }
  const { 할일, ...근거만 } = 받은;
  return 자리.length === 2 ? { tcId: 자리[0]!, held: 자리[1]!, 근거: 근거만, ...(할일 === undefined ? {} : { 할일 }) } : null;
}

function 케이스파일들(트리: string, tcId: string): string[] {
  const 테스트 = join(트리, 'tests');
  if (!existsSync(테스트)) return [];
  return (readdirSync(테스트, { recursive: true, encoding: 'utf8' }))
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => join(테스트, f))
    .filter((길) => {
      const 글 = readFileSync(길, 'utf8');
      return 글.includes(tcId) && 케이스tcId들(글).includes(tcId);
    });
}

/** 결과 폴더 Fail 기록 · 기획서와 다름 표시 · 자료 폴더의 해 본 기록을 읽는다. 종류는 에이전트가 넘긴 자료 폴더로 안다(앱 · 게임이 아니면 웹 · API) */
function 재료읽기(tcId: string, held: string, env: 환경, 트리: string): 판정재료 {
  const 결과폴더 = env.AUTHORING_GATE3_DIR || undefined;
  const 앱자료 = env[앱자료환경] || undefined;
  const 게임자료 = env[게임자료환경] || undefined;
  const 종류 = 앱자료 !== undefined ? '앱' : 게임자료 !== undefined ? '게임' : '웹';
  const 머리 = 종류 === '앱' ? 갈래들.앱.기록 : 종류 === '게임' ? 갈래들.게임.기록 : 웹기록머리;
  const 출처들 = 출처읽개(트리)(tcId);
  // 웹 · API 줄은 tcId 대신 <tcId>.spec.ts 파일로 적는다(authoring-app-differs 다름표시거르기와 같다)
  const 마지막 = 결과폴더 === undefined ? undefined : 빨강줄읽기(결과폴더, 머리).filter((x) => (x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, '')) === tcId).at(-1);
  const 확인문장Fail = (마지막 === undefined ? /검증 실패/.test(held) : 마지막.준비 === undefined) && 다름기준밖이유(마지막 && { ...마지막, 머리 }, 출처들, 배운값만번호들(앱자료)) === null;
  const 자료 = 앱자료 ?? 게임자료;
  return {
    종류,
    확인문장Fail,
    다름표시: 결과폴더 !== undefined && 다름읽기(결과폴더).has(tcId),
    이번기록: 앱자료 !== undefined ? 앱이번기록들(앱자료, 앱맞대기자리.케이스시작) : 게임자료 !== undefined ? 게임이번기록들(게임자료) : new Set(),
    이어받은기록: 자료 === undefined ? new Set() : 이어받은기록(넘긴근거들(자료), 출처들.join(' · ')),
    키있음: 어드민키(env.PLATFORM_ADMIN_KEY) !== null,
  };
}

/** 등록 명령 한 번. 근거가 모자라거나 케이스를 못 찾으면 아무 파일도 쓰지 않고 코드 1 이다 */
export function 보류등록(인자: readonly string[], env: 환경, 트리: string): { 코드: number; 줄들: string[] } {
  const 받은 = 인자읽기(인자);
  if (받은 === null) return { 코드: 1, 줄들: [쓰임] };
  const { tcId, 근거, 할일 } = 받은;
  const 파일들 = 케이스파일들(트리, tcId);
  if (파일들.length !== 1) return { 코드: 1, 줄들: [파일들.length === 0 ? `${tcId} 를 적은 케이스 파일이 tests/ 에 없다` : `${tcId} 를 적은 케이스 파일이 ${String(파일들.length)}건이다: ${파일들.map((f) => relative(트리, f)).join(' · ')}`] };
  const 재료 = 재료읽기(tcId, 받은.held, env, 트리);
  const 거절 = [...근거거절(받은.held, 근거, 재료), ...할일거절(받은.held, 할일)];
  // 사람이 할 일은 사유 두 번째 문장이다. 케이스 · 표 · 등록 기록이 같은 글을 갖는다(빠른 검사 미등록보류가 글로 비교한다)
  const held = 할일붙인held(받은.held, 할일);
  if (거절.length > 0) return { 코드: 1, 줄들: [`${tcId} 보류를 받지 않았다. 아무 파일도 쓰지 않았다`, ...거절.map((x) => `- ${x}`)] };

  const 파일 = 파일들[0]!;
  const 전글 = readFileSync(파일, 'utf8');
  const 달은 = 보류달기(전글, tcId, held);
  if ('사유' in 달은) return { 코드: 1, 줄들: [달은.사유] };
  const 옮긴 = 맨뒤로(달은.글, tcId);
  if ('사유' in 옮긴) return { 코드: 1, 줄들: [`${tcId} 를 맨 뒤로 옮기지 못했다 — ${옮긴.사유}`] };
  let 후글 = 옮긴.글;
  const 알림: string[] = [];
  let 잇기 = true;
  if (옮긴.첫케이스 !== null) {
    const 칸 = 계정칸옮기기(후글, 옮긴.첫케이스.옛, 옮긴.첫케이스.새);
    // 못 옮겨도 거절하지 않는다. 다시 불러도 같은 이유로 막혀 그 케이스는 보류를 달 길이 없어진다. 본문이 그 칸을 쓰면 타입 검사가 막고, 시각을 잇지 않아 다시 실행이 확인한다
    if ('사유' in 칸) {
      잇기 = false;
      알림.push(`첫 케이스 ${tcId} 의 계정 칸을 ${옮긴.첫케이스.새} 에 복사하지 못했다(${칸.사유}). 본문이 쓰는 계정 칸이 새 첫 케이스 params 에 없으면 손으로 옮긴다. 이 프로시저는 다시 실행한다`);
    } else {
      후글 = 칸.글;
      알림.push(`새 첫 케이스 ${옮긴.첫케이스.새}${칸.옮긴.length > 0 ? ` 에 계정 칸 ${칸.옮긴.join(' · ')} 를 복사했다` : ' 로 변경됐다'}`);
      if (칸.남긴.length > 0) 알림.push(`옛 첫 케이스에만 있는 칸 ${칸.남긴.join(' · ')} 는 옮기지 않았다. 본문이 쓰면 타입 검사가 막으니 그 칸을 새 첫 케이스에 옮긴다`);
      if (칸.다른.length > 0) {
        잇기 = false;
        알림.push(`두 케이스의 같은 이름 칸 ${칸.다른.join(' · ')} 이 글이 달라 그대로 두었다. 본문이 받는 값이 달라져 이 프로시저는 다시 실행한다`);
      }
    }
  }

  const 표길 = join(트리, 'docs', 'cases', `${tcId.split('-')[0]!}.md`);
  const 표전 = existsSync(표길) ? readFileSync(표길, 'utf8') : null;
  let 표후 = 표전 === null ? null : 절맨뒤로(표전, tcId);
  if (표후 !== null && 표에쓰나(held, 재료.종류)) 표후 = 출처쓰기(표후, tcId, 출처글(held, 근거));

  if (후글 !== 전글) writeFileSync(파일, 후글);
  if (표후 !== null && 표후 !== 표전) writeFileSync(표길, 표후);
  const 결과폴더 = env.AUTHORING_GATE3_DIR || undefined;
  if (결과폴더 !== undefined) {
    등록적기(결과폴더, { tcId, held, ...근거, ...(할일 === undefined ? {} : { 할일 }) });
    const 이음 = 잇기 && 후글 !== 전글 && 내용때잇기(결과폴더, relative(join(트리, 'tests'), 파일), 전글, 후글);
    if (잇기 && 후글 !== 전글) 알림.push(이음 ? '파일 시각을 이었다. 이것만으로 그 프로시저를 다시 실행하지 않는다' : '파일 시각 표에 변경 전 내용이 없어 시각을 잇지 않았다. 다음 실행이 그 프로시저를 다시 실행한다');
  }
  return {
    코드: 0,
    줄들: [
      `${tcId} 에 held 를 달았다: ${held}`,
      ...알림,
      ...(표후 !== 표전 ? [`목록 문서 ${relative(트리, 표길)} 를 맞췄다`] : []),
      ...(결과폴더 === undefined ? ['결과 폴더(AUTHORING_GATE3_DIR)가 없어 등록 기록을 남기지 않았다'] : []),
    ],
  };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = 보류등록(process.argv.slice(2), process.env, process.cwd());
  for (const 줄 of r.줄들) (r.코드 === 0 ? console.log : console.error)(`[보류 등록] ${줄}`);
  process.exitCode = r.코드;
}
