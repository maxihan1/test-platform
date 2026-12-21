// 작성 모니터링 집계 — 요구사항 진척(표 · 케이스 폴더)과 실행 확인 회차(임시 자리의 돌려 본 기록)를 센다 (도메인/작성 §7 「작성 모니터링」)
// 30초 신호마다 불린다. 요구사항은 60초에 한 번만 다시 세고 케이스 파일 파싱은 고친 때로, 돌려 본 기록은 이름 · 크기 · 고친 때로 캐시한다

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { 다름읽기 } from './authoring-app-differs.js';
import { 모양보기 } from './authoring-child.js';
import { 돌린기록들, 케이스파일읽기, 판들읽기 } from './authoring-gate3.js';
import type { 원장 } from './authoring-ledger.js';
import { type 기준결정, tcId들, 원장대조 } from './authoring-ledger-check.js';
import { 반복말, 빨강줄읽기, 줄번호 } from './authoring-proc-rerun.js';
import { type 차수, 차수읽기, 차수표시 } from './authoring-rounds.js';
import type { 진척 } from './authoring-progress.js';
import { 바퀴이름, 시도세기, 케이스목록읽기 } from './authoring-trials.js';

const 다시세기_ms = 60_000;
const 한줄 = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * 요구사항 칸 — 올리기 판정과 같은 대조(에이전트 모드)로 센다. 원장이 없으면 안 싣는다.
 * 집계가 던지면 앞 값을 싣는다 — 신호가 같이 죽으면 서버는 3분 뒤 에이전트가 죽었다고 본다
 */
export function 요구집계기(o: {
  트리: string;
  서비스: string;
  폴더: string;
  원장: 원장 | { 없음: string };
  기준: Pick<기준결정, '사람이뺌' | '다음요청' | '제거함'>;
  맡은?: readonly string[];
  지금?: () => number;
}): () => 진척['requirements'] {
  const 지금 = o.지금 ?? Date.now;
  const 캐시 = new Map<string, { 때: number; id들: Set<string> }>();
  let 센때 = -Infinity;
  let 값: 진척['requirements'];
  return () => {
    if ('없음' in o.원장 || 지금() - 센때 < 다시세기_ms) return 값;
    센때 = 지금();
    try {
      const 표 = join('docs', 'cases', `${o.서비스}.md`);
      const 표글 = 모양보기(o.트리, 표).종류 === '파일' ? readFileSync(join(o.트리, 표), 'utf8') : '';
      const 있는케이스 = new Set<string>();
      const 본 = new Set<string>();
      for (const f of 케이스파일읽기(o.트리, o.폴더)) {
        본.add(f.경로);
        let c = 캐시.get(f.경로);
        if (c?.때 !== f.때) 캐시.set(f.경로, (c = { 때: f.때, id들: tcId들([f.글]) }));
        for (const id of c.id들) 있는케이스.add(id);
      }
      for (const 경로 of 캐시.keys()) if (!본.has(경로)) 캐시.delete(경로);
      const r = 원장대조(o.원장.항목, 표글, { 있는케이스, 에이전트: true, 사람이뺌: o.기준.사람이뺌, 다음요청: o.기준.다음요청, 제거함: o.기준.제거함 });
      const 대상 = o.맡은 ?? o.원장.항목.map((h) => h.번호);
      값 = {
        target: 대상.length,
        done: 대상.filter((b) => r.덮음.has(b) || r.제외번호.has(b)).length,
        total: r.셈.총,
        covered: r.셈.케이스,
        excluded: Object.values(r.셈.제외).reduce((a, n) => a + n, 0),
      };
    } catch (e) {
      console.error(`[남김] 요구사항 집계를 못 했다 — 앞 값을 싣는다: ${한줄(e)}`);
    }
    return 값;
  };
}

/** 실행 확인 기록 — 웹 마지막 전체(`gate3-final-2-mobile.json`) · 폰 돌려 보기(`gate3-game-3.1_1~폰~1.json` · 최종 확인 `gate3-app-끝-1…`). 보조 한 판(`gate3-part-`) · 한 번(`once-`)은 안 센다 */
const 회차형태 = /^gate3-(?:final|game|app)(?:-끝)?-\d+(?=[-_~.]).*\.json$/;
/** 디바이스 · 웹 · API 실행의 Fail 누적 판정 줄과 기획서와 다름 표시. 바뀌면 반복 횟수 줄을 다시 센다 */
const 판정줄형태 = /^(?:gate3-(?:game|app|web)-(?:빨강|차수)\.jsonl|spec-differs\.txt)$/;

interface 기록 {
  이름: string;
  바퀴: string;
  때: number;
  크기: number;
}

/**
 * 회차는 명령을 부른 수다 — 기록 이름의 바퀴(부름 하나에 번호 하나 · 최종 확인도 한 부름)를 센다(돌려 보기 결과 trials.rounds 와 같은 기준 · AFX-F4-01 R6).
 * 가장 늦게 고친 기록의 바퀴가 지금 회차다. 그 바퀴 기록을 다 읽어 케이스마다 마지막 판정을 센다
 */
