// 빠른 검사의 업로드 막힘 — 업로드(authoring-upload)가 작성 AI 가 수정할 수 있는 사유로 거절할 것을 업로드와 같은 판정 함수로 미리 본다 (도메인/작성-에이전트 "빠른 검사 명령")
// 두 곳이 사유를 따로 관리해 받아들임 기준이 빠른 검사에 안 보였고, 작성 AI 가 EXIT 1 을 보고 끝내 PR 없이 중단됐다(BRMO #16840)

import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 받아들임거부사유, 세지않을보류, 연차수 } from './authoring-accept.js';
import type { 영역줄 } from './authoring-areas.js';
import { 비밀섞였나, 푸시거부사유 } from './authoring-chain.js';
import { 케이스문장들읽기 } from './authoring-check-match.js';
import { 모양보기 } from './authoring-child.js';
import { 디바이스실행셈 } from './authoring-device-runs.js';
import { 파일거부사유 } from './authoring-copy.js';
import { 얼린설계읽기 } from './authoring-design-ai.js';
import type { 원장 } from './authoring-ledger.js';
import { type 기준결정, tcId들 } from './authoring-ledger-check.js';
import { 케이스글들 } from './authoring-ledger-io.js';
import { tcId별글, 다시쓸남음사유, 원장판정, 케이스없음사유 } from './authoring-ledger-verdict.js';
import { 가림표케이스 } from './authoring-reverse.js';
import { 차수읽기 } from './authoring-rounds.js';
import type { 폰갈래 } from './authoring-run3-env.js';
import type { 칸재료 } from './authoring-slots.js';
import { 돌려보기읽기 } from './authoring-trials.js';
import { 영역올리기판정 } from './authoring-upload-design.js';
import { 산출물글상한, 산출물읽기 } from './authoring-upload-reverse.js';

/** 업로드 판정(설계막힘사유)이 막는 원장 줄. 알려진 누락 때문에 늘 1 이 나와 이 줄이 묻혔고, 20줄 자르기에 맨 끝 기법 줄이 안 보였다(#16830) */
const 업로드막는머리 = /^(?:설계 칸 빠짐|설계 형식 오류|커버리지|기법 어긋남):/;
export function 원장줄나누기(줄들: readonly string[]): { 막는: string[]; 나머지: string[] } {
  return { 막는: 줄들.filter((l) => 업로드막는머리.test(l)), 나머지: 줄들.filter((l) => !업로드막는머리.test(l)) };
}

/**
 * 업로드의 거절 자리(`손.끝내기(거절(…))`)를 하나씩 가른 표. 순서는 업로드 코드 순서다.
 * 업로드에 거절 자리가 늘거나 줄면 authoring-check-upload.test.ts 가 개수를 비교해 실패한다. 새 자리를 여기 더하고, 작성 AI 가 수정할 수 있으면 아래 업로드막힘사유들에도 더한다
 */
