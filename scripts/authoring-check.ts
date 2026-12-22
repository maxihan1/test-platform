// 빠른 검사 명령 — 빠진 요구 · 타입 · 케이스 형식 · 케이스와 요구 목록 맞춰 보기 · 기대 결과 근거 · 확인 하나에 값 하나 · 케이스 모양 · 전제 확인 짝 · 비밀번호 노출 점검을 한 번에 돌리고 틀린 것만 찍는다 (SPEC 도메인/작성 §3.6 「빠른 검사 명령」)
// 자식이 검사 명령을 하나씩 부르고 긴 로그를 읽고, 맞춰 보기는 417건을 눈으로 하던 일이다. 비밀번호 점검은 문서의 프로그램을 매번 베껴 만들었다
// 실행: npm run authoring:check -- 마지막 <원장 사본> <접두사> <폴더> [더 볼 경로…] | 보조 <케이스 파일…> | 비밀번호 <경로…> | 계획 <폴더>

import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { 게임검사, 게임자료환경 } from './authoring-check-game.js';
import { 가림검사 } from './authoring-check-game-cover.js';
import { 경로빠진보류, 안해본보류 } from './authoring-check-game-held.js';
import { 준비행검사 } from './authoring-check-game-prep.js';
import { 준비함수검사 } from './authoring-check-game-setup.js';
import { 앱안해본보류, 앱자료환경 } from './authoring-check-app-held.js';
import { 앱검사 } from './authoring-check-app.js';
import { 앱지침결과 } from './authoring-check-app-guard.js';
import { 어드민키 } from './authoring-game-state.js';
import { 앱Pass파일들, 앱준비결과 } from './authoring-check-app-prep.js';
import { 관리준비빈writes, 쓰는도우미들 } from './authoring-check-plan-admin.js';
import { 웹자료환경, 웹준비결과 } from './authoring-check-web-prep.js';
import { API자료환경, API준비결과 } from './authoring-check-api-prep.js';
import { type 케이스문장, 맞춰보기, 묶은확인들, 문장그대로, 옛문구빼기, 참거짓문구들, 케이스문장들읽기 } from './authoring-check-match.js';
import { 보류경고 } from './authoring-held-kinds.js';
import { 미등록보류 } from './authoring-held-evidence.js';
import { 비밀자리들, 파일모으기 } from './authoring-secret-spots.js';
import { 기준경로들, 바뀐것 } from './authoring-base-list.js';
import { tsc인자, 앱tsc인자 } from './authoring-typecheck.js';
import { 모양확인들 } from './authoring-case-shape.js';
import { 공용파일결과, 테스트수정환경 } from './authoring-check-test-fix.js';
import { 작성글검사 } from './authoring-words.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';
import { 절검사 } from './authoring-proc-table.js';
import { 품질검사들 } from './authoring-check-quality.js';
import { 기준글읽기 } from './authoring-base-text.js';
import { 이번케이스, 전제짝결과, 전제짝마지막, 준비사유결과 } from './authoring-check-precondition.js';
import { 기대결과근거결과 } from './authoring-check-expected.js';
import { 업로드막힘사유들, 원장줄나누기 } from './authoring-check-upload.js';
import { 교대알림찍기 } from './authoring-main-handoff.js';
import { 계획검사, 계획읽기, 계획파일, 줄번호 } from '../apps/admin/src/catalog/devicePlan.js';
import { 뭉침말 } from './authoring-plan-clump.js';

export { type 케이스문장, 맞춰보기, 묶은확인들, 케이스문장들읽기, 케이스문장읽기 } from './authoring-check-match.js';
export { 원장줄나누기 } from './authoring-check-upload.js';

const 줄상한 = 20;
const 줄이기 = (줄들: string[]) => (줄들.length <= 줄상한 ? 줄들 : [...줄들.slice(0, 줄상한), `…외 ${줄들.length - 줄상한}줄`]);

/** 트리에서 돌리고 출력을 로그로 남긴다. 셋을 나란히 띄우려고 비동기다 */
function 돌린다(트리: string, 명령: string, 인자: string[], 로그: string): Promise<{ ok: boolean; 줄들: string[] }> {
  return new Promise((풀림) => {
    const 자식 = spawn(명령, 인자, { cwd: 트리, timeout: 5 * 60_000 });
    let 글 = '';
    자식.stdout.on('data', (b: Buffer) => (글 += b.toString('utf8')));
    자식.stderr.on('data', (b: Buffer) => (글 += b.toString('utf8')));
    const 끝 = (ok: boolean, 덧: string) => {
      writeFileSync(로그, 글 + 덧);
      풀림({ ok, 줄들: (글 + 덧).split('\n').filter((l) => l.trim() !== '') });
    };
    자식.on('error', (e) => 끝(false, `\n${e.message}`));
    자식.on('close', (코드, 신호) => 끝(코드 === 0, 코드 === 0 ? '' : `\n끝난 이유: ${신호 ?? `종료 코드 ${String(코드)}`}`));
  });
}

