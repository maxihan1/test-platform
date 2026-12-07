// 반영 작업 폴더 — 보류 값을 적고 겹친 케이스를 고른 대로 바꿔 커밋한 뒤 main 을 합치고, 그 트리에서 관문(타입 · K 규칙 · 3회 실행)을 돌려
// 자기 author-<뿌리> 에 올리는 껍데기 (도메인/작성 §3.6 「★ 보류 케이스」 반영 · 「★ 반영 때 겹침 검사」). 순서는 작성-케이스.md "main 을 먼저 적용"
// 판단은 authoring-held-apply · authoring-conflicts-apply 의 순수 함수에 있다. authoring-merge 가 300줄을 넘지 않게 뗐다

import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { 집은것 } from './authoring-rules.js';
import { 덮어쓸수없는까닭, 커밋메시지 } from './authoring-chain.js';
import { type 계정, type 사본, 사본환경, 파일거부사유 } from './authoring-copy.js';
import { 모양보기, 사본만들기, 사본치우기, 자식거두기, 트리실제 } from './authoring-child.js';
import { type 보고손, 돌린다, 쉬기, 친다 } from './authoring-io.js';
import { 도는번호 } from './authoring-keeping.js';
import { 계정섞였나, 대상점검, 대상환경, 사유거르기 } from './authoring-reverse.js';
import { 계정점검, 비밀번호들, 어드민키환경 } from './authoring-accounts.js';
import { type 겹침판, 겹침쓸것, 결정들, 본문처리줄, 자식커밋찾기 } from './authoring-conflicts-io.js';
import type { 바뀐것 } from './authoring-conflicts-apply.js';
import { main합치기 } from './authoring-main-merge.js';
import type { 모델 } from './authoring-model.js';
import { AI부품합치기 } from './authoring-po-merge.js';
import { 관문tsc인자 } from './authoring-typecheck.js';
import {
  type 보류입력,
  보류남은번호들,
  보류있나,
  반영표시,
  반영푸시인자,
  새머리판정,
  실패문장들,
  실행입력,
  케이스tcId들,
  표고치기,
} from './authoring-held-apply.js';
import { 보류반영, 절케이스빼기 } from './authoring-held-proc.js';
import { type 실행대상, 세번판정, 채운대상들 } from './authoring-held-run.js';

/** 머지 한 건이 반영에 쓰는 것. `자식` 은 그 머지가 잡은 자리의 uid 다(맥 · 자리 없는 반영이면 null) */
export interface 반영준비 {
  것: 집은것;
  서비스: string;
  판: { 바탕: string; 원천: string; 원격주소: string; 모델: 모델 };
  자식: 계정 | null;
  /** 서비스 설정의 테스트 폴더. 못 받았으면 null — 겹침을 못 본다 */
  폴더: string | null;
  /** 원본이 고치기 실행이다 — 겹침을 안 보고 main 도 안 합친다 */
  고치기: boolean;
}

/** 보류 값을 적을 글. 커밋한 뒤에 관문이 돌아서 케이스 코드가 돌며 바꾼 것은 커밋에 안 들어간다 */
export interface 쓸것 {
  쓰기: Map<string, string>;
  지우기: string[];
}

function 케이스들(트리: string): { 경로: string; 글: string }[] {
  const 뿌리 = join(트리, 'tests');
  if (!existsSync(뿌리)) return [];
  return readdirSync(뿌리, { recursive: true, encoding: 'utf8' })
    .filter((p) => p.endsWith('.spec.ts') && 모양보기(트리, join('tests', p)).종류 === '파일')
    .map((p) => ({ 경로: join('tests', p), 글: readFileSync(join(뿌리, p), 'utf8') }));
}

/** 넣은 값이 비밀번호 원문이면 거절한다 — 사람이 값 칸에 계정을 적으면 그대로 코드에 박혀 저장소로 나간다 */
export const 비밀거절 = '넣은 값에 테스트 계정 비밀번호가 들어 있어 올리지 않았다';

