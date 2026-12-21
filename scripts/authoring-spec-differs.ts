// 작성이 DONE 으로 끝날 때 result.specDiffers 를 싣는 손 — 결과 폴더의 기획서와 다름 표시 가운데 기준 안 케이스만 결정 목록 [결함 판정]에 보낸다 (작성-결정.md "작성 결과의 기획서와 다름 판정")

import { join } from 'node:path';

import { 요구번호상한, 요구수상한 } from '../apps/admin/src/authoring/cases.js';
import { 다름건수상한, 다름문장상한, 다름모양검사, 다름화면상한, type 기획서다름, 진행다름모양검사, type 진행중다름 } from '../apps/admin/src/authoring/specDiffers.js';
import { 지도줄들 } from '../apps/admin/src/catalog/reqMap.js';
import { 다름기준밖이유, 다름읽기, 배운값만번호들, 출처읽개, 케이스남았나개 } from './authoring-app-differs.js';
import { type 돌린판, 돌린기록들, 판들읽기 } from './authoring-gate3.js';
import type { 보고손 } from './authoring-io.js';
import { type 빨강줄, 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

// 실행 명령이 Fail 을 쌓는 기록 — 앱 · 게임 · 웹(API 도 웹 기록에 쌓는다). 웹 · API 는 같은 질문 묶기와 이미 판정한 Fail 다시 묻지 않기가 들어간 뒤 켰다
// 둘 없이 켜면 같은 케이스를 작성 완료 때와 정식 실행 뒤에 두 번 묻는다(작성-결정.md "작성 결과의 기획서와 다름 판정" · 2026-12-20 AHI-F2-08)
const 기록머리들 = ['gate3-app', 'gate3-game', 'gate3-web'];

/** 화면 글을 싣는 앞쪽 건수. 500건 모두 문장 · 화면 글 상한이면 끝내기 본문 상한(3MiB)을 넘는다. 사진도 이만큼만 업로드한다 */
export const 다름화면건수 = 200;

/** 케이스의 가장 늦은 Fail 누적 줄과 그 기록 종류 */
export type 늦은줄 = 빨강줄 & { 머리: string };

/** 케이스마다 가장 늦은 줄 — 기록마다 늦은 줄이 뒤에 쌓이고 케이스는 한 종류 기록에만 있다. 옛 형태 파일은 파일 이름이 케이스 번호다 */
export function 늦은빨강줄들(결과폴더: string): Map<string, 늦은줄> {
  return new Map(기록머리들.flatMap((머리) => 빨강줄읽기(결과폴더, 머리).map((x) => [x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, ''), { ...x, 머리 }] as const)));
}

/** 웹 · API 기록의 판을 파일마다. PC · 휴대폰 판을 한데 모은다. 어느 판의 Fail 인지는 Fail찾기가 오류 줄과 시각으로 고른다 */
export function 웹판들(결과폴더: string): Map<string, 돌린판[]> {
  const 모음 = new Map<string, 돌린판[]>();
  for (const [열쇠, 판] of 판들읽기(돌린기록들(결과폴더), true)?.판들 ?? []) {
    const 파일 = 열쇠.split('\0')[0]!;
    모음.set(파일, [...(모음.get(파일) ?? []), ...판]);
  }
  return 모음;
}

/** 비밀값 자리만 가린다 — 문장째 바꾸면 사람이 판정할 값이 사라진다. 긴 것부터 가려 짧은 값이 긴 것 안을 먼저 깨지 않게 */
export const 가리기 = (글: string, 가림: readonly string[]): string =>
  [...가림].filter((x) => x !== '').sort((a, b) => b.length - a.length).reduce((g, x) => g.replaceAll(x, '********'), 글);

const 화면칸 = (글: string | undefined): { screen?: string } => (글 === undefined || 글.trim() === '' ? {} : { screen: 글.slice(0, 다름화면상한) });

export interface 다름목록선택 {
  /** 앞 작성에서 이어받은 표시 — 이번 결과 폴더에 실행 기록이 없으면 그 작성이 남긴 문장 · 화면 글로 싣는다 */
  이어받은?: ReadonlyMap<string, { statement: string; screen?: string }>;
  /** 실행 기록으로 싣는 표시의 Fail 순간 화면 글(앱 · 게임 · 웹. API 는 화면이 없다) */
  화면?: (줄: 늦은줄) => string | undefined;
  화면건수?: number;
  /** 자료 폴더. 출처가 모두 화면에서 배운 값뿐인 표시를 빼는 데 쓴다 */
  자료?: string;
}