/** 걸러 낸 줄이 없는데 실패면(시간 초과 · 메모리 부족 · 명령 없음) 끝 몇 줄을 보인다 — 「어긋남 0줄」만 남으면 왜 Fail 인지 모른다 */
const 줄또는끝 = (r: { ok: boolean; 줄들: string[] }, 거른: string[]) => (r.ok ? [] : 거른.length > 0 ? 거른 : r.줄들.slice(-5));

type 결과 = { 이름: string; ok: boolean; 줄들: string[]; 머리?: string; 건너뜀?: boolean; 경고?: boolean; 막힘?: boolean };

const 원장어긋남머리 = /^(?:빠짐|형식 오류|칸 번호 어긋남):/;

/** 0 다 통과 · 1 어긋남 · 3 업로드를 막는 줄이 남음(이대로 끝내면 PR 없이 중단된다) */
export const 끝코드 = (결과들: readonly 결과[]): number => (결과들.some((r) => r.막힘 === true && !r.ok) ? 3 : 결과들.every((r) => r.ok) ? 0 : 1);

/** 남은 보류는 막지 않는다 — 초안 PR 에는 보류가 정상이다. 애초에 안 나오게 하는 길만 짚는다 (도메인/작성 §3.6 「★ 보류 케이스」) */
function 남은보류(결과들: 결과[], 줄들: string[]): void {
  if (줄들.length > 0) 결과들.push({ 이름: '남은 보류', ok: true, 경고: true, 줄들 });
}

/**
 * 문구 노출을 참/거짓으로 비교한 확인 — 앱 · 게임 · 웹 작성이 이번에 쓴 문장은 막는다. Fail 줄에 화면 값이 안 남는다(12월 앱 확인 문장 Fail 543건 중 436건이 참/거짓만 남았다 · 진행판 AHI).
 * 나머지는 경고다. 기준에 이미 있던 문장 · API(화면 문구가 아니라 응답이다) · 자료 폴더 없이 돈 작성 · 테스트 수정 묶음(확인 문장을 변경하지 않는 작성이다) · 기준 글을 못 읽은 때. 문장이 기준과 같은 옛 케이스는 안 본다
 */
function 문구비교결과(문장들: readonly 케이스문장[], 기준글: ReadonlyMap<string, string> | null, env: NodeJS.ProcessEnv): 결과[] {
  const 그대로 = 기준글 === null ? new Set<string>() : 문장그대로(문장들, 기준글);
  const 열쇠 = (tcId: string, 문장: string) => `${tcId}\0${문장}`;
  const 옛문장 = new Set([...(기준글?.values() ?? [])].flatMap((글) => 케이스문장들읽기(글)).flatMap((c) => c.참거짓문구.map((문장) => 열쇠(c.tcId, 문장))));
  const 막나 = 기준글 !== null && env[테스트수정환경] !== '1' && Boolean(env[앱자료환경] || env[게임자료환경] || env[웹자료환경]);
  return [true, false].flatMap((막음) => {
    const 줄들 = 참거짓문구들(문장들.filter((c) => !그대로.has(c.tcId)).map((c) => ({ ...c, 참거짓문구: c.참거짓문구.filter((문장) => (막나 && !옛문장.has(열쇠(c.tcId, 문장))) === 막음) })));
    return 줄들.length === 0 ? [] : [{ 이름: '문구 확인은 글자 비교', ok: !막음, 경고: !막음, 줄들 }];
  });
}