export function 계산(
  트리: string,
  서비스: string,
  held: Record<string, 보류입력>,
  비밀: readonly string[],
): 쓸것 | { 사유: string } {
  const 모두 = 케이스들(트리);
  const 쓰기 = new Map<string, string>();
  const 지우기: string[] = [];
  for (const [tcId, 입력] of Object.entries(held)) {
    const 파일 = 모두.find((f) => 케이스tcId들(f.글).includes(tcId));
    if (파일 === undefined) return { 사유: `${tcId} 케이스 파일을 못 찾았다` };
    // 같은 파일에 보류가 여럿이면 앞 고침 결과 위에 적는다 — 원본에서 다시 읽으면 앞 고침을 덮는다
    const r = 보류반영(쓰기.get(파일.경로) ?? 파일.글, tcId, 입력);
    if ('사유' in r) return { 사유: `${tcId}: ${r.사유}` };
    if (r.지움) {
      쓰기.delete(파일.경로);
      지우기.push(파일.경로);
    } else 쓰기.set(파일.경로, r.글);
  }
  const 표 = join('docs', 'cases', `${서비스}.md`);
  const 제거 = Object.entries(held).flatMap(([id, 입력]) => (입력.removed === true ? [id] : []));
  if (제거.length > 0 && existsSync(join(트리, 표))) 쓰기.set(표, 표고치기(제거.reduce(절케이스빼기, readFileSync(join(트리, 표), 'utf8')), 제거));
  // ⒝ — 입력에 없던 보류까지 본다. 남으면 값 없이 건너뛰는 케이스가 main 에 들어간다
  const 남음 = 모두
    .filter((f) => !지우기.includes(f.경로))
    .flatMap((f) => 보류남은번호들(쓰기.get(f.경로) ?? f.글).map((t) => t ?? f.경로));
  if (남음.length > 0) return { 사유: `보류 표시가 남아 반영하지 않는다: ${남음.join(' · ')}` };
  if (계정섞였나([...쓰기.values()], 비밀)) return { 사유: 비밀거절 };
  return { 쓰기, 지우기 };
}

export function 적용(자리: 사본, 쓸: 쓸것): string | null {
  const 트리 = 자리.트리;
  // 쓰기 · 지우기는 링크를 따라간다 — 케이스 코드가 돌며 폴더를 링크로 바꿔 두면 트리 밖에 쓰거나 지운다
  const 거부 = 파일거부사유([...쓸.쓰기.keys(), ...쓸.지우기].map((f) => 모양보기(트리, f)), 트리실제(자리));
  if (거부 !== null) return 거부;
  for (const [f, 글] of 쓸.쓰기) writeFileSync(join(트리, f), 글);
  for (const f of 쓸.지우기) rmSync(join(트리, f), { force: true });
  return null;
}

/**
 * 3회 실행까지의 환경. 부모 것은 안 싣는다 — 케이스 코드는 자식이 쓴 것이라 에이전트 토큰을 읽게 두지 않는다.
 * 대상 서버 계정과 어드민 키는 싣는다. 작성 중 자식이 받은 것과 같은 값이고, 케이스가 admin 을 부르려면 있어야 한다.
 * 비어 있는 계정 칸은 kit 이 PLATFORM_ACCOUNTS 에서 PLATFORM_BASE_URL 과 출처가 같은 줄로 채운다 (§3.6 「★ 역할별 계정」)
 */
export function 관문환경(자리: 사본, 자식: 계정 | null, 준비: 반영준비): Record<string, string> {
  const p = process.env;
  const t = 준비.것.target;
  return {
    PATH: p.PATH ?? '/usr/local/bin:/usr/bin:/bin',
    // 맥은 집을 안 바꾼다 — 바꾸면 Playwright 가 ~/Library/Caches 의 브라우저를 못 찾는다 (authoring-run 과 같다)
    HOME: 자식 === null ? (p.HOME ?? 자리.집) : 자리.집,
    TMPDIR: 자식 === null ? (p.TMPDIR ?? '/tmp') : 자리.임시,
    ...(p.PLAYWRIGHT_BROWSERS_PATH ? { PLAYWRIGHT_BROWSERS_PATH: p.PLAYWRIGHT_BROWSERS_PATH } : {}),
    // 작성 실행(authoring-run)과 같다. 빠지면 admin 을 쓰는 채운 케이스가 3회 실행에서 늘 "어드민 키가 없어"로 거절된다(2026-12-07 MDI #16222).
    // 키 줄과 대상 서버 줄이 같을 때만 싣는다. 대조 원본의 반영은 키가 앱 줄 것이라 다를 수 있고, kit 은 키를 PLATFORM_BASE_URL 로 보낸다.
    // 앞에 둬서 대상 서버 줄 PLATFORM_BASE_URL 이 이긴다. 키 값은 비밀번호들(준비.것)이 실패 사유에서 가린다
    ...(t === undefined || 준비.것.adminKey?.env === t.env ? 어드민키환경(준비.것.adminKey) : {}),
    ...(t === undefined ? {} : { ...대상환경(t), ...실행입력(t, 준비.것.accounts) }),
    // 3회 실행은 화면의 API 응답을 늦춘 채 돈다 — 기다림이 빠진 케이스를 병합 전에 잡는다 (§3.6 「느린 망」 · PRD-F9-35)
    PLATFORM_SLOW_API: '1',
  };
}

