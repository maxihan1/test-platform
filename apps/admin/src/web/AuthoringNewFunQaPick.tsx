// [Fun QA] › [측정]의 맵 · 인원 칸 — 시뮬레이션할 맵과 인원을 여러 개 선택하고 예상 소요 시간을 보인다 (도메인/작성-통로 §7 params.maps · players)

import { useState } from 'react';

import { api, type FunQa선택지 } from './api.js';
import { 단계머리 } from './AuthoringNewSteps.js';
import { use말, type 값들 } from './i18n.js';
import { useAsync } from './ui.js';

// ponytail: CAT 측정 고정값. 다른 게임 측정이 쌓이면 지난 측정 시간으로 변경한다
// 맵 하나를 시뮬 프로세스 하나가 실행하는 분(인원별). 2026-12-18 측정 16928 은 맵 10곳을 프로세스 4개가 426분에 실행했다(세 번에 나눠 맵 하나 1P~4P 약 142분). 인원별 비율은 2026-12-08 측정 그대로다
const 인원별분 = [4.4, 16.1, 42.4, 79.0];
// 규칙 확인을 안 한 측정은 손 표본이 없어 몬테카를로 없이 탐색만 한다(scripts/authoring-funqa-sim.ts 칸채우기). 탐색만 실행한 2026-12-08 측정 값이다
const 인원별탐색분 = [1.35, 4.96, 13.05, 24.3];
const 동시실행 = 4;
// 2026-12-18 측정 16928(34분)과 2026-12-20 측정 16931(46분)의 평균
const 엔진설계분 = 40;
// 규칙 확인 · 실제 플레이는 세션 상한이 있다(scripts/authoring-funqa-check.ts 규칙확인값.마감ms 60분, scripts/authoring-funqa-real.ts 실제마감ms 최대 240분)
const 규칙확인맵당분 = 5.5;
const 규칙확인상한분 = 60;
const 실제플레이칸당분 = 4.3;
const 실제플레이상한분 = 240;

/**
 * 엔진 설계 + 시뮬레이션. 시뮬레이션은 맵마다 프로세스 하나를 동시 실행 수만큼 나눠 실행하므로(scripts/authoring-funqa.ts 맵나눠실행)
 * 맵 수 ÷ 동시 실행 수를 올림한 횟수 × 선택한 인원별 분의 합이다. 플레이(규칙 확인을 하는 측정)면 몬테카를로를 포함한 분에 규칙 확인 · 실제 플레이를 더한다. 5P 이상은 마지막 값을 쓴다
 */
export function 예상분(맵수: number, 인원들: readonly number[], 플레이 = false): number {
  const 표 = 플레이 ? 인원별분 : 인원별탐색분;
  const 합 = 인원들.reduce((s, n) => s + 표[Math.min(n, 표.length) - 1]!, 0);
  const 시뮬 = 엔진설계분 + Math.ceil(맵수 / 동시실행) * 합;
  if (!플레이) return 시뮬;
  return 시뮬 + Math.min(맵수 * 규칙확인맵당분, 규칙확인상한분) + Math.min(맵수 * 인원들.length * 실제플레이칸당분, 실제플레이상한분);
}

export function 분글(분: number, t: (키: string, 값?: 값들) => string): string {
  const 올림 = Math.max(1, Math.round(분));
  return 올림 < 60 ? t('약 {분}분', { 분: 올림 }) : t('약 {시간}시간 {분}분', { 시간: Math.floor(올림 / 60), 분: 올림 % 60 });
}

export interface 펀QA선택 {
  /** GET /api/authoring/funqa 의 canStart. 읽는 중이거나 못 읽으면 false */
  가능: boolean;
  옵션: FunQa선택지 | undefined;
  맵들: string[];
  인원들: number[];
  set맵들: (v: string[]) => void;
  set인원들: (v: number[]) => void;
}

/**
 * 게임만 fun QA 선택지를 읽는다. 읽기에 실패하면 막아 둔다 — 서버도 문턱(FUNQA_NEEDS_FEATURE)을 다시 본다 (도메인/게임 결정 42).
 * 처음 상태는 맵 전부 · 인원은 첫 값 하나다. 값은 늘 선택지 순서로 낸다
 */
export function use펀QA선택(service: string, 게임: boolean): 펀QA선택 {
  const 읽음 = useAsync(async () => (게임 ? await api.getFunQa(service) : null), [service, 게임]);
  const [맵, set맵] = useState<string[] | null>(null);
  const [인원, set인원] = useState<number[] | null>(null);
  const 가능 = 읽음.data?.canStart === true;
  const 옵션 = 읽음.data?.options;
  if (옵션 === undefined) return { 가능, 옵션, 맵들: [], 인원들: [], set맵들: set맵, set인원들: set인원 };
  return {
    가능,
    옵션,
    맵들: 옵션.maps.map((m) => m.key).filter((k) => (맵 === null ? true : 맵.includes(k))),
    인원들: 옵션.players.filter((n) => (인원 === null ? n === 옵션.players[0] : 인원.includes(n))),
    set맵들: set맵,
    set인원들: set인원,
  };
}