/**
 * 표시한 케이스마다 가장 늦은 판정이 확인 문장 Fail 이고 출처가 기획서 항목인 것만 그 Fail 한 줄과 함께. 실행 명령이 부를 때마다 거르지만 완료 뒤 AI 가 적은 표시는 안 걸러 여기서 다시 거른다.
 * 실행 기록이 없는 케이스는 뺀다 — 보낼 실패 문장이 없다. 실행 기록이 있어도 그 뒤 케이스를 삭제했거나 번호를 변경했으면 뺀다(케이스남았나개). 앞 작성에서 이어받아 다시 실행하지 않은 케이스는 그 작성이 남긴 문장을 쓴다(결정 목록에서 사라지지 않게).
 * 문장의 테스트 계정 비밀번호는 가린다
 */
export function 다름목록만들기(결과폴더: string, 트리: string, 비밀: readonly string[], 선택: 다름목록선택 = {}): 기획서다름[] {
  const 표시 = 다름읽기(결과폴더);
  if (표시.size === 0) return [];
  const 늦은 = 늦은빨강줄들(결과폴더);
  const 출처들 = 출처읽개(트리);
  const 배운값만 = 배운값만번호들(선택.자료);
  const 남았나 = 케이스남았나개(트리);
  const 화면건수 = 선택.화면건수 ?? 다름화면건수;
  const 목록: 기획서다름[] = [];
  for (const tcId of 표시) {
    const 줄 = 늦은.get(tcId);
    const 앞 = 선택.이어받은?.get(tcId);
    const 화면도 = 목록.length < 화면건수;
    let 다름: 기획서다름;
    if (줄 !== undefined) {
      if (줄.오류 === null || 다름기준밖이유(줄, 출처들(tcId), 배운값만) !== null || !남았나(줄.파일, tcId)) continue;
      다름 = { tcId, statement: 가리기(줄.오류.split('\n')[0]!, 비밀).slice(0, 다름문장상한), ...화면칸(화면도 ? 선택.화면?.(줄) : undefined) };
    } else if (앞 !== undefined && 다름기준밖이유(undefined, 출처들(tcId), 배운값만) === null) {
      다름 = { tcId, statement: 가리기(앞.statement, 비밀).slice(0, 다름문장상한), ...화면칸(화면도 && 앞.screen !== undefined ? 가리기(앞.screen, 비밀) : undefined) };
    } else continue;
    // 서버와 같은 검사 — 한 줄이 틀려 끝내기 전체가 거절되지 않게 틀린 줄은 뺀다
    if (다름모양검사([...목록, 다름]) !== null) 목록.push(다름);
  }
  return 목록.slice(0, 다름건수상한);
}

/**
 * DONE 끝내기 몸에 싣는 손. 없으면 칸을 싣지 않는다. 서버가 이 칸만 거절하면 authoring-io-reject 가 빼고 다시 보낸다.
 * `보내기` 가 있으면 끝내기 전에 실을 케이스의 Fail 사진을 이 요청에 업로드한다 — 끝내면 요청이 실행 중이 아니라 서버가 받지 않는다. 못 보내도 보고는 간다
 */
export function 다름싣는손(
  손: 보고손,
  재료: () => { 결과폴더: string; 트리: string; 비밀: readonly string[]; 선택?: 다름목록선택; 보내기?: (목록: readonly 기획서다름[]) => Promise<readonly string[]> },
): 보고손 {
  return {
    ...손,
    끝내기: async (몸) => {
      if (몸.status !== 'DONE') return 손.끝내기(몸);
      const { 결과폴더, 트리, 비밀, 선택, 보내기 } = 재료();
      let 목록: 기획서다름[];
      try {
        목록 = 다름목록만들기(결과폴더, 트리, 비밀, 선택);
      } catch (e) {
        console.error(`[작성] 기획서와 다름 목록을 못 만들어 싣지 않는다: ${e instanceof Error ? e.message : String(e)}`);
        return 손.끝내기(몸);
      }
      if (목록.length === 0) return 손.끝내기(몸);
      const 못보냄 = 보내기 === undefined ? [] : await 보내기(목록).catch((e: unknown) => [e instanceof Error ? e.message : String(e)]);
      if (못보냄.length > 0) console.error(`[작성] 기획서와 다름 사진 ${못보냄.length}건을 못 보냈다(보고는 간다): ${못보냄.slice(0, 3).join(' · ')}`);
      const 결과 = typeof 몸.result === 'object' && 몸.result !== null ? (몸.result as Record<string, unknown>) : {};
      return 손.끝내기({ ...몸, result: { ...결과, specDiffers: 목록 } });
    },
  };
}

/** 진행 신호 목록의 바이트 상한. 신호 본문 상한(1MiB · 서버 기본값)을 넘으면 신호 전체가 거절돼 사람의 중단도 받지 못한다. 넘는 뒤쪽은 완료 보고에만 싣는다 */
export const 진행다름바이트 = 256 * 1024;