function 회차값(임시: string, 기록들: 기록[], 목록: ((파일: string) => string[] | null) | undefined): 진척['run'] {
  if (기록들.length === 0) return undefined;
  const 최근 = 기록들.reduce((a, b) => (b.때 > a.때 ? b : a));
  const 이름들 = new Set(기록들.filter((r) => r.바퀴 === 최근.바퀴).map((r) => r.이름));
  // 그 회차 기록만 읽는다 — 이름을 형태로 걸러 다른 회차 기록의 글을 열지 않는다
  const 판들 = 판들읽기(돌린기록들(임시, { test: (이름) => 이름들.has(이름) }), true)?.판들;
  if (판들 === undefined) return undefined;
  const 마지막들 = Object.values(시도세기(판들, 목록).cases).map((c) => c.last);
  return {
    round: new Set(기록들.map((r) => r.바퀴)).size,
    pass: 마지막들.filter((l) => l === 'pass').length,
    fail: 마지막들.filter((l) => l === 'broken' || l === 'mismatch').length,
    total: 마지막들.length,
  };
}

/**
 * 실행 확인 칸 — 명령이 끝났을 때(`한가함`)만 새 값을 싣고 RESULT 줄을 남긴다. 명령 도중에는 PC · 폰 기록이 하나씩 떨어져 반쪽 회차가 「완료」로 보이고 같은 회차가 여러 줄로 찍힌다.
 * 처음 본 값은 이어받은 앞 실행 기록이라 줄을 안 남기고 그대로 싣는다
 */
export function 실행집계기(임시: string, o: { 결과: (글: string) => void; 한가함: () => boolean; 트리?: string }): () => 진척['run'] {
  // 올리기의 trials 와 같은 손으로 센다 — 판정을 못 남기고 Fail 이 난 프로시저의 케이스도 센다
  const 목록 = o.트리 === undefined ? undefined : 케이스목록읽기(o.트리);
  let 열쇠: string | null = null;
  let 값: 진척['run'];
  let 보인: 진척['run'];
  // 문구는 실행 명령이 찍은 반복 횟수 줄과 같은 줄이다(판정 줄 파일로 센다. 웹 · API 는 보조 한 판 호출도 들어간다). run 값의 형태는 그대로다 (작성-프로시저.md "반복 횟수를 실행할 때마다 보인다" · ARL D8)
  let 반복: string | null = null;
  let 보인반복: string | null = null;
  let 처음 = true;
  const 글 = (v: 진척['run'], 줄: string | null) => (v === undefined ? '' : (줄 ?? `${String(v.round)}회차 실행 완료 · Pass ${String(v.pass)} · Fail ${String(v.fail)}`));
  return () => {
    try {
      const 기록들 = readdirSync(임시).flatMap((이름): 기록[] => {
        const s = 회차형태.test(이름) || 판정줄형태.test(이름) ? statSync(join(임시, 이름), { throwIfNoEntry: false }) : undefined;
        return s === undefined ? [] : [{ 이름, 바퀴: 바퀴이름(이름), 때: s.mtimeMs, 크기: s.size }];
      });
      const 새열쇠 = 기록들.map((r) => `${r.이름}:${String(r.크기)}:${String(r.때)}`).sort().join('|');
      if (새열쇠 !== 열쇠) {
        값 = 회차값(임시, 기록들.filter((r) => 회차형태.test(r.이름)), 목록);
        // 차수는 가장 늦게 실행한 종류의 것이다. 최종 확인 기록이 그 차수 시작 뒤에 있으면 최종 확인 중이다
        const 차수표들 = ['game', 'app', 'web'].map((k) => 차수읽기(임시, `gate3-${k}`)).filter((들) => 들.length > 0);
        const 늦은차수 = 차수표들.reduce<차수[] | undefined>((a, b) => (a === undefined || b.at(-1)!.시작 > a.at(-1)!.시작 ? b : a), undefined);
        const 최종중 = 늦은차수 !== undefined && 기록들.some((r) => /^gate3-(?:game|app)-끝-/.test(r.이름) && r.때 >= 늦은차수.at(-1)!.시작);
        // 웹 · API 는 기획서와 다름 표시 케이스의 Fail 도 누적에 세어 표시를 앱 · 게임 줄에만 맞춘다. 실행 명령의 반복 횟수 줄과 같다(authoring-run3-web-fail 웹호출기록)
        const 웹줄 = 빨강줄읽기(임시, 'gate3-web');
        const 웹번호 = new Set(웹줄.map(줄번호));
        const 다름 = new Set([...다름읽기(임시)].filter((t) => !웹번호.has(t)));
        반복 = 반복말([...['game', 'app'].flatMap((k) => 빨강줄읽기(임시, `gate3-${k}`)), ...웹줄], 다름, undefined, 늦은차수 === undefined ? null : 차수표시(늦은차수, 최종중));
        열쇠 = 새열쇠;
      }
    } catch (e) {
      console.error(`[남김] 실행 확인 집계를 못 했다 — 앞 값을 싣는다: ${한줄(e)}`);
    }
    if (처음) [처음, 보인, 보인반복] = [false, 값, 반복];
    else if (글(값, 반복) !== 글(보인, 보인반복) && o.한가함()) {
      [보인, 보인반복] = [값, 반복];
      if (값 !== undefined) o.결과(글(값, 반복));
    }
    return 보인;
  };
}
