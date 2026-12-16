// 게임 애플리케이션 작성의 앞뒤 — 자식 앞에 창 기록 저장본 · 게임 지도를 받아 두고, 자식 뒤에 훑은 창 · 게임 지도 요소를 올린다 (도메인/게임 §3.10 「창 훑기」 · 「게임에만 있는 지도 넷」 · §7)
// 에이전트는 서버에서 root 로 돈다 — 자식이 쓴 파일은 링크 · 큰 파일을 따라가지 않고 읽는다(authoring-screens-keep-io 와 같은 손)
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { 지도열쇠들, 케이스요소들 } from './authoring-check-game.js';
import { 덮은틀읽기, 덮음인가 } from './authoring-crawl-rules.js';
import { type 저장한창, type 창, 구역꼴, 목록지문, 창목록 } from './authoring-game-crawl.js';
import { 빈창인가 } from './authoring-game-key.js';
import { 부른다 } from './authoring-io.js';
import { 계정섞였나, 덮은파일이름 } from './authoring-reverse.js';
import { type 상태, 상태인가 } from './authoring-screens-keep.js';
import { type 화면통로, 새로쓰기, 안전히읽기, 폴더인가 } from './authoring-screens-keep-io.js';

/** 자료 폴더 안 자리 — 자식 지침(tpx-author references/game.md)과 프롬프트 절이 같은 이름을 쓴다 */
export const 게임자리 = {
  저장본: 'game-kept', 훑기: 'game-crawl', 지도: 'game-map.txt', 요소: 'game-elements.json', 맵: 'game-route.txt',
  // 탐색 플레이 — 목표와 결과 · 이번 작성이 적은 맵 행(PUT game-route 본문) · 체크포인트를 지난 표시(결과 줄) (도메인/게임 §3.10 「탐색 플레이 · 조작 맵」)
  탐색: 'game-explore.json', 새맵행: 'game-route.json', 탐색지남: 'game-explore.done',
  // 게임 배우기 — 아직 안 올린 배운 줄(PUT game-elements 본문) · 게임 안 글(한 줄에 한 문장) · 쓴 시간과 끝낸 표시(에이전트가 쓴다) · 정리하라는 알림 · 시험감 · 시험 답 (도메인/게임 §3.10 「게임 배우기」)
  배운글: 'game-learned.json', 게임글: 'game-guide.txt', 학습: 'game-learn.json', 학습알림: 'game-learn.wrap', 시험감: 'game-exam.json', 시험답: 'game-exam-answer.json',
  // 조작 도우미를 부를 때마다의 기록 (authoring-game-play) · 올린 계획(TRIAL) 줄 — 서버 지도에 안 올리고 작업 폴더에 둔다(게임 파일 이어 받기가 넘긴다 · AIM-F6-01)
  조작기록: 'game-play', 계획폴더: 'game-trials', 계획글: 'game-trials/trials.json',
  // 멈춰 가며 하기 — 함수가 끝나 게임을 멈춘 표시(다음에 부를 때 풀 배율) (authoring-game-freeze)
  멈춤: 'game-freeze.json',
  // 학습 세션(시험 아님)이 도는 동안만 있는 표시 — 조작 도우미가 앞 판의 새로 나온 것을 지도에 적기 전에는 다음 판을 안 돌린다 (authoring-learn · -game-play-spawns)
  배우는중: 'game-learning.now',
  // 해 볼 때마다 지도가 늘었나 센 것(조작 도우미가 쓴다) · 다섯 번 안 늘어 배우기를 끝내라는 표시(에이전트가 읽는다) (authoring-learn-retro)
  늚: 'game-learn-grow.json', 그만: 'game-learn.done',
  // 학습을 마치고(건너뛰었어도) 케이스를 쓰는 세션으로 넘어간 때 — 게임 규칙 보류가 대는 판 기록이 이 뒤 것이어야 한다 (authoring-learn · -check-game-held)
  케이스시작: 'game-cases.start',
  // 배운 줄 → 요구 번호 표(자식이 쓴다) · 지금 빌드 이름(에이전트가 쓴다) · 이긴 판 기록(authoring-game-wins) (도메인/게임 §3.10 「배운 것을 PRD · 테스트로」)
  옮김: 'game-prd.json', 빌드: 'game-build.txt', 이긴판: 'game-wins.json',
  // 빌드 zip 에서 꺼낸 게임 데이터 · 데이터 묶음 칸 이름 · 어느 빌드에서 꺼냈나(authoring-game-build-data). 전략 계산 · 칸 이름 읽기용이고 지도에는 적지 않는다
  빌드데이터: 'game-build-data.json', 종류표: 'game-types.txt', 빌드열쇠: 'game-build-data.key',
  // 같은 빌드의 장면마다 켜진 충돌체(위에서 본 모양 · 층) — 심기 지도를 물을 때 어디가 막혔을지 고르는 단서다. 못 심는 곳은 게임에 물어 정한다(authoring-game-plant-ask --맵 · 2026-11-29 사용자 「빌드 데이터가 아니라 cli 로 확인한 데이터!!」)
  장면충돌체: 'game-scene-colliders.json',
  // 같은 빌드의 게임 dll 을 이름을 풀어 쓴 IL 글(`<dll>.txt`) — fun QA 엔진 설계 세션이 게임 규칙을 읽는 근거다. dll 은 남기지 않는다(authoring-game-code.py · 도메인/게임-플레이 "게임 규칙 배우기" 1)
  게임코드: 'game-code',
  // 정보 모으기가 웨이브를 넘긴 뒤 같은 판에서 부른 조작 도우미 기록에 치트 표시를 달게 하는 표시 파일 — 장면 이름 · 때 (authoring-game-cheat-mark)
  치트표시: 'game-cheat.json',
  // 판 도중 처음 나온 종류마다 펼쳐 읽은 값 파일 `game-props/<종류>.json`(출처 실행 중) — authoring-game-bundles
  값파일: 'game-props',
} as const;