export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const [모드, ...나머지] = 인자;
  if (모드 !== '보조') 교대알림찍기(env); // 메인 AI 컨텍스트 55% 알림 — 보조 AI 묶음 검사에는 안 찍는다 (작성 §7 「메인 AI 교대」)
  const 자리 = env.AUTHORING_GATE3_DIR || tmpdir();
  const 로그 = (이름: string) => join(자리, `check-${이름}.log`);
  const 결과들: 결과[] = [];
  // 올림 — 업로드가 보내는 파일인가. 마지막 모드는 그 파일에서 찾은 비밀번호만 업로드가 거절해 막힘이다. 비밀번호 모드는 찾음이 1 이다(reverse.md)
  const 비밀검사 = (경로들: string[], 올림: (절대경로: string) => boolean = () => false): 결과 => {
    let 비밀들: string[];
    try {
      비밀들 = 환경비밀번호들(env);
    } catch (e) {
      return { 이름: '비밀번호 노출 점검', ok: false, 줄들: [`계정 목록을 못 읽었다 — ${e instanceof Error ? e.message : String(e)}`] };
    }
    const { 파일들, 없음 } = 파일모으기(경로들.map((p) => resolve(트리, p)));
    const 찾은 = 비밀자리들(파일들, 비밀들).map((l) => relative(트리, l));
    return { 이름: '비밀번호 노출 점검', ok: 없음.length === 0 && 찾은.length === 0, 줄들: [...없음.map((p) => `없는 경로 ${relative(트리, p)} — 경로를 바로잡는다`), ...찾은], 머리: 비밀들.length === 0 ? '계정 없음' : undefined, 막힘: 찾은.some((l) => 올림(resolve(트리, l.replace(/(?::\d+| \(푼 값\))$/, '')))) };
  };

  if (모드 === '비밀번호' && 나머지.length > 0) 결과들.push(비밀검사(나머지));
  else if (모드 === '계획' && 나머지.length === 1) 결과들.push(...(await 계획결과(트리, 나머지[0]!, env)));
  else if (모드 === '보조' && 나머지.length > 0) {
    const 맡은 = 나머지.map((f) => relative(트리, resolve(트리, f)));
    // 틀린 경로는 tsc 가 말없이 건너뛴다 — 먼저 막는다
    const 없음 = 맡은.filter((f) => !existsSync(resolve(트리, f)));
    if (없음.length > 0) {
      console.error(`없는 파일: ${없음.join(' · ')}`);
      return 2;
    }
    const 케이스파일 = 맡은.filter((f) => f.endsWith('.spec.ts'));
    const 형식대상 = 맡은.filter((f) => f.startsWith('tests/') && f.endsWith('.ts'));
    const [tsc, 형식] = await Promise.all([
      돌린다(트리, 'npx', tsc인자(트리, 자리, 맡은), 로그('tsc')),
      // 맡은 파일만 넘긴다 — 저장소 전체(1,112건)는 한 번에 중간값 106초 · 5분 한도에 끊기기도 했다(PRD-F14-04). 겹침(K2)만 나머지 tcId 를 글자로 비교한다.
      // 빈 목록을 넘기면 저장소 전체를 보므로 넘길 것이 없으면 안 돈다. 화면 파일만 맡아도 K7 · K15 는 본다
      형식대상.length > 0 ? 돌린다(트리, 'npm', ['run', '-s', 'check:tests', '--', ...형식대상], 로그('tests')) : Promise.resolve(null),
    ]);
    결과들.push({ 이름: '타입 검사(맡은 파일)', ok: tsc.ok, 줄들: 줄또는끝(tsc, tsc.줄들.filter((l) => /error TS/.test(l))) });
    if (형식 !== null) 결과들.push({ 이름: '케이스 형식 검사(맡은 파일)', ok: 형식.ok, 줄들: 줄또는끝(형식, 형식.줄들.filter((l) => / — \[K\d+\] /.test(l))) });
    const 게임 = 게임검사(트리, 맡은, env);
    if (게임 !== null) 결과들.push(게임);
    const 앱 = 앱검사(트리, 맡은, env);
    if (앱 !== null) 결과들.push(앱);
    const 준비 = 준비함수검사(트리, 맡은, env);
    if (준비 !== null) 결과들.push(준비);
    const 준비행 = 준비행검사(트리, 맡은, env, false);
    if (준비행 !== null) 결과들.push(준비행);
    if (케이스파일.length > 0) {
      const 문장들 = 케이스파일.flatMap((f) => 케이스문장들읽기(readFileSync(resolve(트리, f), 'utf8')));
      // 목록은 tcId 접두사로, 폴더는 맡은 파일 경로(tests/<폴더>/…)로 — 새 서비스 폴더 이름은 접두사와 다를 수 있다
      const 접두사 = 문장들[0]?.tcId.split('-')[0];
      const 폴더 = 케이스파일[0]?.split('/')[1] ?? '';
      const 표 = 접두사 === undefined ? null : join('docs', 'cases', `${접두사}.md`);
      const 어긋남 =
        표 === null ? ['케이스 파일에서 tcId 를 못 읽었다 — defineCase 의 tcId 를 글자로 적는다'] : !existsSync(join(트리, 표)) ? [`목록 ${표} 이 없다`] : 맞춰보기(readFileSync(join(트리, 표), 'utf8'), 케이스문장들(트리, 폴더, 문장들), new Set(문장들.map((c) => c.tcId)));
      결과들.push({ 이름: '케이스와 요구 목록 맞춰 보기', ok: 어긋남.length === 0, 줄들: 어긋남 });
      const 묶음 = 묶은확인들(문장들);
      결과들.push({ 이름: '확인 하나에 값 하나', ok: 묶음.length === 0, 줄들: 묶음 });
      // 마지막 모드와 같이 문장이 기준과 같은 옛 케이스는 문구 형태를 안 본다 — 맡은 파일에 케이스 하나를 더했다고 옛 케이스까지 다시 쓰게 하지 않는다
      const 기준글 = 기준글읽기(env.AUTHORING_BASE_LIST, 케이스파일);
      const 모양 = 모양확인들(옛문구빼기(문장들, 기준글 instanceof Map ? 기준글 : null));
      결과들.push({ 이름: '케이스 모양', ok: 모양.length === 0, 줄들: 모양 });
      결과들.push(...전제짝결과(트리, 케이스파일, 이번케이스(문장들, 기준글)));
      결과들.push(...준비사유결과(문장들, 이번케이스(문장들, 기준글), Boolean(env[앱자료환경])));
      결과들.push(...문구비교결과(문장들, 기준글 instanceof Map ? 기준글 : null, env));
      남은보류(결과들, 보류경고(문장들));
    }
  } else if (모드 === '마지막' && 나머지.length >= 3) {
    const [원장, 접두사, 폴더, ...더] = 나머지 as [string, string, string, ...string[]];
    const 표 = join('docs', 'cases', `${접두사}.md`);
    // 서로 기대지 않아 나란히 돈다 — 자식 혼자 도는 자리라 타입 검사 · 형식 검사가 겹쳐도 된다
    // 원장이 없는 작성은 관문 0 을 건너뛴다 — 통과가 아니라 「건너뜀」으로 적는다(6-gates.md 관문 0)
    const 원장없음 = { ok: true, 줄들: ['원장 없음 — 대조를 건너뛴다'] };
    const [원장검사, tsc, 형식] = await Promise.all([
      원장 === '없음' ? Promise.resolve(원장없음) : 돌린다(트리, 'npm', ['run', '-s', 'check:ledger', '--', 원장, 표, '--tests', `tests/${폴더}`, '--agent'], 로그('ledger')),
      // 저장소 전체가 아니라 이 앱 폴더만 — 전체는 테스트가 쌓여 작성 서버 node 힙을 넘었다(authoring-typecheck.ts)
      돌린다(트리, 'npx', 앱tsc인자(트리, 자리, 폴더), 로그('tsc')),
      돌린다(트리, 'npm', ['run', '-s', 'check:tests'], 로그('tests')),
    ]);
    const 원장머리 = 원장검사.줄들.find((l) => l.startsWith('원장:') || l.startsWith('원장 없음'));
    const { 막는, 나머지: 원장나머지 } = 원장줄나누기(원장검사.줄들);
    // 막는 줄만으로 1 이 났으면 빠진 요구 검사 자체는 통과다
    const 원장ok = 원장검사.ok || (막는.length > 0 && !원장나머지.some((l) => 원장어긋남머리.test(l)));
    결과들.push({ 이름: '빠진 요구 검사', ok: 원장ok, 줄들: 줄또는끝({ ok: 원장ok, 줄들: 원장검사.줄들 }, 원장나머지.filter((l) => l !== 원장머리)), 머리: 원장머리, 건너뜀: 원장머리?.startsWith('원장 없음') });
    결과들.push({ 이름: '타입 검사', ok: tsc.ok, 줄들: 줄또는끝(tsc, tsc.줄들.filter((l) => /error TS/.test(l))) });
    결과들.push({ 이름: '케이스 형식 검사', ok: 형식.ok, 줄들: 줄또는끝(형식, 형식.줄들.filter((l) => / — \[K\d+\] /.test(l))) });
    // 에이전트가 기준 SHA 의 tests 목록을 주면 이번 작성이 바꾼 케이스만 본다 — 앞 작성의 케이스가 이 규칙에 걸려도 이번 요청 밖이라 고치지 않는다(첫 작성은 다 새것이라 전체다)
    const 문장들 = 케이스문장들(트리, 폴더);
    const 바뀐 = env.AUTHORING_BASE_LIST ? 바뀐것(트리, env.AUTHORING_BASE_LIST) : null;
    // 업로드가 작성 AI 가 수정할 수 있는 사유로 거절할 것을 같은 판정 함수로 미리 본다. 맨 앞 항목이라 20줄 자르기에 안 묻힌다 (작성-에이전트 "빠른 검사 명령" · BRMO #16840)
    // 계정 목록을 못 읽으면 비밀번호 노출 점검이 그 오류를 어긋남으로 찍는다 — 여기서는 계정 없음으로 본다
    const 계정비밀번호 = (() => {
      try {
        return 환경비밀번호들(env);
      } catch {
        return [];
      }
    })();
    // 미리 보기가 던져도 나머지 검사 결과는 찍는다 — 못 본 것은 경고로 남긴다
    const 미리 = await 업로드막힘사유들({ 트리, 원장사본: 원장 === '없음' ? 원장 : resolve(트리, 원장), 접두사, 폴더, 바뀐: 바뀐 === null || '이유' in 바뀐 ? null : 바뀐, 결과폴더: env.AUTHORING_GATE3_DIR || undefined, 테스트수정: env[테스트수정환경] === '1', 디바이스: env.PLATFORM_APPIUM_URL && env.PLATFORM_APP ? (env[게임자료환경] ? '게임' : '앱') : null, 비밀번호들: 계정비밀번호, 피그마토큰: env.FIGMA_TOKEN, 팜토큰: env.PLATFORM_APPIUM_TOKEN }).catch((e: unknown) => ({ 막힘: [], 못봄: [`업로드 미리 보기가 실패해 업로드 막힘을 다 못 봤다 — ${e instanceof Error ? e.message : String(e)}`] }));
    const 막는줄 = [...막는, ...미리.막힘];
    if (막는줄.length > 0) 결과들.unshift({ 이름: '업로드 막힘', ok: false, 막힘: true, 줄들: 막는줄 });
    if (미리.못봄.length > 0) 결과들.push({ 이름: '업로드 미리 보기', ok: true, 경고: true, 줄들: 미리.못봄 });
    const 볼 = 바뀐 === null || '이유' in 바뀐 ? undefined : new Set(바뀐.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts')).flatMap((f) => (existsSync(join(트리, f)) ? 케이스조각들(readFileSync(join(트리, f), 'utf8')).map((c) => c.tcId) : [])));
    const 어긋남 = existsSync(join(트리, 표)) ? 맞춰보기(readFileSync(join(트리, 표), 'utf8'), 문장들, 볼) : [`목록 ${표} 이 없다`];
    const 못좁힘 = 바뀐 !== null && '이유' in 바뀐 ? `바뀐 파일을 못 읽어 케이스 전체를 봤다 — ${바뀐.이유}` : undefined;
    결과들.push({ 이름: '케이스와 요구 목록 맞춰 보기', ok: 어긋남.length === 0, 줄들: 어긋남, 머리: 볼 === undefined ? 못좁힘 : `이번에 바뀐 케이스 ${볼.size}건만 봤다` });
    // 결과 칸이 출처 항목에서 왔나 — 맞춰 보기는 표 → 코드 글자만 본다 (작성-에이전트.md "빠른 검사 명령" · 2026-12-09 사용자)
    결과들.push(...기대결과근거결과(트리, 원장, 접두사));
    const 묶음 = 묶은확인들(문장들, 볼);
    결과들.push({ 이름: '확인 하나에 값 하나', ok: 묶음.length === 0, 줄들: 묶음 });
    // 바뀐 파일을 못 읽으면 앞 작성 케이스까지 섞여 경고만 — 이 검사가 생기기 전 케이스를 이번 작성에 고치게 하지 않는다
    // 문장이 기준과 같은 케이스는 문구 형태를 보지 않는다 — 같은 파일의 옛 케이스까지 새 형태로 다시 쓰게 하지 않는다. 기준 글을 못 읽으면 다 본다
    const 바뀐파일 = 바뀐 === null || '이유' in 바뀐 ? [] : 바뀐.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts'));
    const 기준글 = 바뀐파일.length === 0 ? null : 기준글읽기(env.AUTHORING_BASE_LIST, 바뀐파일);
    const 모양 = 모양확인들(옛문구빼기(문장들, 기준글 instanceof Map ? 기준글 : null), 볼);
    결과들.push({ 이름: '케이스 모양', ok: 모양.length === 0 || 못좁힘 !== undefined, 경고: 모양.length > 0 && 못좁힘 !== undefined, 줄들: 모양 });
    결과들.push(...전제짝마지막(트리, 바뀐 === null ? null : 못좁힘 !== undefined ? '못읽음' : 바뀐파일, 폴더경로들(트리, 폴더), 볼, 이번케이스(문장들, 기준글)));
    // 보류 사유도 같은 범위 — 첫 작성은 다 막고, 바뀐 파일을 못 읽으면 경고만, 아니면 이번에 쓴 케이스만 막는다 (작성-케이스 "★ 준비 경로 요청")
    const 이번것 = 이번케이스(문장들, 기준글);
    결과들.push(...준비사유결과(문장들, 바뀐 === null ? () => true : 못좁힘 !== undefined ? () => false : (t) => 볼?.has(t) === true && 이번것(t), Boolean(env[앱자료환경])));
    결과들.push(...문구비교결과(문장들.filter((c) => 볼 === undefined || 볼.has(c.tcId)), 기준글 instanceof Map ? 기준글 : null, env));
    // 작성 AI 가 쓴 글의 단어 — 기획서 결과 파일 · 차이 목록은 §3, 요구가 아닌 이유 · 보류 사유는 §1 (docs/WORDS.md · 2026-12-01 사용자)
    // 보류 사유는 기준과 글자가 달라진 것만 본다 — 문장은 그대로 두고 held 만 더한 케이스도 본다
    const 보류그대로 = 기준글 instanceof Map ? 문장그대로(문장들, 기준글, (c) => c.held ?? '') : new Set<string>();
    const 글단어 = 작성글검사(env.AUTHORING_BASE_LIST, 문장들.filter((c) => (볼 === undefined || 볼.has(c.tcId)) && !보류그대로.has(c.tcId)));
    // 바뀐 파일을 못 읽으면 앞 작성의 보류 사유까지 섞여 경고만 한다(케이스 모양과 같다)
    결과들.push({ 이름: '작성 글 단어', ok: 글단어.length === 0 || 못좁힘 !== undefined, 경고: 글단어.length > 0 && 못좁힘 !== undefined, 줄들: 글단어 });
    남은보류(결과들, 보류경고(문장들, 볼));
    // 등록 명령 없이 단 held — 명령이 다섯 곳을 맞추고 근거를 받는다. 못 좁히거나 기준 글을 못 읽으면 앞 작성의 보류와 못 가려 경고만 (작성-케이스 "보류는 등록 명령 하나로 단다" 4)
    const 미등록 = 미등록보류(문장들, 볼, 보류그대로, env.AUTHORING_GATE3_DIR || undefined);
    const 못가림 = 못좁힘 !== undefined || (기준글 !== null && !(기준글 instanceof Map));
    결과들.push({ 이름: '보류 등록 명령', ok: 미등록.length === 0 || 못가림, 경고: 미등록.length > 0 && 못가림, 줄들: 미등록 });
    // 게임 규칙도 이번에 바뀐 파일만 — 못 읽으면 폴더 전체(화면 객체 · 도우미의 좌표도 본다).
    // 스모크 0건은 폴더를 이번 작성이 다 쓴 때만 센다 — 고친 요구만 다시 쓰는 작성에 앞 작성 케이스를 고치게 하지 않는다
    const 처음 = 볼 === undefined || 문장들.every((c) => 볼.has(c.tcId));
    const 게임경로 = 바뀐 !== null && !('이유' in 바뀐) ? 바뀐.filter((f) => f.startsWith(`tests/${폴더}/`)) : 폴더경로들(트리, 폴더);
    const 게임 = 게임검사(트리, 게임경로, env, 처음 ? 폴더 : undefined);
    if (게임 !== null) 결과들.push(게임);
    // 앱도 같은 범위 — 오류 형태 · 작성 자료 읽기 · 화면 객체 주소 · 스모크 0건 (공통/2-명세선언 "Android 앱 케이스")
    // 바뀐 파일 목록이 없어 폴더 전체를 보면 앞 작성(그때는 경고였던 XPath · 좌표)까지 섞여 경고로만 낸다
    const 앱 = 앱검사(트리, 게임경로, env, 처음 ? 폴더 : undefined, 바뀐 === null || '이유' in 바뀐);
    if (앱 !== null) 결과들.push(앱);
    // 준비 함수는 폴더 전체를 본다 — 앞 작성이 쓴 도우미를 이번 케이스가 부르는데, 불러 본 함수 목록은 작성마다 다르다
    const 준비 = 준비함수검사(트리, 폴더경로들(트리, 폴더), env);
    if (준비 !== null) 결과들.push(준비);
    const 준비행 = 준비행검사(트리, 폴더경로들(트리, 폴더), env, true);
    if (준비행 !== null) 결과들.push(준비행);
    // 가림 기다리기도 폴더 전체를 본다. 가림 도우미는 앞 작성 파일에 있을 수 있고, 폴더를 다 쓴 작성만 막는다
    const 가림 = 가림검사(트리, 폴더경로들(트리, 폴더), env[게임자료환경], 처음);
    if (가림 !== null) 결과들.push(가림);
    const 자료 = env[게임자료환경];
    if (자료 && existsSync(join(트리, 표))) {
      const 표글 = readFileSync(join(트리, 표), 'utf8');
      const 안함 = 안해본보류(표글, 자료, 볼);
      결과들.push({ 이름: '게임 규칙 보류에 해 본 기록', ok: 안함.length === 0, 줄들: 안함 });
      const 경로빠짐 = 경로빠진보류(표글, 자료);
      결과들.push({ 이름: '게임 보류 네 경로', ok: true, 경고: 경로빠짐.length > 0, 줄들: 경로빠짐 });
    }
    // Android 앱 보류도 이번 케이스 세션의 해 본 기록을 대야 한다 — 장치 ② (§3.6 「★ 앱 배우기」 「막는 장치」)
    const 앱자료 = env[앱자료환경];
    if (앱자료 && existsSync(join(트리, 표))) {
      const 안함 = 앱안해본보류(readFileSync(join(트리, 표), 'utf8'), 앱자료, 볼, 어드민키(env.PLATFORM_ADMIN_KEY) !== null);
      결과들.push({ 이름: '앱 보류에 해 본 기록', ok: 안함.length === 0, 줄들: 안함 });
    }
    // 앱 준비 도우미. 이번 작성이 넣은 API 도우미 부르기의 근거 · 도우미 경로 (작성 §3.6 "★ 앱 배우기" "앱 작성 개선" 10 · PRP-F3-01)
    if (앱자료) {
      const 통과파일 = 앱Pass파일들(env.AUTHORING_GATE3_DIR, 트리, 폴더);
      결과들.push(...앱준비결과(트리, 바뀐, 폴더, 접두사, 앱자료, (경로들) => 기준글읽기(env.AUTHORING_BASE_LIST, 경로들), 통과파일));
      // 앱 지침 검사. kit 부품은 폴더 전체를 막는다. 지침을 더해도 앞 작성이 쓴 도우미는 그대로라서다 (작성-앱-배우기 "앱 작성 개선" 11)
      // 테스트 수정 묶음만 이번에 변경된 파일을 막는다. 묶음은 공용 파일을 수정하지 않는다 (BTS 결정 28)
      결과들.push(...앱지침결과(트리, 표, 폴더, 바뀐, 앱자료, env.AUTHORING_GATE3_DIR, 볼, 통과파일, env[테스트수정환경] === '1'));
    }
    // 웹 준비 도우미. 손본 준비 도우미의 표본 실행 Pass · 경로 · 보류 전 준비 후보 (작성 §3.6 팬아웃 "만든 공용 부품은 표본 케이스로 거른다" · PRP-F4-01)
    if (env[웹자료환경]) 결과들.push(...웹준비결과(트리, 바뀐, 폴더, 접두사, env[웹자료환경], env.AUTHORING_GATE3_DIR, (경로들) => 기준글읽기(env.AUTHORING_BASE_LIST, 경로들), 볼));
    // API admin · 도우미 경로는 원문 · 애플리케이션 가이드에 있나 · 보류 전 만들기 API (도메인/API §3.8 "작성" · PRP-F5-01)
    if (env[API자료환경]) 결과들.push(...API준비결과(트리, 바뀐, 폴더, 접두사, env[API자료환경], (경로들) => 기준글읽기(env.AUTHORING_BASE_LIST, 경로들), 볼));
    결과들.push(...절결과(트리, 표, 폴더, 바뀐, env));
    // 이번에 바뀐 케이스 · 도우미 코드의 구조 · 냄새 — 못 읽으면 폴더 전체를 경고로만 본다 (작성 §3.6 「프로시저 짜기」 · AIM-F4-01)
    결과들.push(...품질검사들(트리, 폴더, 바뀐, env));
    const 가이드 = join('docs', 'cases', `${접두사}.guide.md`);
    // 역방향 화면 기록도 업로드가 같은 비밀번호로 거절한다 — 원장 사본과 같은 자료 폴더에 있다
    const 화면기록 = 원장 === '없음' ? null : join(dirname(resolve(트리, 원장)), 'screens');
    // 업로드가 보내는 것 — 바뀐 tests 파일 · 목록 · 가이드 · 화면 기록 · 차이 파일. 바뀌지 않은 옛 케이스와 산출물은 안 보낸다
    const 보내는 = new Set([...(바뀐 === null || '이유' in 바뀐 ? [] : 바뀐), 표, 가이드].map((f) => resolve(트리, f)));
    const 차이파일 = 원장 === '없음' ? null : join(dirname(resolve(트리, 원장)), 'out', 'diffs.json');
    const 올림 = (p: string) => 보내는.has(p) || p === 차이파일 || (화면기록 !== null && p.startsWith(`${화면기록}/`));
    결과들.push(비밀검사([`tests/${폴더}`, 표, ...(existsSync(join(트리, 가이드)) ? [가이드] : []), ...(화면기록 !== null && existsSync(화면기록) ? [화면기록] : []), ...더], 올림));
  } else {
    console.error('쓰는 법: npm run authoring:check -- 마지막 <원장 사본 | 없음> <접두사> <폴더> [더 볼 경로…] | 보조 <케이스 · 화면 파일…> | 비밀번호 <경로…> | 계획 <폴더>');
    return 2;
  }

  결과들.push(...공용파일결과(트리, env)); // 테스트 수정 묶음만 — 어느 형태로 불러도 본다
  const 막힘 = 결과들.filter((r) => r.막힘 === true && !r.ok);
  if (막힘.length > 0) console.log(`[업로드 막힘] ${막힘.reduce((합, r) => 합 + r.줄들.length, 0)}줄 — 이대로 끝내면 업로드 판정에 막혀 PR 없이 중단된다. 아래 ${막힘.map((r) => `"${r.이름}"`).join(' · ')} 줄을 수정하고 빠른 검사를 다시 불러 EXIT 가 3 이 아닐 때 끝낸다`);
  console.log(`[빠른 검사] ${결과들.map((r) => `${r.이름} ${r.건너뜀 ? '건너뜀' : r.경고 ? `경고 ${r.줄들.length}줄` : r.ok ? '통과' : `어긋남 ${r.줄들.length}줄`}`).join(' · ')}`);
  for (const r of 결과들) if (r.머리) console.log(`${r.이름}: ${r.머리}`);
  for (const r of 결과들.filter((x) => !x.ok || x.경고)) console.log([`${r.이름}:`, ...줄이기(r.줄들).map((l) => `  ${l}`)].join('\n'));
  console.log(`긴 로그는 ${자리}/check-*.log`);
  return 끝코드(결과들);
}

