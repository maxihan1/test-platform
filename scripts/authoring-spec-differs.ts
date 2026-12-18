// 작성이 DONE 으로 끝날 때 result.specDiffers 를 싣는 손 — 결과 폴더의 기획서와 다름 표시 가운데 기준 안 케이스만 결정 목록 [결함 판정]에 보낸다 (작성-결정.md "작성 결과의 기획서와 다름 판정")

import { 다름건수상한, 다름문장상한, 다름모양검사, 다름화면상한, type 기획서다름 } from '../apps/admin/src/authoring/specDiffers.js';
import { 다름기준밖이유, 다름읽기, 배운값만번호들, 출처읽개, 케이스남았나개 } from './authoring-app-differs.js';
import type { 보고손 } from './authoring-io.js';
import { type 빨강줄, 빨강줄읽기 } from './authoring-proc-rerun.js';

// 디바이스 실행 명령이 Fail 을 쌓는 기록 — 앱 · 게임. 웹 · API 기록(gate3-web)은 같은 질문 묶기와 이미 판정한 Fail 다시 묻지 않기가 들어간 뒤에 읽는다.
// 그 전에는 웹 · API 케이스가 표시 파일에 있어도 싣지 않는다(작성-결정.md "작성 결과의 기획서와 다름 판정")
const 기록머리들 = ['gate3-app', 'gate3-game'];

/** 화면 글을 싣는 앞쪽 건수. 500건 모두 문장 · 화면 글 상한이면 끝내기 본문 상한(3MiB)을 넘는다. 사진도 이만큼만 업로드한다 */
export const 다름화면건수 = 200;

/** 케이스의 가장 늦은 Fail 누적 줄과 그 기록 종류 */
export type 늦은줄 = 빨강줄 & { 머리: string };

/** 케이스마다 가장 늦은 줄 — 기록마다 늦은 줄이 뒤에 쌓이고 케이스는 한 종류 기록에만 있다. 옛 꼴 파일은 파일 이름이 케이스 번호다 */
export function 늦은빨강줄들(결과폴더: string): Map<string, 늦은줄> {
  return new Map(기록머리들.flatMap((머리) => 빨강줄읽기(결과폴더, 머리).map((x) => [x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, ''), { ...x, 머리 }] as const)));
}

/** 비밀값 자리만 가린다 — 문장째 바꾸면 사람이 판정할 값이 사라진다. 긴 것부터 가려 짧은 값이 긴 것 안을 먼저 깨지 않게 */
export const 가리기 = (글: string, 가림: readonly string[]): string =>
  [...가림].filter((x) => x !== '').sort((a, b) => b.length - a.length).reduce((g, x) => g.replaceAll(x, '********'), 글);

const 화면칸 = (글: string | undefined): { screen?: string } => (글 === undefined || 글.trim() === '' ? {} : { screen: 글.slice(0, 다름화면상한) });

export interface 다름목록선택 {
  /** 앞 작성에서 이어받은 표시 — 이번 결과 폴더에 실행 기록이 없으면 그 작성이 남긴 문장 · 화면 글로 싣는다 */
  이어받은?: ReadonlyMap<string, { statement: string; screen?: string }>;
  /** 실행 기록으로 싣는 표시의 Fail 순간 화면 글(앱 · 게임) */
  화면?: (줄: 늦은줄) => string | undefined;
  화면건수?: number;
  /** 자료 폴더(앱 · 게임). 출처가 모두 화면에서 배운 값뿐인 표시를 빼는 데 쓴다 */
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
