// 작성 에이전트가 집은 요청의 자료(파일·피그마)를 어떻게 다룰지 정하는 순수 함수들 (도메인/작성 §7 「자료」)

import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// 엑셀은 node 로 따로 띄운다 — 자식은 작업 폴더에서 뜨므로 tsx 를 이름이 아니라 이 저장소의 주소로 건다.
// ponytail: exceljs 는 책을 통째로 메모리에 푼다 — 압축 폭탄이 공용 author 컨테이너를 못 잡아먹게 힙을 1GB 로 막는다. 넘는 표가 오면 줄 단위 읽기(WorkbookReader)로
const 엑셀바꾸기 = [
  '--max-old-space-size=1024',
  '--import',
  pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href,
  fileURLToPath(new URL('./authoring-xlsx.ts', import.meta.url)),
];

/** 집기·상세 응답의 자료 한 건 중 맥이 쓰는 칸만 */
export interface 자료 {
  id: number;
  position: number;
  kind: 'FILE' | 'FIGMA' | 'API_DOC';
  name: string;
  figmaUrl: string | null;
  /** 사람 입력인지 에이전트 산출물인지 (§3.6 「★ 역방향」). 없으면 입력이다 — 옛 서버 응답 */
  role?: 'INPUT' | 'MARKED' | 'REVERSE_SPEC';
}

/**
 * 사람이 넣은 입력만 남긴다. 재실행은 원본 요청의 자료를 다시 읽는데, 원본이 역방향이었으면 거기에
 * 표시 사본·역기획서가 같이 붙어 있다 — 섞으면 에이전트 산출물을 기획서로 읽는다.
 * (서버가 역방향 원본의 재실행을 409 로 막지만 에이전트는 서버를 믿지 않는다)
 */
export function 입력만(자료들: 자료[]): 자료[] {
  // API 문서 버전은 받을 파일이 아니다 — 판 원문은 집기 응답의 apiDoc 으로 따로 온다 (도메인/API §3.8 「작성」)
  return 자료들.filter((자) => (자.role ?? 'INPUT') === 'INPUT' && 자.kind !== 'API_DOC');
}

/** 자료 하나를 자식에게 넘기기까지 할 일. 파일은 받아서(필요하면 바꿔서) 경로로, 피그마는 주소로 */
export type 읽을자료 =
  | {
      kind: 'FILE';
      id: number;
      /** 사람이 준 이름. 프롬프트에만 싣는다 — 디스크에는 안 쓴다 */
      name: string;
      받을자리: string;
      /** 글자로 바꾸는 명령. 바꿀 필요가 없으면 `null` */
      변환: { 명령: string; 인자: string[] } | null;
      읽을자리: string;
      /** 워드에서 찾은 빈칸 의심 자리 수. 받아 변환한 뒤에 단다 — 목록은 `빈칸목록이름` 파일이다 */
      빈칸?: number;
    }
  | { kind: 'FIGMA'; id: number; 주소: string };

/**
 * 자료마다 할 일을 자리 순서대로 정한다.
 *
 * **디스크 이름은 자료 번호다.** 사람이 준 이름으로 쓰면 `../` 같은 이름이 폴더 밖에 쓴다 —
 * 서버가 이미 막지만 맥은 서버를 믿지 않는다. 확장자만 이름에서 가져온다.
 *
 * doc·docx 는 claude 의 Read 가 못 연다. 맥은 기본 도구 `textutil`, 서버(리눅스)는 이미지에 넣은 `pandoc` 으로
 * 글자만 뽑는다 (2026-09-23 게이트 1). pandoc 은 옛 `.doc` 을 못 읽는다 — `못읽는자료` 가 미리 말한다.
 * xlsx 는 맥 · 서버 모두 `authoring-xlsx.ts` 가 시트마다 CSV 글로 바꾼다. csv 는 그대로 읽는다 (도메인/게임 §3.10 결정 3).
 */