/**
 * 프로시저 절 — 이번 작성이 바꾼 케이스 파일을 절과 비교한다. 스위치는 에이전트가 넘긴 `AUTHORING_PROCEDURE` 다.
 * 스위치가 꺼졌고 걸린 것도 없으면 줄을 안 낸다 — 웹 · API 작성의 출력은 그대로다 (작성 §3.6 「★ 테스트 프로시저 작성」 「프로시저 절 · 프로시저 번호」)
 */
export function 절결과(트리: string, 표: string, 폴더: string, 바뀐: string[] | { 이유: string } | null, env: NodeJS.ProcessEnv): 결과[] {
  const 켬 = env.AUTHORING_PROCEDURE === '1';
  if (바뀐 === null || '이유' in 바뀐) return 켬 ? [{ 이름: '프로시저 절', ok: true, 경고: true, 줄들: [`바뀐 파일을 못 읽어 절 검사를 건너뛰었다${바뀐 === null ? '' : ` — ${바뀐.이유}`}`] }] : [];
  const 기준 = 기준경로들(env.AUTHORING_BASE_LIST);
  const 파일들 = 바뀐
    .filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts') && existsSync(join(트리, f)))
    .map((f) => ({ 경로: f, 글: readFileSync(join(트리, f), 'utf8'), 기준에있었나: 기준 === null ? null : 기준.has(f) }));
  const 틀림 = 절검사(existsSync(join(트리, 표)) ? readFileSync(join(트리, 표), 'utf8') : '', 파일들, 켬);
  return 켬 || 틀림.length > 0 ? [{ 이름: '프로시저 절', ok: 틀림.length === 0, 줄들: 틀림 }] : [];
}