const 기록상한 = 200_000;
// 서버 game-elements 본문 상한(prd 통로와 같은 4MiB)보다 작게 — 넘으면 서버가 413 으로 돌려보낸다
export const 요소상한 = 4_000_000;
// 배운 것이 쌓인 지도 글은 요소 파일보다 크다 — 모자라면 못 읽은 것이 빈 지도로 보인다
export const 지도상한 = 20_000_000;

/** 서버 화면 기록 가운데 게임 창(`game:`)만 — 웹 저장본(받은저장본)은 기록 첫 줄이 http 주소인 것만 받아 게임 창을 버린다 */
function 받은창들(몸: unknown): (저장한창 & { 글: string; 훑은때: string })[] {
  const 행들 = (몸 as { screens?: unknown } | null)?.screens;
  return (Array.isArray(행들) ? (행들 as Record<string, unknown>[]) : []).flatMap((x) =>
    상태인가(x?.state) && typeof x.url === 'string' && x.url.startsWith('game:') && typeof x.structFp === 'string' &&
    typeof x.textFp === 'string' && typeof x.crawledAt === 'string' && typeof x.record === 'string'
      ? [{ 상태: x.state, 키: x.url, 지문: x.structFp, 글자지문: x.textFp, 훑은날: x.crawledAt.slice(0, 10), 훑은때: x.crawledAt, 글: x.record }]
      : [],
  );
}

const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** 지도 · 맵 글 하나를 받아 자료 폴더에 쓴다 — 못 받으면 까닭(작성은 간다) */
export async function 글받기(통로: 화면통로, 자료: string, 길: 'game-map' | 'game-route', 자리: string): Promise<string | null> {
  try {
    const 답 = await 부른다(통로.주소기지, 통로.토큰, `/authoring/requests/${통로.번호}/${길}`);
    const 글 = (답.몸 as { text?: unknown } | null)?.text;
    if (답.status !== 200 || typeof 글 !== 'string') return `서버 ${답.status}`;
    새로쓰기(join(자료, 자리), 글);
    return null;
  } catch (e) {
    return 까닭(e);
  }
}

/**
 * 자식을 띄우기 전 — 창 기록 저장본(그 게임의 앱 줄)을 `game-kept/` 로, 게임 지도 글을 `game-map.txt` 로, 조작 맵 글을 `game-route.txt` 로 받는다.
 * 못 받아도 작성은 간다(창을 전부 다시 정리할 뿐 · 지도 · 맵이 빌 뿐). 앞 실행이 남긴 것은 먼저 지운다 — 이어받은 폴더에 낡은 지도가 보이면 안 된다
 */
