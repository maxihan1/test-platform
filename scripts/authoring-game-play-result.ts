// 조작 도우미 한 번의 결과 — 조작 도우미(authoring-game-play)가 돌려주고 판 기록 · 10판 확인 · 지켜보기가 읽는다. 300줄을 넘어 떼어 냈다 (도메인/게임 §3.10 "조작 도우미")
import type { 따라간기록 } from '@platform/kit/gameplay';

import type { 도중화면 } from './authoring-game-play-shots.js';
import type { 나온것 } from './authoring-game-play-spawns.js';
import type { 시간표 } from './authoring-game-play-time.js';
import type { 멈춤보고 } from './authoring-game-play-stop.js';
import type { 값기록, 끝글줄 } from './authoring-learn-check.js';

export interface 조작결과 {
  값?: unknown;
  오류?: string;
  걸린ms: number;
  로그: string[];
  게임오류: string[];
  알림: string[];
  화면?: Buffer;
  못한것: string[];
  /** 함수가 돈 시간 배율(못 읽으면 null) — 멈춘 게임을 풀었으면 푼 뒤 값이다. 함수가 배율을 바꿨나와 함께 10판 확인(authoring-game-wins)이 원래 속도만 센다 */
  배율: number | null;
  배율바꿈: boolean;
  /** 명령의 답을 못 받은 일 — 게임이 실패로 답한 것과 다르다(팜 거절 · 시간 초과 · 끊김) */
  통신오류: string | null;
  입력못놓음: boolean;
  /** 함수가 도는 동안 남긴 화면 — 초는 함수 시작부터. 안 켜면 빈 목록 */
  도중화면: 도중화면[];
  /** 실제로 쓴 도중 화면 간격(ms) — 한도 안에 40장이 다 들어가게 넓혔을 수 있다. 안 켰으면 0 */
  도중간격ms: number;
  /** 멈춰 가며 하기 — 멈추고 되읽은 배율(멈추기를 안 했으면 없다) */
  멈춘뒤배율?: number | null;
  /** 멈춤 · 풀기에서 AI 가 알아야 할 줄 */
  알림말: string[];
  /** 멈춤 표시가 있는데 못 풀었다 — 10판 확인은 이 판을 안 센다 */
  멈춘채: boolean;
  /** 판 도중 새로 나온 것 · 수가 바뀐 것 — 도중 화면을 켰을 때만 센다 */
  나온것?: 나온것;
  /** 계획으로 해 봤을 때 — 2초마다 읽은 볼값과 처음 어긋난 때 · 그 순간 사진 */
  값기록?: 값기록;
  어긋난사진?: Buffer;
  /** 함수가 끝난 순간 화면의 글자 — "확인" 줄 검사가 읽는다 */
  끝글?: 끝글줄[];
  /** 함수를 부르기 직전의 나아감(덧.출발을 줬을 때) — 못 읽으면 null */
  출발?: number | null;
  /** 부르기 직전 · 도중에 바뀐 · 끝난 순간의 장면 이름 — 맵 정보는 본 장면에만 적는다(authoring-learn-play 맵검사) */
  장면들?: string[];
  /** 함수가 시간 한도(--max · 셸이 끊음)에 끊겼다 — 같은 계획으로 이어 부르면 한 플레이의 앞 조각이다(authoring-learn-check 앞조각들) */
  한도?: true;
  /** 정보 모으기(authoring-game-info)가 웨이브를 넘긴 판에서 이어 부른 기록 — 곳셈이 판으로 안 센다 */
  치트?: true;
  /** 판 중간 멈춤 — 계획의 기대가 깨졌거나 처음 보는 오브젝트가 나와 함수를 끊고 게임을 멈췄다 */
  멈춤?: 멈춤보고;
  멈춤사진?: Buffer;
  /** 판 함수가 보낸 명령의 종류별 시간과 기다림 — 함수가 돌았으면 명령이 0 이어도 남는다 */
  시간표?: 시간표;
  /** 시뮬 순서대로 한 판 — 조작 도우미가 남긴 행동기록 · 다시 계산. 함수가 끊겨도(멈춤 · 한도) 여기까지 한 것이 남는다 */
  따라감?: 따라간기록;
  /** 놓기가 있는 장면인데 심기 지도를 못 만든다고 STAGE 줄에 적어 연 곳과 그 이유(authoring-game-plant-gate) */
  심기지도못만듦?: Array<{ 곳: string; 이유: string }>;
}