/**
 * 나누기 계획 검사 — 케이스 리뷰 뒤 메인 AI 가 쓴 device-plan.json 을 폰에서 실행하기 전에 본다. 이번 작성이 쓰거나 고친 줄은 기준 목록과 비교한 바뀐 케이스 파일로 센다
 * (작성 §3.6 "★ 멀티 디바이스" "검증" 1)
 */
async function 계획결과(트리: string, 폴더: string, env: NodeJS.ProcessEnv): Promise<결과[]> {
  const 바뀐 = 바뀐것(트리, env.AUTHORING_BASE_LIST);
  const 바꾼글들 = '이유' in 바뀐 ? null : 바뀐.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.spec.ts') && existsSync(join(트리, f))).map((f) => readFileSync(join(트리, f), 'utf8'));
  const 바꾼번호들 = 바꾼글들?.flatMap((글) => 줄번호(글) ?? []) ?? null;
  const 읽은 = await 계획읽기(join(트리, 'tests', 폴더));
  // admin 으로 데이터를 변경하는 줄의 writes 는 앱 작성만 본다. 게임은 케이스 대부분이 admin 으로 묶음 계정을 준비해(2026-12-04 BRM 474건 중 469건) 계정에만 딸린 준비는 writes 에 안 적고, 그 판단은 메인 AI 가 한다(LEFT-F1-48 사용자). 웹 · API · PC 게임은 나누기 계획이 없다
  const 도우미폴더 = join(트리, 'tests', 폴더, 'helpers');
  const 도우미글들 = env[앱자료환경] && existsSync(도우미폴더) ? readdirSync(도우미폴더).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(join(도우미폴더, f), 'utf8')) : [];
  const 관리줄 = env[앱자료환경] ? 관리준비빈writes(읽은?.계획 ?? null, 바꾼글들 ?? [], 쓰는도우미들(도우미글들)) : [];
  const 줄들 = [...계획검사(읽은, 바꾼번호들), ...관리줄];
  const 머리 = '이유' in 바뀐 ? `바뀐 파일을 못 읽어 이번에 쓴 줄이 다 있는지는 건너뛰었다 — ${바뀐.이유}` : `tests/${폴더}/${계획파일} · 이번에 쓰거나 고친 줄 ${바꾼번호들!.length}개`;
  // 가장 큰 묶음이 절반을 넘으면 막지 않고 알린다. 묶음을 잇는 데이터를 모르면 메인 AI 가 무엇을 볼지 몰라 그대로 둔다 (AHI-F1-07)
  const 뭉침 = 읽은?.계획 ? 뭉침말(읽은.계획, 바꾼번호들) : [];
  return [{ 이름: '나누기 계획', ok: 줄들.length === 0, 줄들, 머리 }, ...(뭉침.length > 0 ? [{ 이름: '나누기 묶음', ok: true, 경고: true, 줄들: 뭉침 }] : [])];
}

/** 폴더 아래 파일 경로(저장소 뿌리 기준) — 글은 안 읽는다 */
const 폴더경로들 = (트리: string, 폴더: string): string[] =>
  existsSync(join(트리, 'tests', 폴더)) ? readdirSync(join(트리, 'tests', 폴더), { recursive: true, encoding: 'utf8' }).map((p) => join('tests', 폴더, p)) : [];

/** 폴더의 케이스 문장 전부 — 결과 문장 겹침은 맡은 파일 밖과도 비교한다 */
function 케이스문장들(트리: string, 폴더: string, 더할?: readonly 케이스문장[]): 케이스문장[] {
  const 자리 = join(트리, 'tests', 폴더);
  const 읽은 = existsSync(자리)
    ? readdirSync(자리)
        .filter((n) => n.endsWith('.spec.ts'))
        .flatMap((n) => 케이스문장들읽기(readFileSync(join(자리, n), 'utf8')))
    : [];
  const 표 = new Map(읽은.map((c) => [c.tcId, c]));
  for (const c of 더할 ?? []) 표.set(c.tcId, c);
  return [...표.values()];
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await 실행(process.argv.slice(2)).catch((e: unknown) => {
    console.error(`[빠른 검사] 실패 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  });
}
