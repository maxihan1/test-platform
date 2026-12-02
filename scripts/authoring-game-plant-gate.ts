// 학습 세션에서 놓기가 있는 맵 장면은 심기 지도를 만든 뒤에만 조작 도우미가 플레이를 연다 (도메인/게임 §3.10 "조작 도우미")
// 2026-12-02 사용자 "지도가 나오기 전에 액션 하지 않는다" — 16134 는 심기 지도 없이 손으로 계산한 자리에 심다 물 · 바위에 막혔다.
// 어느 판 함수가 심는지는 게임마다 달라 공통으로 알 수 없다. 그래서 심는 판만이 아니라 그 장면의 판을 모두 막는다(맵 훑기 · plant-ask 는 조작 도우미를 안 거쳐 막히지 않는다)
import { 지도명령, 지도없음까닭 } from './authoring-game-nav-file.js';
import { 곳줄들 } from './authoring-learn-play.js';
import type { 지도줄 } from './authoring-game-find.js';

/** 맵 훑기 · 심기 지도를 못 만드는 곳(스크립트로 진행하는 장면 같은)이면 STAGE 줄 data 에 이 키로 이유를 적어 연다 */
export const 못만듦키 = '심기지도못만듦';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

export interface 심기검사 { 막음: string | null; 못만듦: Array<{ 곳: string; 이유: string }> }

/** 그 장면의 곳 가운데 놓기가 있고(data.맵.놓기 가 없음이 아닌 값) 심기 지도가 모자란 곳이 있으면 막는 글. 못만듦 이유를 적은 곳은 열고 이유를 넘긴다 */
export function 심기지도검사(자료: string, 줄들: readonly Pick<지도줄, 'kind' | 'key' | 'learned'>[], 장면: string): 심기검사 {
  const 막는곳: string[] = [];
  const 못만듦: 심기검사['못만듦'] = [];
  for (const x of 곳줄들(줄들)) {
    const data = 객체(x.learned?.data);
    const 놓기 = 객체(객체(data.맵).놓기);
    if (data.장면 !== 장면 || 놓기.값 === undefined || 글인가(놓기.없음)) continue;
    if (글인가(data[못만듦키])) {
      못만듦.push({ 곳: x.key, 이유: data[못만듦키].trim() });
      continue;
    }
    const 까닭 = 지도없음까닭(자료, x.key);
    if (까닭 !== null) 막는곳.push(`- ${x.key}: ${까닭}. ${지도명령(자료, x.key)}`);
  }
  const 막음 = 막는곳.length === 0 ? null : [
    `[조작 도우미] 장면 ${장면} 은 놓기가 있는 곳인데 심기 지도가 모자라 플레이를 안 연다(지도가 나오기 전에는 그 맵에서 플레이하지 않는다 · 학습 세션만). 아래 명령을 순서대로 끝까지 부른 뒤 다시 부른다`,
    ...막는곳,
    `미리보기는 판 함수가 아니라 control-cli 로 직접 띄운다. 이 장면에서 맵 훑기나 심기 지도를 정말 못 만들면(스크립트로 진행하는 장면 같은) 그 곳 STAGE 줄 data 에 "${못만듦키}": "<이유>" 를 적으면 연다`,
  ].join('\n');
  return { 막음, 못만듦 };
}