export function 맵인원칸({ 선택, 플레이 }: { 선택: 펀QA선택; 플레이: boolean }) {
  const t = use말();
  const 옵션 = 선택.옵션;
  if (옵션 === undefined) return null;
  const 전부 = 옵션.maps.map((m) => m.key);
  const 난이도들 = [...new Set(옵션.maps.flatMap((m) => (m.level === null ? [] : [m.level])))];
  const 바꾼다 = (key: string, 켬: boolean) => 선택.set맵들(전부.filter((k) => (k === key ? 켬 : 선택.맵들.includes(k))));
  const 난이도누름 = (level: string) => {
    const 그맵 = 옵션.maps.filter((m) => m.level === level).map((m) => m.key);
    const 다켜짐 = 그맵.every((k) => 선택.맵들.includes(k));
    선택.set맵들(전부.filter((k) => (그맵.includes(k) ? !다켜짐 : 선택.맵들.includes(k))));
  };
  const 비었다 = 선택.맵들.length === 0 || 선택.인원들.length === 0;
  return (
    <>
      <단계머리 제목={t('맵 · 인원 선택')} 설명={t('fun QA 가 시뮬레이션할 맵과 인원을 선택합니다. 여러 개를 함께 선택할 수 있습니다')} />
      <section className="wiz-fq-sec">
        <div className="wiz-fq-head">
          <strong>{t('맵')}</strong>
          <span className="wiz-fq-count">{t('{선택}곳 선택 · {전체}곳 중', { 선택: 선택.맵들.length, 전체: 전부.length })}</span>
          <button type="button" className="btn ghost" onClick={() => 선택.set맵들(전부)}>
            {t('전체 선택')}
          </button>
          <button type="button" className="btn ghost" onClick={() => 선택.set맵들([])}>
            {t('전체 해제')}
          </button>
        </div>
        {난이도들.length === 0 ? null : (
          <div className="wiz-fq-levels" role="group" aria-label={t('난이도로 선택')}>
            <span>{t('난이도로 선택')}</span>
            {난이도들.map((level) => (
              <button
                key={level}
                type="button"
                className="wiz-fq-chip"
                aria-pressed={옵션.maps.filter((m) => m.level === level).every((m) => 선택.맵들.includes(m.key))}
                onClick={() => 난이도누름(level)}
              >
                {level}
              </button>
            ))}
          </div>
        )}
        <ul className="wiz-fq-maps">
          {옵션.maps.map((m) => (
            <li key={m.key}>
              <label className="wiz-fq-map">
                <input type="checkbox" checked={선택.맵들.includes(m.key)} onChange={(e) => 바꾼다(m.key, e.target.checked)} />
                <span className="wiz-fq-name">
                  <strong>{m.name}</strong>
                  <small className="mono">{m.key}</small>
                </span>
                {m.level === null ? null : <span className="wiz-fq-level">{m.level}</span>}
              </label>
            </li>
          ))}
        </ul>
      </section>
      <section className="wiz-fq-sec">
        <div className="wiz-fq-head">
          <strong>{t('인원')}</strong>
        </div>
        <div className="wiz-fq-players">
          {옵션.players.map((n) => (
            <label key={n} className="wiz-fq-player">
              <input
                type="checkbox"
                checked={선택.인원들.includes(n)}
                onChange={(e) => 선택.set인원들(옵션.players.filter((p) => (p === n ? e.target.checked : 선택.인원들.includes(p))))}
              />
              <span>{n}P</span>
            </label>
          ))}
        </div>
        <small className="wiz-new-hint">{t('인원마다 캐릭터 조합을 모두 시뮬레이션합니다')}</small>
      </section>
      <div className="wiz-new-note" role="status">
        <strong>
          {비었다
            ? t('선택한 맵 또는 인원이 없습니다')
            : t('맵 {맵}곳 × 인원 {인원}개 · 예상 소요 시간 {시간}', { 맵: 선택.맵들.length, 인원: 선택.인원들.length, 시간: 분글(예상분(선택.맵들.length, 선택.인원들, 플레이), t) })}
        </strong>
        <small>
          {플레이
            ? t('예상 시간은 2026-12-18 CAT 측정의 단계별 소요 시간으로 계산한 값입니다. 엔진 싱크 95% 미만인 맵은 시뮬레이션하지 않아 더 짧아질 수 있습니다')
            : t('예상 시간은 CAT 측정의 엔진 설계 · 시뮬레이션 소요 시간으로 계산한 값입니다')}
        </small>
      </div>
    </>
  );
}