export async function 게임준비(통로: 화면통로, 자료: string): Promise<void> {
  const 저장본 = join(자료, 게임자리.저장본);
  rmSync(저장본, { force: true, recursive: true });
  rmSync(join(자료, 게임자리.지도), { force: true });
  rmSync(join(자료, 게임자리.맵), { force: true });
  const 못받음 = (무엇: string, 왜: string) => console.error(`[작성] ${통로.번호}번 — ${무엇}을 못 받았다(작성은 간다): ${왜}`);
  try {
    const 답 = await 부른다(통로.주소기지, 통로.토큰, `/authoring/requests/${통로.번호}/screens`);
    if (답.status !== 200) 못받음('창 기록 저장본', `서버 ${답.status}`);
    const 창들 = 답.status === 200 ? 받은창들(답.몸) : [];
    if (창들.length > 0) {
      mkdirSync(저장본, { mode: 0o755 });
      const 목록 = 창들.map(({ 글, 훑은때: _때, ...c }, i) => {
        const 기록 = `${String(i + 1).padStart(3, '0')}.yml`;
        새로쓰기(join(저장본, 기록), 글);
        return { ...c, 기록 };
      });
      새로쓰기(join(저장본, 'index.json'), JSON.stringify(목록));
    }
  } catch (e) {
    못받음('창 기록 저장본', 까닭(e));
  }
  // 조작 맵은 경로 검색 명령이 읽는다 — 못 받으면 맵이 빈 것과 같아 목표를 전부 폰에서 해 본다 (도메인/게임 §3.10 「탐색 플레이 · 조작 맵」)
  for (const [길, 무엇, 자리] of [['game-map', '게임 지도', 게임자리.지도], ['game-route', '조작 맵', 게임자리.맵]] as const) {
    const 왜 = await 글받기(통로, 자료, 길, 자리);
    if (왜 !== null) 못받음(무엇, 왜);
  }
}

/** 올리기 전 — 훑은 창과 게임 지도 요소를 올리고 PR 본문 머리 줄을 돌려준다. 어느 쪽이 실패해도 작성은 간다(줄에 적는다) */
export async function 게임올리기(통로: 화면통로, 자료: string, 비밀: readonly string[], 지금 = new Date()): Promise<string[]> {
  return [await 창올리기(통로, 자료, 비밀, 지금), await 요소올리기(통로, 자료, 비밀)];
}

const 안다룬상한 = 20;

/**
 * PR 본문 머리 줄 — 게임 지도 열쇠(지난 지도 + 이번에 쓴 요소 − 지운 요소) 가운데 케이스 폴더의 어느 케이스 elements 에도 없는 것. 배운 줄은 안 센다 (도메인/게임 §3.10 「작성 — 한 바퀴」 6).
 * 자식이 쓴 파일이라 링크 · 큰 파일은 안 읽는다. 케이스는 스캐너처럼 하위 폴더까지 센다. 지도가 비면 줄이 없다(빈 목록).
 * 공개 저장소의 PR 이라 열쇠에 계정 비밀번호가 섞였으면 열쇠를 적지 않는다. 못 세도 던지지 않는다 — 머리 줄 하나로 PR 을 잃지 않게
 */
export function 안다룬요소줄(자료: string, 케이스폴더: string, 비밀: readonly string[]): string[] {
  try {
    const { 열쇠 } = 지도열쇠들(안전히읽기(자료, 게임자리.지도, 지도상한), 안전히읽기(자료, 게임자리.요소, 요소상한));
    if (열쇠.size === 0) return [];
    const 케이스들 = 폴더인가(케이스폴더) ? readdirSync(케이스폴더, { recursive: true, encoding: 'utf8' }).filter((p) => p.endsWith('.spec.ts')) : [];
    const 다룬 = new Set(케이스들.flatMap((p) => 케이스요소들(안전히읽기(join(케이스폴더, dirname(p)), basename(p), 기록상한 * 5) ?? '')));
    const 남은 = [...열쇠].filter((k) => !다룬.has(k)).sort();
    if (남은.length === 0) return [`게임 지도: 요소 ${열쇠.size}개를 모두 케이스가 다룸`];
    if (계정섞였나(남은, 비밀)) return [`게임 지도: 아직 안 다룬 요소 ${남은.length}개 / ${열쇠.size}개 — 열쇠에 테스트 계정 비밀번호가 들어 있어 안 적음`];
    return [`게임 지도: 아직 안 다룬 요소 ${남은.length}개 / ${열쇠.size}개 — ${남은.slice(0, 안다룬상한).join(', ')}${남은.length > 안다룬상한 ? ` 외 ${남은.length - 안다룬상한}개` : ''}`];
  } catch (e) {
    return [`게임 지도: 안 다룬 요소를 못 셈 — ${까닭(e)}`];
  }
}

