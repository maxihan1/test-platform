// 빠른 검사 `마지막` 모드의 케이스 코드 품질 검사 — 이번 작성이 바꾼 파일을 읽어 구조 · 냄새 검사를 돌리고 결과 줄로 묶는다 (도메인/작성 §3.6 「프로시저 짜기」 · AIM-F4-01)
// 순수 검사는 authoring-check-proc.ts · -smell.ts · -smell-kind.ts 에 있고 여기는 파일 읽기 · 종류 가르기 · 막음 / 경고 정하기만 한다

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 기준글이름 } from './authoring-base-list.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 웹자료환경 } from './authoring-check-web-prep.js';
import { API자료환경 } from './authoring-check-api-prep.js';
import { 가이드경로, 가이드빠짐, 겹친이름, 남은draft, 목록안봄 } from './authoring-check-helpers.js';
import { type 파일글, 구조검사 } from './authoring-check-proc.js';
import { 박은것, 키목록새자리, 품질경고, 환경계정아이디들 } from './authoring-check-smell.js';
import { type 서비스종류, 종류냄새 } from './authoring-check-smell-kind.js';

export interface 품질결과 {
  이름: string;
  ok: boolean;
  줄들: string[];
  머리?: string;
  경고?: boolean;
}

/**
 * 작성 에이전트가 자식에게 넘기는 종류별 자료 폴더 환경값(authoring-run.ts 환경) — 아래 `서비스종류읽기` 와 빠른 검사들이 이것으로 종류와 자료 폴더를 안다
 * - API: 도우미 목록 표시 · 원문 · 가이드로 admin · 도우미 경로를 본다. API 문서 칸 없이 오는 표준 기획서 반영도 받는다 (도메인/API §3.8 "작성" · PRP-F5-01)
 * - 앱: 앱 보류의 해 본 기록(app-try)을 본다. 게임은 종류가 APP 이어도 앱 환경값을 안 받는다 (§3.6 "★ 앱 배우기")
 * - 웹: 도우미 목록 표시 · 애플리케이션 지도 · 표본 실행 기록으로 웹 준비 도우미를 본다 (§3.6 팬아웃 · PRP-F4-01)
 * - 게임: 게임 지도(game-map.txt · game-elements.json)로 케이스 요소를 본다 (도메인/게임 §3.10 "작성 — 한 바퀴" 4)
 */
export function 자료폴더환경(설정: { 종류?: string; 게임?: boolean }, 자료: string): Record<string, string> {
  if (설정.게임 === true) return { [게임자료환경]: 자료 };
  if (설정.종류 === 'API') return { [API자료환경]: 자료 };
  if (설정.종류 === 'APP') return { [앱자료환경]: 자료 };
  if (설정.종류 === 'SCREEN') return { [웹자료환경]: 자료 };
  return {};
}

/** 에이전트가 넘긴 환경으로 서비스 종류를 안다 — 게임 · 앱은 자료 폴더, API 는 인증 목록. 아무것도 없으면 웹이다 */
export function 서비스종류읽기(env: NodeJS.ProcessEnv): 서비스종류 {
  if (env[게임자료환경]) return '게임';
  if (env[앱자료환경]) return '앱';
  if (env[API자료환경]) return 'API';
  return (env.PLATFORM_API_AUTHS ?? '').trim() !== '' ? 'API' : '웹';
}

/**
 * 기준 글을 에이전트가 기준 목록 옆에 둔 기준 글 파일에서 읽는다. 목록에 없는 파일은 새 파일이라 뺀다.
 * 작성 트리에는 .git 이 없어 git 으로는 못 읽는다(authoring-base-list.ts 기준글묶기). 하나라도 못 읽으면 이유를 돌려주고 부르는 쪽이 경고 머리에 싣는다
 */
export function 기준글읽기(기준목록: string | undefined, 경로들: readonly string[]): Map<string, string> | { 까닭: string } {
  if (기준목록 === undefined || 기준목록 === '') return { 까닭: '기준 목록 파일이 없다' };
  let 목록글: string;
  try {
    목록글 = readFileSync(기준목록, 'utf8');
  } catch (e) {
    return { 까닭: `기준 목록을 못 읽었다: ${e instanceof Error ? e.message : String(e)}` };
  }
  const 목록경로 = new Set(목록글.split('\0').map((항목) => 항목.slice(항목.indexOf('\t') + 1)));
  const 볼 = 경로들.filter((p) => 목록경로.has(p));
  if (볼.length === 0) return new Map();
  let 묶음: Record<string, string | undefined>;
  try {
    묶음 = JSON.parse(readFileSync(join(dirname(기준목록), 기준글이름), 'utf8')) as Record<string, string | undefined>;
  } catch (e) {
    return { 까닭: `기준 글 파일을 못 읽었다: ${e instanceof Error ? e.message : String(e)}` };
  }
  const 글들 = new Map<string, string>();
  for (const 경로 of 볼) {
    const 글 = 묶음[경로];
    if (typeof 글 !== 'string') return { 까닭: `기준 글 파일에 ${경로}이 없다` };
    글들.set(경로, 글);
  }
  return 글들;
}

