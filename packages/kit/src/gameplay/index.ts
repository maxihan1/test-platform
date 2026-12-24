// 게임플레이 시뮬레이션 · 순서 찾기 · 순서대로 하기의 입구 — 작성 스크립트(계산기 · 게이트 · 조작 도우미)가 여기서 가져온다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ④ · 「게임플레이」)
// 케이스 도우미는 여기가 아니라 `@platform/kit/parts` 의 `순서대로` 만 쓴다(공통/2-명세선언 「Page Object 파일」 가져오기 제한)
export * from './simInput.js';
export * from './sim.js';
export * from './simSearch.js';
export * from './hand.js';
export * from './habit.js';
export * from './followPlan.js';
export * from './follow.js';
export * from './followWalk.js';
export * from './followEntry.js';
export * from './followEyes.js';
export * from './play.js';
export * from './world.js';
export * from './grid.js';
// followWalk 의 타입 길내기(두 점 → 거쳐 갈 점 함수)와 이름이 겹친다 — 입구로는 격자 함수를 낸다. 그 타입은 follow.ts 가 followWalk 에서 바로 가져간다
export { 길내기 } from './grid.js';
export * from './simMulti.js';
export * from './monte.js';
export * from './simHeuristic.js';
export * from './mapWalk.js';
export * from './mapWalkGrid.js';