type 훑은폴더 = { 상태: 상태; 폴더: string; 창들: 창[]; 같음: Set<string>; 바뀜: Set<string> };

/**
 * 훑기 폴더 하나 — control-cli 의 list.json 과 자식이 견주기 명령으로 남긴 game.json(상태 · 목록 지문 · 창마다 같음 표시).
 * 견주기를 안 돌렸거나 그 뒤에 같은 폴더를 다시 훑었으면(목록 지문이 다르다 — crawl 은 game.json 을 안 지운다) null — 낡은 상태로 올리지 않는다.
 * 창 자체는 list.json 에서 다시 만든다. game.json 에서는 상태와 같음 표시만 쓴다 — 웹이 크롤 목록의 「같음」을 믿는 것과 같다
 */
function 폴더읽기(폴더: string): 훑은폴더 | null {
  try {
    const 목록 = 안전히읽기(폴더, 'list.json', 2_000_000);
    const 표시 = JSON.parse(안전히읽기(폴더, 'game.json', 기록상한 * 10) ?? 'null') as { 상태?: unknown; 구역?: unknown; 목록?: unknown; 창?: unknown } | null;
    if (목록 === null || !상태인가(표시?.상태) || 표시.목록 !== 목록지문(목록)) return null;
    const 표시된 = (값: string) => new Set((Array.isArray(표시.창) ? (표시.창 as { 키?: unknown; 저장본?: unknown }[]) : []).flatMap((c) => (c?.저장본 === 값 && typeof c.키 === 'string' ? [c.키] : [])));
    // 장소 훑기(상태 도우미로 순간이동한 자리)면 시작 화면이 `game:<장면>/zone:<구역>` 이다 — 꼴이 틀린 구역은 장소가 아닌 것으로 본다
    const 구역 = typeof 표시.구역 === 'string' && 구역꼴.test(표시.구역) ? 표시.구역 : undefined;
    return { 상태: 표시.상태, 폴더, 창들: 창목록(JSON.parse(목록), 구역), 같음: 표시된('같음'), 바뀜: 표시된('바뀜') };
  } catch {
    return null;
  }
}

/** 자료 폴더의 훑기 폴더(`game-crawl/<이름>/`) 수와 그 가운데 견주기를 마친 것 */
function 훑은폴더들(자료: string): { 폴더수: number; 묶음: 훑은폴더[] } {
  const 훑기 = join(자료, 게임자리.훑기);
  const 폴더들 = 폴더인가(훑기) ? readdirSync(훑기).filter((이름) => /^[\w.-]+$/.test(이름) && 폴더인가(join(훑기, 이름))) : [];
  return { 폴더수: 폴더들.length, 묶음: 폴더들.flatMap((이름) => 폴더읽기(join(훑기, 이름)) ?? []) };
}

/** 대조 · 화면만 — 견주기 명령이 저장본과 달라졌다고 찍은 창 열쇠. 견주기를 마친 폴더가 없으면 null(웹 크롤 목록이 없을 때와 같다) — PR 머리 「바뀐 화면」 줄의 재료 (작성 §3.6 「앱 · 게임 역방향」 11) */
export function 게임바뀐창(자료: string): Set<string> | null {
  const { 묶음 } = 훑은폴더들(자료);
  return 묶음.length === 0 ? null : new Set(묶음.flatMap((x) => [...x.바뀜]));
}

/**
 * 화면만 — 견주기를 마친 훑기 폴더의 창이 하나 이상이고 전부 테스트가 이미 확인한 창(에이전트가 넣은 covered.json 열쇠)이면 그 장수, 아니면 null.
 * 웹 · 앱의 크롤모두덮음과 같은 셈이다 — 자식이 「PRD 에 없는 화면 0」으로 아무것도 안 썼을 때 올리기 거절 대신 실패로 닫는다 (작성 §3.6 「앱 · 게임 역방향」 12 · APP-F2-06).
 * 장소 기록(`…/zone:<구역>`)은 안 센다 — 장소에는 화면 객체가 없어 덮은 목록에 오르지 않는다. 자식은 표준 기획서에 그 장소 항목이 이미 있으면 안 쓴다(game.md §7).
 * 글자도 버튼도 없는 창 기록도 안 센다. 서버 미검증 화면 집계 · 호환성과 같은 규칙이다(작성-결정 §3.6 "화면이 아닌 창"). 기록 파일을 못 읽은 창은 센다
 */