/**
 * 보류 값 → 겹침 결정 → 커밋 → main 합치기 → 관문. null 이면 이미 FAILED 로 끝냈다. 작업방은 `반영치우기` 가 치운다.
 * 자리는 **자식이 끝낸 커밋** — 머리가 앞 반영 커밋(보류 값 · 겹침 처리 · main 합침)이면 그것들을 거슬러 간다(명세 「실패하면」).
 * 보류가 없으면 트리의 코드를 하나도 돌리지 않는다 — 자리 없는 반영은 자식 uid 없이 에이전트 계정으로 연다
 */
export async function 반영작업방(
  손: 보고손,
  준비: 반영준비,
  뿌리: number,
  머리: string,
  겹침: 겹침판 | null,
): Promise<{ 자리: 사본; 처리줄: string | null; 바뀐것: 바뀐것[] } | null> {
  const 받은보류 = 준비.것.held;
  const held = 보류있나(받은보류) ? 받은보류 : null;
  const 비밀 = 비밀번호들(준비.것);
  const 실패 = async (까닭: string) => (await 손.끝내기({ status: 'FAILED', error: 사유거르기(까닭, 비밀) }), null);
  const 채움 = held !== null && Object.values(held).some((입력) => 입력.removed !== true);
  const 대상사유 = 채움 ? (준비.것.target === undefined ? '반영할 대상 서버가 없다' : 대상점검(준비.것.target)) : null;
  if (대상사유 !== null) return 실패(대상사유);
  const 뺀계정 = 채움 ? 계정점검(준비.것.accounts) : null;
  if (뺀계정 !== null) console.log(`[머지] ${준비.것.id}번 ${뺀계정}`);

  await 손.단계(held !== null ? '보류 값을 적는 중' : '겹친 케이스를 고른 대로 바꾸는 중');
  // 훑기가 도는 반영의 작업방을 지우지 않게 — 3회 실행은 한 시간 훑기 간격에 걸칠 수 있다
  도는번호.add(준비.것.id);
  const 만든것 = await 사본만들기(준비.것.id, 준비.판.바탕, 준비.판.원천, 준비.판.원격주소, 머리, 준비.자식);
  if ('까닭' in 만든것) {
    도는번호.delete(준비.것.id);
    return 실패(만든것.까닭);
  }
  const 자리 = 만든것.자리;
  const 깃 = (인자: string[]) => 친다('git', 인자, 자리.트리, undefined, 120_000, { env: 사본환경(자리) });
  const 그만 = async (까닭: string) => (await 반영치우기(자리, 준비.것.id, 준비.자식), 실패(까닭));

  const 자식커밋 = 겹침?.자식커밋 ?? 자식커밋찾기(깃, 'HEAD');
  if (자식커밋 === null) return 그만('헤드에서 자식이 끝낸 커밋을 못 찾았다');
  if (자식커밋 !== 머리 && !깃(['-c', 'core.hooksPath=/dev/null', 'checkout', '-q', '--detach', '-f', 자식커밋]).ok) {
    return 그만('앞 반영 커밋을 거슬러 자식이 끝낸 커밋으로 못 갔다');
  }
  const 쓸 = held === null ? { 쓰기: new Map<string, string>(), 지우기: [] } : 계산(자리.트리, 준비.서비스, held, 비밀);
  if ('사유' in 쓸) return 그만(쓸.사유);
  const 적은 = 적용(자리, 쓸);
  if (적은 !== null) return 그만(적은);
  // 보류 값을 적은 트리 위에 고른 것을 얹는다 — 보류에서 뺀 케이스는 겹침 목록에 없다
  const 고른 = 겹침 === null ? null : 겹침쓸것(자리.트리, 준비.서비스, 겹침, 결정들(준비.것.conflicts));
  if (고른 !== null && '사유' in 고른) return 그만(고른.사유);
  if (고른 !== null) {
    const 거부 = 적용(자리, 고른);
    if (거부 !== null) return 그만(거부);
  }
  const 메시지 = 커밋메시지(뿌리, 준비.서비스);
  if (계정섞였나([메시지], 비밀)) return 그만(비밀거절);
  const 담을것 = [...쓸.쓰기.keys(), ...쓸.지우기, ...(고른?.쓰기.keys() ?? []), ...(고른?.지우기 ?? [])];
  if (담을것.length > 0) {
    if (!깃(['add', '-A', '--', ...new Set(담을것)]).ok) return 그만('변경한 파일을 담지 못했다');
    // 다시 반영해 같은 글이 나오면 담을 것이 없다 — 빈 커밋은 안 만든다
    if (!깃(['diff', '--cached', '--quiet']).ok) {
      // 제목은 에이전트 커밋 모양 그대로 — 이어하기·덮어쓰기 검사가 에이전트 것으로 읽는다
      const r = 깃(['commit', '-q', '-m', 메시지, '-m', 반영표시]);
      if (!r.ok) return 그만(`반영 커밋을 못 만들었다: ${r.까닭}`);
    }
  }
  // 합칠까는 main 이 자식이 끝낸 커밋에 아직 없다는 뜻이다. 이 애플리케이션을 안 건드렸어도 합친다(작성-케이스.md "main 을 먼저 적용")
  if (겹침?.합칠까 === true) {
    await 손.단계('main 을 합치는 중');
    if (!깃(['fetch', '-q', 'origin', 겹침.mainSha]).ok) return 그만('main 을 작업 폴더에 못 받았다');
    const 합침 = await main합치기({
      트리: 자리.트리,
      깃,
      mainSha: 겹침.mainSha,
      표경로: `docs/cases/${준비.서비스}.md`,
      폴더: 준비.폴더 ?? '',
      메시지,
      부품합치기: AI부품합치기(준비.판.모델),
    });
    if ('사유' in 합침) return 그만(합침.사유);
  }
  // 검사는 main 을 합친 트리에서 돈다. PR 헤드의 옛 검사 코드가 아니라 main 의 검사 코드로 본다 (ARL D11)
  if (held !== null) {
    // 합치기는 root 로 돌아 새로 생긴 파일 · 폴더가 root 것이다. 관문은 자식 uid 로 돌므로 다시 넘긴다(-h 는 링크 자체만)
    if (준비.자식 !== null && !친다('chown', ['-hR', `${준비.자식.uid}:${준비.자식.gid}`, 자리.트리], 자리.뿌리).ok) {
      return 그만('main 을 합친 트리를 자식에게 못 넘겼다');
    }
    const 사유 = await 보류관문(손, 준비, 자리, 채운대상들(케이스들(자리.트리), held, 고른?.바뀐것 ?? []));
    if (사유 !== null) return 그만(사유);
  }
  return { 자리, 처리줄: 고른?.처리줄 ?? null, 바뀐것: 고른?.바뀐것 ?? [] };
}

