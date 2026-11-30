// 지도 줄의 본 환경을 에이전트가 남긴다 — 잡은 폰 이름은 팜에 묻는다. 줄에 채우는 것은 authoring-learn-env.ts (도메인/작성 §3.6 「지도 확인 기준」 6)
// 올리기 쪽(authoring-app-learned · authoring-learn-io)이 돌려 보기 모듈을 끌어오지 않게 떼어 냈다
import { 환경읽기, 환경적기 } from './authoring-learn-env.js';
import { type 팜, 폰목록, 폰이름 } from './authoring-phone-farm.js';
import { type 폰갈래, 잡은폰 } from './authoring-run3-game.js';

/**
 * 세션이 끝날 때(올리기 직전) 이번 환경을 남긴다 — 폰은 AI 가 세션 안에서 잡아 그 뒤에야 안다. 팜 목록을 못 읽으면 폰 번호로 남긴다.
 * OS 버전 · 계정 역할은 팜 목록 · 작성 요청에 없어 안 적는다(모르는 칸은 뺀다)
 */
export async function 학습환경남기기(자료: string, 트리: string, 갈래: 폰갈래, 팜: 팜 | undefined, 서버: string | undefined): Promise<void> {
  const 폰 = 잡은폰(트리, 갈래);
  const 이름 = 폰 === null ? undefined : 팜 === undefined ? 폰 : 폰이름(await 폰목록(팜), 폰);
  환경적기(자료, { device: 이름 ?? 환경읽기(자료)?.device, server: 서버 });
}