export const 업로드거절자리: readonly (readonly [사유: string, 빠른검사: string])[] = [
  ['케이스 밖 새 파일을 못 지움', '안 봄. 서버 파일 시스템 문제다'],
  ['화면 기록에 테스트 계정 비밀번호', '봄. 비밀번호 노출 점검이 자료 폴더의 screens 를 같이 본다'],
  ['바뀐 파일을 못 읽음(git status)', '안 봄. 서버 git 문제다'],
  ['테스트만 바뀐 것이 아님 · 바뀐 파일 없음', '봄. 업로드할 수 없는 tests 파일(cases-only.mjs 테스트만인가). docs 는 기준 목록이 tests 만이라 못 본다. 바뀐 파일 없음은 화면만 다 커버한 작성의 정상 끝이라 안 본다'],
  ['git add · commit 실패', '안 봄. 서버 git 문제다'],
  ['작성 AI 가 직접 한 커밋 · 커밋 뒤 테스트만 아님', '안 봄. 작성 AI 는 git 을 못 읽는다. 커밋 뒤 파일 규칙은 위 줄과 같은 판정이다'],
  ['파일 모양(링크 · 트리 밖)', '봄. 파일거부사유'],
  ['원장 대조용 케이스 목록을 못 읽음(git ls-files)', '안 봄. 서버 git 문제다'],
  ['케이스 0건 · 넘긴 케이스 남음', '봄. 케이스없음사유 · 다시쓸남음사유'],
  ['설계 칸 빠짐 · 설계 형식 오류 · 커버리지 · 기법 어긋남', '봄. 원장 대조 출력의 같은 머리 줄(원장줄나누기)'],
  ['영역 이름 · 영역 목록 상한', '봄. 영역올리기판정'],
  ['바뀐 파일 목록을 못 읽음(git diff)', '안 봄. 서버 git 문제다'],
  ['보류 스캔 실패 · 작성 AI 프로세스를 못 거둠', '안 봄. 서버가 케이스를 실행해 읽는 일이다. 스캔을 깨는 케이스 코드는 타입 검사 · 케이스 형식 검사가 본다'],
  ['받아들임 기준(깨짐 · 막힘이 많음 · 디바이스 실행 0건 · held 없이 안 돈 디바이스 케이스)', '봄. 받아들임거부사유. 테스트 수정 묶음은 PR 에서 뺄 케이스가 작성 AI 가 끝난 뒤 정해져 안 본다. held 는 케이스 글의 글자 값만 읽는다(업로드는 케이스를 실행해 읽는다). 디바이스 기준은 디바이스 차수 기록이 생긴 뒤에만 본다. 디바이스에서 실행하기 전에는 작성 중이라 늘 걸린다'],
  ['피그마 · Device VISION 토큰 섞임', '봄. 환경의 FIGMA_TOKEN · PLATFORM_APPIUM_TOKEN 을 바뀐 파일에서 찾는다. 서버가 작성 중에 따로 준 Device VISION 토큰과 PR 본문(결과 요약)은 못 본다'],
  ['차이 파일(out/diffs.json)이 링크 · 너무 큼', '봄. 산출물읽기'],
  ['케이스에 가림표가 남음', '봄. 가림표케이스'],
  ['업로드할 글에 테스트 계정 비밀번호', '봄. 비밀번호 노출 점검'],
  ['push 실패', '안 봄. 서버 · GitHub 문제다'],
  ['PR 을 못 만듦', '안 봄. 서버 · GitHub 문제다'],
];

/** 원장 사본(ledger.json) 가운데 업로드의 원장 판정 재료 — 에이전트가 기준결정을 그대로 실어 둔다(authoring-ledger-io 표준원장사본) */
interface 사본모양 {
  원장?: 원장;
  사람이뺌?: string[];
  다음요청?: string[];
  제거함?: string[];
  칸재료?: 칸재료 | null;
  쓰인프로시저?: string[];
  기준설계?: unknown;
  caseAreas?: 영역줄[];
  다시쓸?: { tcId: string; 번호들: string[] }[];
  다시쓸없음?: string[];
}

function 기준결정읽기(사본: 사본모양): 기준결정 {
  // 키가 없으면 기준 표를 못 읽은 작성이다 — 에이전트도 기준설계를 null 로 쥔다
  const 설계 = 사본.기준설계 == null ? null : 얼린설계읽기(사본.기준설계);
  return {
    사람이뺌: new Set(사본.사람이뺌 ?? []),
    다음요청: new Set(사본.다음요청 ?? []),
    제거함: new Set(사본.제거함 ?? []),
    칸재료: 사본.칸재료 ?? null,
    쓰인프로시저: 사본.쓰인프로시저 ?? [],
    기준설계: 설계 === null || 설계.오류.length > 0 ? null : 설계.설계,
    ...(사본.다시쓸 === undefined ? {} : { 다시쓸: 사본.다시쓸, 다시쓸없음: 사본.다시쓸없음 ?? [] }),
  };
}