/** 케이스가 커버하는 요구사항 번호를 요구사항 표 지도 줄에서 읽는 함수. 완료 보고의 케이스 목록과 같은 규칙이다(authoring-cases 케이스목록만들기) */
function 요구읽개(트리: string): (tcId: string) => string[] {
  const 표들 = new Map<string, Map<string, string[]>>();
  return (tcId) => {
    const 접두사 = tcId.split('-')[0]!;
    let 표 = 표들.get(접두사);
    if (표 === undefined) {
      표 = new Map();
      for (const 줄 of 지도줄들(안전히읽기(join(트리, 'docs', 'cases'), `${접두사}.md`, 4_000_000) ?? '', 접두사)) 표.set(줄.tcId, [...(표.get(줄.tcId) ?? []), 줄.reqId]);
      표들.set(접두사, 표);
    }
    return [...new Set(표.get(tcId))].filter((번호) => 번호.length <= 요구번호상한).slice(0, 요구수상한);
  };
}

/** 진행 신호에 싣는 줄. 진행 중에는 result.cases 가 없어 커버하는 요구사항 번호를 같이 싣고 화면 글은 뺀다. 바이트 상한을 넘는 뒤쪽은 뺀다 */
export function 진행다름목록(목록: readonly 기획서다름[], 트리: string): 진행중다름[] {
  const 요구 = 요구읽개(트리);
  const 줄들: 진행중다름[] = [];
  let 바이트 = 2;
  for (const d of 목록) {
    const 줄 = { tcId: d.tcId, statement: d.statement, reqs: 요구(d.tcId) };
    바이트 += Buffer.byteLength(JSON.stringify(줄)) + 1;
    if (바이트 > 진행다름바이트) break;
    줄들.push(줄);
  }
  // 서버와 같은 검사다. 틀리면 신호 전체가 400 BAD_PROGRESS 로 거절된다
  return 진행다름모양검사(줄들) ?? [];
}

/**
 * 작성이 진행 중일 때 30초 신호(progress.specDiffers)에 싣는 기획서와 다름 목록. 등록 기준은 완료 보고와 같다(다름목록만들기) (작성-결정.md "기획서와 다름 카드").
 * `보내기` 가 있으면 목록 앞 200건에 처음 든 케이스의 Fail 사진을 한 번 업로드한다. 신호를 기다리게 하지 않게 뒤에서 차례로 보낸다.
 * 완료 보고 직전에는 다름싣는손이 마지막 Fail 사진으로 다시 업로드하므로 그 전에 `기다리기` 로 이 업로드를 마친다.
 * 목록을 못 만들면 칸을 싣지 않는다. 재기가 던지면 신호 자체가 가지 않는다
 */
export function 진행다름잇기(
  재료: () => { 결과폴더: string; 트리: string; 비밀: readonly string[]; 선택?: 다름목록선택 },
  보내기?: (목록: readonly 기획서다름[]) => Promise<readonly string[]>,
): { 재기: () => 진행중다름[] | undefined; 기다리기: () => Promise<void> } {
  const 보낸 = new Set<string>();
  let 보내는중: Promise<void> = Promise.resolve();
  let 앞오류 = '';
  const 알림 = (글: string) => console.error(`[작성] 진행 중 기획서와 다름 사진 ${글} (완료 보고 직전에 다시 보낸다)`);
  return {
    재기: () => {
      try {
        const { 결과폴더, 트리, 비밀, 선택 } = 재료();
        const 목록 = 다름목록만들기(결과폴더, 트리, 비밀, 선택);
        const 새 = 목록.slice(0, 다름화면건수).filter((d) => !보낸.has(d.tcId));
        if (보내기 !== undefined && 새.length > 0) {
          for (const d of 새) 보낸.add(d.tcId);
          보내는중 = 보내는중.then(() => 보내기(새)).then(
            (못보냄) => void (못보냄.length > 0 && 알림(`${못보냄.length}건을 못 보냈다: ${못보냄.slice(0, 3).join(' · ')}`)),
            (e: unknown) => 알림(`업로드가 중단됐다: ${e instanceof Error ? e.message : String(e)}`),
          );
        }
        const 줄들 = 진행다름목록(목록, 트리);
        앞오류 = '';
        return 줄들.length === 0 ? undefined : 줄들;
      } catch (e) {
        const 글 = e instanceof Error ? e.message : String(e);
        if (글 !== 앞오류) console.error(`[작성] 기획서와 다름 진행 목록을 못 만들어 신호에 싣지 않는다: ${글}`);
        앞오류 = 글;
        return undefined;
      }
    },
    기다리기: () => 보내는중,
  };
}