/**
 * 커밋한(main 까지 합친) 트리에서 관문(타입 · K 규칙 · 채운 케이스 3회)을 돈 뒤, 케이스 코드가 남긴 것을 거두고 커밋한 그 자리로 되돌린다.
 * 실패하면 사유, 통과하면 null
 */
async function 보류관문(손: 보고손, 준비: 반영준비, 자리: 사본, 대상들: 실행대상[]): Promise<string | null> {
  const 깃 = (인자: string[]) => 친다('git', 인자, 자리.트리, undefined, 120_000, { env: 사본환경(자리) });
  const 커밋한곳 = 깃(['rev-parse', 'HEAD']).낸것.trim();
  const 환경 = 관문환경(자리, 준비.자식, 준비);
  const 관문들: [string, string[], string, number][] = [
    // 이 앱 폴더만 — PR 브랜치의 package.json 이 아니라 배포된 이 스크립트가 범위를 정해 이미 쓴 PR 에도 먹는다. 폴더를 못 받았으면 옛대로 전체
    준비.폴더 ? ['npx', 관문tsc인자(자리, 준비.폴더), '타입 검사', 600_000] : ['npm', ['run', 'typecheck'], '타입 검사', 600_000],
    ['npm', ['run', 'check:tests', '--', '--no-held'], '케이스 규칙 검사', 600_000],
  ];
  if (대상들.length > 0) {
    await 손.단계('채운 케이스를 3회 돌리는 중');
    관문들.push(['npx', ['playwright', 'test', ...대상들.map((d) => d.파일), '--project=desktop', '--repeat-each=3', '--reporter=json'], '3회 실행', 1_800_000]);
  }
  for (const [명령, 인자, 설명, 제한] of 관문들) {
    const r = await 돌린다(명령, 인자, { cwd: 자리.트리, env: 환경, uid: 준비.자식?.uid, gid: 준비.자식?.gid, 제한 });
    // 프로시저 파일은 종료 코드에 같은 프로시저의 다른 케이스 빨강이 섞이므로 채운 케이스의 판정 첨부로 본다
    const 판정 = 설명 === '3회 실행' && 대상들.some((d) => d.tcIds !== null) ? 세번판정(r.낸것, 대상들) : null;
    if (판정 !== null ? 판정.length === 0 : r.코드 === 0) continue;
    const 문장들 = 판정 ?? (설명 === '3회 실행' ? 실패문장들(r.낸것) : null);
    const 끝줄 = `${r.낸것}\n${r.오류}`.trim().split('\n').filter((줄) => 줄.trim() !== '').slice(-3).join(' / ');
    return 문장들 !== null && 문장들.length > 0
      ? `3회 실행에서 실패했다 — ${문장들.join(' · ')}`
      : `${설명}가 실패했다 (${r.시간초과 ? '시간 초과' : `종료 ${String(r.코드)}`}): ${끝줄}`;
  }

  // 푸시 전에 케이스 코드가 남긴 것을 모두 죽이고 커밋한 그 자리로 되돌린다. 케이스 코드가 바꾼 것은 안 올린다
  if (!(await 자식거두기(준비.자식))) return '3회 실행이 남긴 프로세스를 거두지 못했다 — 푸시하지 않는다';
  return 깃(['reset', '-q', '--hard', 커밋한곳]).ok ? null : '트리를 복원하지 못했다';
}