/** 저장소 .gitignore 의 이름 줄(`test-results/` · `.DS_Store` 같은) — 업로드는 git status 라 이 이름이 든 경로를 안 본다 */
function 무시이름들(트리: string): Set<string> {
  const 글 = existsSync(join(트리, '.gitignore')) ? readFileSync(join(트리, '.gitignore'), 'utf8') : '';
  return new Set(
    글
      .split('\n')
      .map((l) => l.trim().replace(/\/$/, ''))
      .filter((l) => l !== '' && !l.startsWith('#') && !l.includes('/')),
  );
}

export interface 미리보기재료 {
  트리: string;
  /** 원장 사본 경로. `없음` 이면 원장 · 영역 판정을 건너뛴다 */
  원장사본: string;
  접두사: string;
  폴더: string;
  /** 기준 목록과 비교한 tests 의 바뀐 파일. null 이면(기준 목록 없음 · 못 읽음) 파일 판정을 건너뛴다 */
  바뀐: readonly string[] | null;
  /** 돌려 보기 기록 폴더(AUTHORING_GATE3_DIR). 없으면 받아들임 기준을 건너뛴다 */
  결과폴더: string | undefined;
  /** 테스트 수정 묶음(AUTHORING_TEST_FIX) — PR 에서 뺄 케이스를 몰라 받아들임 기준을 안 본다 */
  테스트수정: boolean;
  /** 디바이스를 쓰는 작성의 디바이스 종류(Device VISION 이 붙어 PLATFORM_APPIUM_URL · PLATFORM_APP 이 있다). null 이면 디바이스 기준을 안 본다 */
  디바이스: 폰갈래 | null;
  비밀번호들: readonly string[];
  피그마토큰: string | undefined;
  팜토큰: string | undefined;
}

