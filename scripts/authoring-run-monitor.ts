// 한 건 처리에 작성 모니터링을 잇는다 — 모니터 · 요구사항 · 실행 확인 집계를 만들어 진척 재기와 30초 신호에 건다 (도메인/작성 §7 「작성 모니터링」)
// authoring-run 이 300줄을 넘어 따로 뒀다

import type { 박동 } from './authoring-heartbeat.js';
import type { 원장 } from './authoring-ledger.js';
import type { 기준결정 } from './authoring-ledger-check.js';
import { 뒤에도나 } from './authoring-main-handoff.js';
import { 모니터, 자리대기 } from './authoring-monitor.js';
import { 실행집계기, 요구집계기 } from './authoring-monitor-count.js';
import { type 가릴것, type 진척, 가리기 } from './authoring-progress.js';
import { 자리폴더 } from './authoring-slot.js';

export function 모니터잇기(o: {
  박동: 박동;
  기본재기: () => 진척;
  단계초들: () => { name: string; sec: number }[];
  비밀: 가릴것;
  트리: string;
  임시: string;
  서비스: string;
  폴더: string;
  원장: 원장 | { 없음: string };
  기준: 기준결정;
  맡은?: readonly string[];
  이어서: boolean;
  /** 지금까지의 기획서와 다름 목록(앱 · 게임 작성) */
  다름?: () => 진척['specDiffers'];
}) {
  const 손 = 모니터({ 가리기: (글) => 가리기(글, o.비밀), 자리대기: () => 자리대기(o.트리, 자리폴더), ...(o.이어서 ? { 처음이유: '이어서 작성' } : {}) });
  const 요구 = 요구집계기({ 트리: o.트리, 서비스: o.서비스, 폴더: o.폴더, 원장: o.원장, 기준: o.기준, ...(o.맡은 === undefined ? {} : { 맡은: o.맡은 }) });
  const 실행 = 실행집계기(o.임시, { 결과: 손.결과, 한가함: () => 손.한가함() && !뒤에도나(o.임시), 트리: o.트리 });
  const 재기 = (): 진척 => {
    const [steps, requirements, run, specDiffers] = [o.단계초들(), 요구(), 실행(), o.다름?.()];
    return { ...o.기본재기(), ...손.진척(), ...(steps.length === 0 ? {} : { steps }), ...(requirements === undefined ? {} : { requirements }), ...(run === undefined ? {} : { run }), ...(specDiffers === undefined ? {} : { specDiffers }) };
  };
  // 자식 밖 신호는 기다리는 동안만 진척을 싣는다(게임 학습이 PC 를 비켜 줄 때) — 그래야 화면 대기 칸이 보인다
  o.박동.기록붙이기(손, () => (손.진척().waiting === undefined ? undefined : { ...재기(), childRunning: false }));
  return { 모니터손: 손, 재기 };
}