export function 자료계획(자료들: 자료[], 폴더: string, 플랫폼: string = process.platform): 읽을자료[] {
  return [...자료들]
    .sort((a, b) => a.position - b.position)
    .map((자): 읽을자료 => {
      if (자.kind === 'FIGMA') return { kind: 'FIGMA', id: 자.id, 주소: 자.figmaUrl ?? 자.name };
      const 확장자 = extname(자.name).toLowerCase();
      const 받을자리 = join(폴더, `${String(자.id)}${확장자}`);
      if (확장자 === '.doc' || 확장자 === '.docx') {
        const 읽을자리 = join(폴더, `${String(자.id)}.txt`);
        return {
          kind: 'FILE',
          id: 자.id,
          name: 자.name,
          받을자리,
          변환:
            플랫폼 === 'darwin'
              ? { 명령: 'textutil', 인자: ['-convert', 'txt', '-output', 읽을자리, 받을자리] }
              // 줄을 안 꺾는다 — 역방향 표시가 자식이 베낀 문장을 원본에서 찾는다 (2026-09-26 계획 검토)
              : { 명령: 'pandoc', 인자: ['-t', 'plain', '--wrap=none', '-o', 읽을자리, 받을자리] },
          읽을자리,
        };
      }
      if (확장자 === '.xlsx') {
        const 읽을자리 = join(폴더, `${String(자.id)}.txt`);
        return { kind: 'FILE', id: 자.id, name: 자.name, 받을자리, 변환: { 명령: process.execPath, 인자: [...엑셀바꾸기, 받을자리, 읽을자리] }, 읽을자리 };
      }
      return { kind: 'FILE', id: 자.id, name: 자.name, 받을자리, 변환: null, 읽을자리: 받을자리 };
    });
}

/** 워드 자료의 빈칸 의심 목록 파일 이름 — 글자본(`<번호>.txt`) 옆에 둔다 (도메인/작성-기획서 §3.6 "빈칸 문장") */
export const 빈칸목록이름 = (번호: number): string => `${String(번호)}.blanks.json`;

/** 이 기계가 글자로 못 바꾸는 자료가 있으면 사유. 서버의 pandoc 은 옛 `.doc` 을 못 읽는다 */
export function 못읽는자료(계획: 읽을자료[], 플랫폼: string = process.platform): string | null {
  if (플랫폼 === 'darwin') return null;
  const 옛것 = 계획.filter((c) => c.kind === 'FILE' && extname(c.받을자리) === '.doc');
  if (옛것.length === 0) return null;
  const 이름들 = 옛것.map((c) => (c.kind === 'FILE' ? `「${c.name}」` : '')).join(' · ');
  return `${이름들} 은 옛 워드(.doc)라 서버가 못 읽는다. .docx 나 PDF 로 저장해 다시 올려라.`;
}

/**
 * 글자로 바꾼 뒤 지울 원본 자리. 역방향은 가린 글자본만 남긴다 — 원본 워드가 옆에 있으면 자식이 풀어 비밀번호를 본다 (2026-09-29 계획 검토).
 * 표시 사본은 서버에서 원본을 다시 받으므로 여기서 지워도 된다
 */
export function 지울원본(계획: 읽을자료[]): string[] {
  return 계획.flatMap((c) => (c.kind === 'FILE' && c.변환 !== null ? [c.받을자리] : []));
}

/** 트리에서 가릴 파일 — 앞 실행이 바꾼 것 중 케이스 · 요구사항 표만. 이미 커밋된 파일을 다시 쓰면 PR 에 관계없는 수정이 섞인다 (2026-09-29 검사) */
export function 가릴트리파일(바뀐: string[]): string[] {
  return 바뀐.filter((f) => !f.split('/').includes('..') && (f.startsWith('tests/') || f.startsWith('docs/cases/')));
}

/** 글자 파일인가 — NUL 이 없으면 글자로 보고 가려 다시 쓴다. 그림·PDF 는 건드리지 않는다 */
export function 글자인가(바이트: Uint8Array): boolean {
  return !바이트.subarray(0, 8000).includes(0);
}

/** 자료를 읽을 행 번호. 재실행 행은 자기 자료가 없고 원본의 자료를 다시 읽는다 (도메인/작성 §7) */
export function 자료출처(것: { id: number; kind: string; sourceId?: number | null }): number {
  return 것.kind === 'RERUN' && typeof 것.sourceId === 'number' ? 것.sourceId : 것.id;
}

/** 화면만 요청인가 — 대상 서버가 있고 입력 자료가 0 이다. 시작 주소는 안 본다(없으면 대상 서버 주소에서 시작한다 · PRD-F6-03) */
export function 화면만인가(것: { target?: unknown }, 자료들: readonly 자료[]): boolean {
  return 것.target !== undefined && 자료들.length === 0;
}

/**
 * claude 를 불러도 되나. 막으면 사유를, 아니면 `null`.
 *
 * **빈 입력에 구독 한도를 쓰지 않는다.** 병합 뒤 옛 에이전트나 서버 실수로 자료 없는 행이 오면
 * 빈 기획서로 claude 가 돈다. 피그마 토큰이 없으면 자식이 피그마를 못 읽고 한도만 태운 뒤 멈춘다.
 * 옛 행(자료 0, 본문 있음)은 본문으로 돈다.
 */
