// 작성이 DONE 으로 끝날 때 result.specDiffers 를 싣는 손 — 결과 폴더의 기획서와 다름 표시 가운데 기준 안 케이스만 결정 목록 [결함 판정]에 보낸다 (작성-결정.md "작성 결과의 기획서와 다름 판정")

import { 다름건수상한, 다름문장상한, 다름모양검사, type 기획서다름 } from '../apps/admin/src/authoring/specDiffers.js';
import { 다름기준밖이유, 다름읽기, 출처읽개 } from './authoring-app-differs.js';
import type { 보고손 } from './authoring-io.js';
import { 빨강줄읽기 } from './authoring-proc-rerun.js';

// 디바이스 실행 명령이 Fail 을 쌓는 기록 — 앱 · 게임 · 웹(API 도 웹 기록에 쌓는다)
const 기록머리들 = ['gate3-app', 'gate3-game', 'gate3-web'];

/**
 * 표시한 케이스마다 가장 늦은 판정이 확인 문장 Fail 이고 출처가 기획서 항목인 것만 그 Fail 한 줄과 함께. 실행 명령이 부를 때마다 거르지만 완료 뒤 AI 가 적은 표시는 안 걸러 여기서 다시 거른다.
 * 실행 기록이 없는 케이스는 뺀다 — 보낼 실패 문장이 없다. 문장의 테스트 계정 비밀번호는 가린다
 */
export function 다름목록만들기(결과폴더: string, 트리: string, 비밀: readonly string[]): 기획서다름[] {
  const 표시 = 다름읽기(결과폴더);
  if (표시.size === 0) return [];
  // 기록마다 늦은 줄이 뒤에 쌓인다. 케이스는 한 종류 기록에만 있다
  const 늦은 = new Map(기록머리들.flatMap((머리) => 빨강줄읽기(결과폴더, 머리)).map((x) => [x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, ''), x.오류] as const));
  const 출처들 = 출처읽개(트리);
  const 목록: 기획서다름[] = [];
  for (const tcId of 표시) {
    const 오류 = 늦은.get(tcId);
    if (오류 === undefined || 오류 === null || 다름기준밖이유(오류, 출처들(tcId)) !== null) continue;
    // 비밀번호 자리만 가린다 — 문장째 바꾸면 사람이 판정할 값이 사라진다. 긴 것부터 가려 짧은 비밀번호가 긴 것 안을 먼저 깨지 않게
    const statement = [...비밀].filter((x) => x !== '').sort((a, b) => b.length - a.length).reduce((글, x) => 글.replaceAll(x, '********'), 오류.split('\n')[0]!).slice(0, 다름문장상한);
    // 서버와 같은 검사 — 한 줄이 틀려 끝내기 전체가 거절되지 않게 틀린 줄은 뺀다
    if (다름모양검사([...목록, { tcId, statement }]) !== null) 목록.push({ tcId, statement });
  }
  return 목록.slice(0, 다름건수상한);
}

/** DONE 끝내기 몸에 싣는 손. 없으면 칸을 싣지 않는다. 서버가 이 칸만 거절하면 authoring-io-reject 가 빼고 다시 보낸다 */
export function 다름싣는손(손: 보고손, 재료: () => { 결과폴더: string; 트리: string; 비밀: readonly string[] }): 보고손 {
  return {
    ...손,
    끝내기: (몸) => {
      if (몸.status !== 'DONE') return 손.끝내기(몸);
      const { 결과폴더, 트리, 비밀 } = 재료();
      let 목록: 기획서다름[];
      try {
        목록 = 다름목록만들기(결과폴더, 트리, 비밀);
      } catch (e) {
        console.error(`[작성] 기획서와 다름 목록을 못 만들어 싣지 않는다: ${e instanceof Error ? e.message : String(e)}`);
        return 손.끝내기(몸);
      }
      if (목록.length === 0) return 손.끝내기(몸);
      const 결과 = typeof 몸.result === 'object' && 몸.result !== null ? (몸.result as Record<string, unknown>) : {};
      return 손.끝내기({ ...몸, result: { ...결과, specDiffers: 목록 } });
    },
  };
}