/**
 * 자기 브랜치에 읽은 머리일 때만 덮어쓰고, PR 을 다시 읽어 **새 머리 SHA** 를 낸다. null 이면 FAILED 로 끝냈다.
 * 옛 머리로 CI 를 기다리면 옛 커밋의 초록으로 병합한다 (명세 반영 8)
 */
export async function 반영올리기(
  손: 보고손,
  자리: 사본,
  뿌리: number,
  옛머리: string,
  prUrl: string,
  cwd: string,
  처리줄: string | null = null,
): Promise<string | null> {
  const 실패 = async (까닭: string) => (await 손.끝내기({ status: 'FAILED', error: 까닭 }), null);
  const 깃 = (명령: string, 인자: string[]) => 친다(명령, 인자, 자리.트리, undefined, 120_000, { env: 사본환경(자리) });
  const 올린 = 깃('git', ['rev-parse', 'HEAD']).낸것.trim();
  // 다시 지은 트리가 PR 머리와 같다 — 올릴 것이 없다
  if (올린 === 옛머리) return 옛머리;
  const 남의것 = 덮어쓸수없는까닭(깃, 뿌리);
  if (남의것 !== null) return 실패(남의것.까닭);
  const r = 깃('git', 반영푸시인자(뿌리, 옛머리));
  if (!r.ok) return 실패(`값 커밋을 푸시하지 못했다: ${r.까닭}`);
  for (let 시도 = 0; 시도 < 10; 시도 += 1) {
    const 뷰 = 친다('gh', ['pr', 'view', prUrl, '--json', 'headRefOid'], cwd);
    if (뷰.ok) {
      const 판정 = 새머리판정(옛머리, 올린, (JSON.parse(뷰.낸것) as { headRefOid: string }).headRefOid);
      if ('sha' in 판정) {
        if (처리줄 !== null) PR본문에처리줄(prUrl, 처리줄, cwd);
        return 판정.sha;
      }
      if ('사유' in 판정) return 실패(판정.사유);
    }
    await 쉬기(3_000);
  }
  return 실패('푸시한 뒤 PR 헤드가 신규 커밋으로 변경되지 않았다 — 옛 커밋으로 반영하지 않는다');
}

/** 관문 3 기록이 옛 tc_id 를 가리키지 않게 PR 본문에 「겹침 처리」 줄을 단다. 못 달아도 반영은 막지 않는다 — 커밋에 이미 들었다 */
function PR본문에처리줄(prUrl: string, 줄: string, cwd: string): void {
  const 뷰 = 친다('gh', ['pr', 'view', prUrl, '--json', 'body'], cwd);
  const 본문 = 뷰.ok ? ((JSON.parse(뷰.낸것) as { body?: string }).body ?? '') : null;
  const 고침 = 본문 === null ? 뷰 : 친다('gh', ['pr', 'edit', prUrl, '--body', 본문처리줄(본문, 줄)], cwd);
  if (!고침.ok) console.error(`[반영] PR 본문에 겹침 처리 줄을 못 달았다: ${고침.까닭}`);
}

export async function 반영치우기(자리: 사본, 번호: number, 자식: 계정 | null): Promise<void> {
  // 못 거뒀으면 손대지 않는다 — 살아 있는 것이 지우는 도중 폴더를 링크로 바꿔 트리 밖을 지우게 할 수 있다
  if (await 자식거두기(자식)) 사본치우기(자리);
  도는번호.delete(번호);
}