export function 돌릴수있나(
  입력: { specText?: string | null; figmaToken?: string; 화면만?: boolean; api?: boolean; 펀QA?: boolean },
  자료들: 자료[],
): string | null {
  // 화면만(대조 + 시작 주소)은 기획서 없이 그 화면을 훑는다 — 자료 0 이 정상이다 (§7 submit). API 애플리케이션은 판만으로 돈다.
  // fun QA 는 자료를 안 받고 게임 지도와 시뮬 입력으로 돈다 — 시작 검사는 따로 한다(authoring-funqa 펀QA시작막힘 · 도메인/게임-플레이 "fun QA 작성")
  if (자료들.length === 0 && !입력.specText && 입력.화면만 !== true && 입력.api !== true && 입력.펀QA !== true) {
    return '자료도 기획서 본문도 없다. 돌릴 것이 없어 claude 를 부르지 않았다.';
  }
  if (자료들.some((자) => 자.kind === 'FIGMA') && !입력.figmaToken) {
    return '피그마 자료가 있는데 피그마 토큰이 없다. 설정 화면에 피그마 토큰을 넣어라.';
  }
  return null;
}

/** 설정 파일에서 권한 부분만 */
export interface 권한설정 {
  permissions?: { allow?: string[]; defaultMode?: string };
}

/**
 * 자식이 셸을 통째로 쓸 수 있나.
 *
 * `--permission-mode acceptEdits` 는 쓰기만 풀고 셸은 안 푼다 (docs/SETUP.md §8 「전제 둘」).
 * 셸이 막혀 있으면 피그마도 못 읽고 관문도 못 돈다 — **한도를 다 쓰고 나서야** 드러난다.
 * `defaultMode` 는 안 본다 — 자식을 `--permission-mode` 로 띄우므로 덮인다.
 * `Bash(npx:*)` 같은 부분 허용도 안 받는다 — 자식은 npm·npx·playwright 를 쓴다(git·gh 는 맥이 한다).
 * **CLI 가 자식 자리에서 실제로 읽는 것만 센다** — `~/.claude/settings.json`(사용자)과 작업방에 checkout 되는
 * 추적 파일 `.claude/settings.json`(프로젝트). local 둘은 안 센다 — 사용자 local 은 CLI 가 안 읽고,
 * 프로젝트 local 은 추적되지 않아 맥이 새로 연 작업방에 없다.
 */
export function 셸허용됐나(설정들: { 어디: string; 값: 권한설정 }[]): boolean {
  return 설정들.some(
    ({ 어디, 값 }) =>
      (어디 === '사용자' || 어디 === '프로젝트') &&
      (값.permissions?.allow ?? []).some((규칙) => 규칙 === 'Bash' || 규칙 === 'Bash(*)'),
  );
}

/** 프롬프트에 싣는 자료 목록. 토큰은 절대 안 싣는다 — 자식 환경에만 있다 */
export function 자료목록글(계획: 읽을자료[]): string[] {
  // 자료 번호 — 역방향 차이 파일이 「어느 자료의 차이인지」를 이 번호로 적는다(`asset`)
  const 파일들 = 계획.flatMap((c) =>
    c.kind === 'FILE'
      ? [`- ${c.읽을자리}  (원래 이름: ${c.name}) (자료 번호 ${String(c.id)})${(c.빈칸 ?? 0) > 0 ? ` (빈칸 의심 ${String(c.빈칸)}곳 — 목록 ${join(dirname(c.읽을자리), 빈칸목록이름(c.id))})` : ''}`]
      : [],
  );
  const 피그마들 = 계획.flatMap((c) => (c.kind === 'FIGMA' ? [`- ${c.주소}  (자료 번호 ${String(c.id)})`] : []));
  return [
    '--- 자료 목록 ---',
    '자료 여럿을 요구사항 표 하나로 합쳐라. 읽는 법은 tpx-cases 스킬의 「입력은 자료 목록이다」를 따라라.',
    ...(파일들.length > 0 ? ['', '파일 (Read 로 연다):', ...파일들] : []),
    ...(피그마들.length > 0
      ? ['', '피그마 (토큰은 환경변수 FIGMA_TOKEN 에 이미 있다):', ...피그마들]
      : []),
  ];
}