/** 업로드가 거절할 사유(막힘)와, 재료를 못 읽어 못 본 것(못봄). 사유 문장은 업로드가 쓰는 함수가 만든 그대로다 */
export async function 업로드막힘사유들(재료: 미리보기재료): Promise<{ 막힘: string[]; 못봄: string[] }> {
  const { 트리, 원장사본, 접두사, 폴더 } = 재료;
  const 막힘: string[] = [];
  const 못봄: string[] = [];
  const 더 = (사유: string | null) => void (사유 === null ? undefined : 막힘.push(사유));
  // 업로드와 같이 링크는 따라가지 않는다 — 일반 파일만 읽는다
  const 읽기 = (f: string) => (모양보기(트리, f).종류 === '파일' ? readFileSync(join(트리, f), 'utf8') : '');
  const 표 = join('docs', 'cases', `${접두사}.md`);
  const 폴더자리 = join(트리, 'tests', 폴더);
  const 폴더파일 = existsSync(폴더자리) ? readdirSync(폴더자리, { recursive: true, encoding: 'utf8' }).map((p) => join('tests', 폴더, p)) : [];
  const 글들 = 케이스글들(폴더파일, 폴더, 읽기);

  if (원장사본 !== '없음' && existsSync(원장사본)) {
    let 사본: 사본모양 | null = null;
    try {
      사본 = JSON.parse(readFileSync(원장사본, 'utf8')) as 사본모양;
    } catch (e) {
      못봄.push(`원장 사본을 못 읽어 케이스 0건 · 넘긴 케이스 남음 · 영역 판정을 못 봤다 — ${e instanceof Error ? e.message : String(e)}`);
    }
    if (사본 !== null) {
      const 기준 = 기준결정읽기(사본);
      if (사본.원장 !== undefined) {
        const 얼린 = 읽기(join('docs', 'cases', `${접두사}.design.json`));
        const 판정 = 원장판정(사본.원장, 읽기(표), tcId들(글들), 기준, tcId별글(글들), 얼린 === '' ? null : 얼린);
        더(케이스없음사유(판정, 글들.length) ?? 다시쓸남음사유(판정));
      }
      // 영역 이름 파일(out/case-areas.json)은 원장 사본과 같은 자료 폴더에 있다
      더(영역올리기판정({ 영역번호: 기준.칸재료?.영역번호 === true, 트리, 서비스: 접두사, 자료: dirname(원장사본), 기존: 사본.caseAreas ?? [], 기준설계: 기준.기준설계 ?? null }).막힘);
    }
  }

  // 묶음은 PR 에서 뺄 케이스(업로드의 뺄케이스)가 작성 AI 가 끝난 뒤 정해진다. 빼지 않고 세면 업로드가 받을 묶음을 막는다
  if (재료.결과폴더 !== undefined && !재료.테스트수정) {
    const 시도 = 돌려보기읽기(재료.결과폴더, 트리);
    // 못 읽으면 돌려 보기 기준만 건너뛰고 디바이스 기준은 본다. 업로드와 같다
    if ('이유' in 시도) 못봄.push(`돌려 보기 기록을 못 읽어 받아들임 기준을 못 봤다 — ${시도.이유}`);
    const 보류 = 글들.flatMap(케이스문장들읽기).filter((c) => (c.held ?? '').trim() !== '').map((c) => c.tcId);
    // 자식 출력은 아직 없다. 결과 요약에 3번 돌려 보기 EXIT=0 이라 적었는데 돈 케이스가 0건인 거절은 요약을 쓴 뒤라 못 본다
    // 디바이스 기준은 그 종류의 차수 기록이 생긴 뒤에만 본다 — 디바이스에서 실행하기 전에 보면 작성 중인 케이스가 늘 걸려 마지막 검사가 매번 실패한다
    const 디바이스 = 재료.디바이스 !== null && 재료.바뀐 !== null && 차수읽기(재료.결과폴더, `gate3-${재료.디바이스 === '게임' ? 'game' : 'app'}`).length > 0 ? 디바이스실행셈(재료.결과폴더, 트리, 폴더, 재료.바뀐, 재료.디바이스) : null;
    더(받아들임거부사유('이유' in 시도 ? null : 시도, '', tcId들(글들), 세지않을보류(보류, 연차수(재료.결과폴더)), 디바이스));
  }

  if (재료.바뀐 !== null) {
    const 무시 = 무시이름들(트리);
    const 바뀐 = 재료.바뀐.filter((f) => !f.split('/').some((마디) => 무시.has(마디)));
    if (바뀐.length > 0) {
      // 업로드는 판정 스크립트를 실행 중에 고정해 쓴다 — 빠른 검사는 트리의 같은 스크립트를 읽는다. JS 라 타입 없이 가져온다
      const 규칙 = (await import(pathToFileURL(join(import.meta.dirname, '..', '.claude', 'scripts', 'cases-only.mjs')).href)) as { 테스트만인가: (파일들: string[]) => boolean };
      더(푸시거부사유(규칙.테스트만인가([...바뀐]), [...바뀐]));
      더(파일거부사유([...new Set([...바뀐, 표])].map((f) => 모양보기(트리, f)), realpathSync(트리)));
      if (재료.비밀번호들.length > 0) 더(가림표케이스(바뀐.map((f) => ({ 경로: f, 글: 읽기(f) }))));
      const 업로드글 = [...바뀐, 표].map(읽기);
      const 섞인것 = 비밀섞였나(업로드글, 재료.피그마토큰) ? '피그마 토큰' : 비밀섞였나(업로드글, 재료.팜토큰) ? 'Device VISION 토큰' : null;
      if (섞인것 !== null) 막힘.push(`올릴 파일이나 PR 본문에 ${섞인것}이 들어 있다 — 올리지 않는다`);
    }
  }

  // 업로드는 테스트 계정 비밀번호가 있을 때만 차이 파일을 읽는다
  if (재료.비밀번호들.length > 0 && 원장사본 !== '없음') {
    const 차이 = 산출물읽기({ 자료: dirname(원장사본) }, 'diffs.json', 산출물글상한);
    if ('사유' in 차이) 막힘.push(차이.사유);
  }
  return { 막힘, 못봄 };
}