export function 게임모두덮음(자료: string): number | null {
  const 덮은틀 = 덮은틀읽기(안전히읽기(자료, 덮은파일이름, 2_000_000) ?? 'null');
  const 빈창 = (폴더: string, c: 창): boolean => c.키.slice('game:'.length).includes('/') && 빈창인가(안전히읽기(폴더, c.파일, 기록상한) ?? '- 못 읽음');
  const 키들 = new Set(훑은폴더들(자료).묶음.flatMap((x) => x.창들.filter((c) => !빈창(x.폴더, c)).map((c) => c.키)).filter((키) => !키.includes('/zone:')));
  return 키들.size > 0 && [...키들].every((키) => 덮음인가(키, 덮은틀)) ? 키들.size : null;
}

/**
 * 훑기 폴더(`game-crawl/<이름>/`)마다 읽어 바뀐 창 · 새 창만 올린다. 같음은 안 올린다 — 훑은 때를 둬야 30일 그물이 돈다.
 * 다만 같음 창에서 서버가 모르는 창으로 가는 연결이 생겼으면(지난 훑기가 상한에 걸려 못 연 창) 서버의 기록 · 지문 · 훑은 때를 그대로 둔 채 연결만 보태 다시 올린다.
 * 못 본 창은 지우지 않는다(complete 빈 목록) — 한 화면에서 시작한 훑기라 그 상태를 다 봤는지 모른다. 본 창은 찾은 창으로 남는다.
 * 테스트 계정 비밀번호가 든 기록은 하나도 올리지 않는다
 */
async function 창올리기(통로: 화면통로, 자료: string, 비밀: readonly string[], 지금: Date): Promise<string> {
  const { 폴더수, 묶음 } = 훑은폴더들(자료);
  if (묶음.length === 0) return `게임 창 기록 저장: 견주기를 마친 훑기 폴더가 없어 건너뜀(폴더 ${폴더수}개)`;
  const 길 = `/authoring/requests/${통로.번호}/screens`;
  try {
    const 받음 = await 부른다(통로.주소기지, 통로.토큰, 길);
    if (받음.status !== 200) return `게임 창 기록 저장: 실패 — 저장본을 못 읽었다(서버 ${받음.status})`;
    const 저장 = new Map(받은창들(받음.몸).map((x) => [`${x.상태} ${x.키}`, x]));
    const 서버연결 = new Map<string, { toUrl: string; via: string }[]>();
    for (const l of ((받음.몸 as { links?: unknown }).links ?? []) as { state?: unknown; fromUrl?: unknown; toUrl?: unknown; via?: unknown }[]) {
      if (typeof l?.toUrl !== 'string' || typeof l.via !== 'string') continue;
      const 키 = `${String(l.state)} ${String(l.fromUrl)}`;
      서버연결.set(키, [...(서버연결.get(키) ?? []), { toUrl: l.toUrl, via: l.via }]);
    }
    // 같은 상태의 같은 창을 두 폴더에서 봤으면 뒤의 것 하나만
    const 본 = new Map<string, { state: 상태; url: string; name: string }>();
    const 올릴 = new Map<string, { state: 상태; url: string; name: string; textFp: string; structFp: string; record: string; crawledAt: string; links: { toUrl: string; via: string }[] }>();
    const 같음 = new Set<string>();
    for (const b of 묶음) {
      for (const c of b.창들) {
        const 키 = `${b.상태} ${c.키}`;
        // 첫 화면만 찍은 장면 이동 줄은 그 장면에서 시작한 훑기 기록(연결이 있는 것)을 덮어쓰지 않는다
        if (c.장면이동 === true && 본.has(키)) continue;
        const 이름 = c.이름.slice(0, 500);
        본.set(키, { state: b.상태, url: c.키, name: 이름 });
        같음.delete(키);
        올릴.delete(키);
        const 옛 = 저장.get(키);
        if (b.같음.has(c.키) && 옛 !== undefined) {
          같음.add(키);
          const 있던 = 서버연결.get(키) ?? [];
          const 보탤 = c.연결.filter((l) => !있던.some((y) => y.toUrl === l.toUrl && y.via === l.via));
          if (보탤.length > 0) 올릴.set(키, { state: b.상태, url: c.키, name: 이름, textFp: 옛.글자지문, structFp: 옛.지문, record: 옛.글, crawledAt: 옛.훑은때, links: [...있던, ...보탤] });
          continue;
        }
        const 글 = 안전히읽기(b.폴더, c.파일, 기록상한);
        if (글 !== null) 올릴.set(키, { state: b.상태, url: c.키, name: 이름, textFp: c.글자지문, structFp: c.지문, record: 글, crawledAt: 지금.toISOString(), links: c.연결 });
      }
    }
    const 새로 = [...올릴.keys()].filter((k) => !같음.has(k)).length;
    const 못읽음 = 본.size - 같음.size - 새로;
    const 볼글 = [...[...본.values()].map((x) => x.name), ...[...올릴.values()].flatMap((x) => [x.record, ...x.links.flatMap((l) => [l.toUrl, l.via])])];
    if (계정섞였나(볼글, 비밀)) return '게임 창 기록 저장: 기록에 테스트 계정 비밀번호가 들어 있어 올리지 않음';
    let 못올림 = 0;
    for (const body of 올릴.values()) {
      if ((await 부른다(통로.주소기지, 통로.토큰, 길, { method: 'PUT', body: { ...body, links: body.links.slice(0, 1_000) } })).status !== 204) 못올림 += 1;
    }
    const 끝 = await 부른다(통로.주소기지, 통로.토큰, `${길}/done`, { method: 'POST', body: { seen: [...본.values()], complete: [] } });
    const 연결만 = 올릴.size - 새로;
    return (
      `게임 창 기록 저장: 본 창 ${본.size}개 · 그대로라 재사용 ${같음.size}개${연결만 > 0 ? `(연결만 보탬 ${연결만}개)` : ''} · 새로 저장 ${새로}개` +
      (못올림 + 못읽음 > 0 ? ` · 못 올림 ${못올림 + 못읽음}개` : '') +
      (끝.status === 200 ? '' : ` · 찾은 창 저장 실패(서버 ${끝.status})`)
    );
  } catch (e) {
    return `게임 창 기록 저장: 실패 — ${까닭(e)}`;
  }
}