const 폴더파일들 = (트리: string, 폴더: string): string[] =>
  existsSync(join(트리, 'tests', 폴더)) ? readdirSync(join(트리, 'tests', 폴더), { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.ts')).map((p) => join('tests', 폴더, p)) : [];

/**
 * 바뀐 파일(저장소 기준 경로 목록 · 못 읽었으면 까닭 · 목록 없음은 null)로 품질 결과를 만든다.
 * 못 읽으면 폴더 전체를 보되 막지 않고 경고로만 낸다 — 앞 작성의 파일이 이 검사 전에 쓴 것이라 이번 요청 밖이다
 */
export function 품질검사들(트리: string, 폴더: string, 바뀐: string[] | { 까닭: string } | null, env: NodeJS.ProcessEnv): 품질결과[] {
  const 전체 = 폴더파일들(트리, 폴더);
  const 읽음 = (p: string): 파일글 => ({ 경로: p, 글: readFileSync(join(트리, p), 'utf8') });
  const 폴더글들 = 전체.map(읽음);
  const 좁힘 = 바뀐 !== null && !('까닭' in 바뀐);
  const 볼 = 좁힘 ? new Set(바뀐.filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.ts'))) : new Set(전체);
  const 바뀐글들 = 폴더글들.filter((f) => 볼.has(f.경로));
  const 못좁힘 = 좁힘 ? undefined : `바뀐 파일을 못 읽어 폴더 전체를 봤다${바뀐 === null ? '' : ` — ${바뀐.까닭}`}`;

  // 기준 글은 바뀐 파일만 읽는다. 못 읽으면 늘어난 수를 못 가려 지금 수 전체를 경고로 센다
  const 읽은기준 = 기준글읽기(env.AUTHORING_BASE_LIST, [...볼]);
  const 기준 = 읽은기준 instanceof Map ? 읽은기준 : null;
  // 누가 쓴 반복인지 가릴 수 있을 때만 막는다. 기준이나 변경 목록을 못 읽으면 품질 경고에서 센다
  const 키목록막음 = 기준 !== null && 못좁힘 === undefined;
  const 구조 = 구조검사(바뀐글들);
  const 가이드 = 가이드경로(폴더);
  const 막는것: [string, string[]][] = [
    ['시작 상태 확인', 구조.시작상태],
    ['정리 없는 프로시저', 구조.정리없음],
    ['케이스 사이 변수', 구조.케이스사이],
    ['박아 넣은 계정 · 기기 주소', 박은것(바뀐글들, 환경계정아이디들(env))],
    ['화면 확인 없이 키 목록 누르기', 키목록막음 ? 키목록새자리(바뀐글들, 기준) : []],
    ['도우미 목록을 안 보고 도우미 손봄', 목록안봄(바뀐글들, env[게임자료환경] || env[앱자료환경] || env[웹자료환경] || env[API자료환경], 폴더)],
    ['남은 draft 도우미', 남은draft(바뀐글들)],
    ['도우미 가이드 빠짐', 가이드빠짐(바뀐글들, 폴더글들, existsSync(join(트리, 가이드)) ? readFileSync(join(트리, 가이드), 'utf8') : null, 가이드, 좁힘 && 바뀐.includes(가이드))],
  ];
  const 결과들: 품질결과[] = 막는것
    .filter(([, 줄들]) => 줄들.length > 0)
    .map(([이름, 줄들]) => ({ 이름, ok: 못좁힘 !== undefined, 경고: 못좁힘 !== undefined, 줄들, 머리: 못좁힘 }));

  // 「처음 값으로 돌아온다」처럼 정상인 비교도 같은 형태라 막지 않고 짚기만 한다 — 사람이 둘 다 빈 값일 수 있나 본다
  if (구조.양쪽읽음.length > 0) 결과들.push({ 이름: '양쪽 다 읽은 값', ok: true, 경고: true, 줄들: 구조.양쪽읽음, 머리: 못좁힘 });

  const 종류 = 서비스종류읽기(env);
  const 경고줄 = [...품질경고(바뀐글들, 폴더글들, 기준, 종류 === '게임', 키목록막음), ...종류냄새(종류, 바뀐글들, 폴더글들), ...겹친이름(바뀐글들, 폴더글들, 기준)];
  if (경고줄.length > 0) 결과들.push({ 이름: '품질 경고', ok: true, 경고: true, 줄들: 경고줄, 머리: [못좁힘, 읽은기준 instanceof Map ? undefined : `기준 글을 못 읽어 오류 삼키기 · 누르기 반복은 지금 수 전체를 센다 — ${읽은기준.까닭}`].filter((x) => x !== undefined).join(' · ') || undefined });
  return 결과들;
}