/** 자식이 쓴 `game-elements.json`(PUT game-elements 본문 그대로)을 올린다. 모양 검사는 서버가 한다 — 틀린 자리를 줄에 싣는다 */
async function 요소올리기(통로: 화면통로, 자료: string, 비밀: readonly string[]): Promise<string> {
  const 글 = 안전히읽기(자료, 게임자리.요소, 요소상한);
  if (글 === null) return `게임 지도: ${게임자리.요소} 이 없어 안 올림`;
  let 몸: { elements?: unknown; remove?: unknown };
  try {
    몸 = JSON.parse(글) as typeof 몸;
  } catch {
    return `게임 지도: ${게임자리.요소} 을 JSON 으로 못 읽어 안 올림`;
  }
  // 원문이 아니라 나가는 값을 본다 — JSON 원문에서는 \" · p 처럼 풀리기 전 꼴이라 비밀번호가 글자 그대로 안 보인다
  const 글자들 = (v: unknown): string[] => (typeof v === 'string' ? [v] : typeof v === 'object' && v !== null ? Object.entries(v).flatMap(([k, x]) => [k, ...글자들(x)]) : []);
  if (계정섞였나(글자들(몸), 비밀)) return '게임 지도: 테스트 계정 비밀번호가 들어 있어 안 올림';
  try {
    const 답 = await 부른다(통로.주소기지, 통로.토큰, `/authoring/requests/${통로.번호}/game-elements`, { method: 'PUT', body: 몸 });
    const 수 = (v: unknown) => (Array.isArray(v) ? v.length : 0);
    if (답.status === 204) return `게임 지도: 요소 ${수(몸.elements)}개 올림${수(몸.remove) > 0 ? ` · ${수(몸.remove)}개 지움` : ''}`;
    const 자리 = (답.몸 as { detail?: unknown } | null)?.detail;
    return `게임 지도: 못 올림 — 서버 ${답.status}${typeof 자리 === 'string' ? ` (${자리.slice(0, 100)})` : ''}`;
  } catch (e) {
    return `게임 지도: 못 올림 — ${까닭(e)}`;
  }
}
