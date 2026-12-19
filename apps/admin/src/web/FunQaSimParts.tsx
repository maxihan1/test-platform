// fun QA 시뮬 화면의 칸 하나(맵 · 인원)에 딸린 구획. 팀 구성 티어 · 웨이브별 거점 HP(설치물이 없는 게임은 팀 HP) · 웨이브별 패배 비율 · 최적 배치 · 역할 분담 · 로드아웃 순위 (결정 47 · 48)

import { useState } from 'react';

import type { 시뮬맵, 시뮬칸 } from '../authoring/funQaSim.js';
import { 선색 } from '../reporting/difficultyCurve.js';

import { 배치계산, 팀순서 } from './funQaSimView.js';
import { use말 } from './i18n.js';

const 색 = (cat: number): string => 선색[cat % 선색.length] ?? 'currentColor';
const 행동색 = [...선색, 'var(--chart-2)'];
const 오차 = 14;

function 막대줄({ 이름, 비율, 강, 값 }: { 이름: string; 비율: number; 강: boolean; 값: string }) {
  return (
    <div className="fqs-row">
      <div className="fqs-name">{이름}</div>
      <div className="fqs-track" aria-hidden="true">
        <i className={강 ? 'strong' : 'pale'} style={{ width: `${Math.max(1, Math.min(100, 비율))}%` }} />
      </div>
      <div className="fqs-val">{값}</div>
    </div>
  );
}

export function 팀티어({ 칸 }: { 칸: 시뮬칸 }) {
  const t = use말();
  const 팀들 = [...칸.teams].sort(팀순서).slice(0, 10);
  return (
    <section className="fqs-card" aria-label={t('팀 구성 티어 (Team Comp Tier)')}>
      <h3>{t('팀 구성 티어 (Team Comp Tier)')}</h3>
      <p className="fqs-sub">{t('이 인원의 조합을 팀 비교 점수 순서로 상위 10개까지 보입니다. 진한 막대는 클리어한 조합의 팀 비교 점수, 옅은 막대는 실패한 조합이 버틴 웨이브 비율입니다. 팀 비교 점수는 최선 작전의 값을 하나씩 흔들어 여러 번 실행해 클리어한 비율이라 예상 클리어율과 다를 수 있습니다')}</p>
      <div className="fqs-rows">
        {팀들.map((팀) => {
          const 이김 = 팀.result !== 'fail';
          return (
            <막대줄
              key={팀.team.join('|')}
              이름={팀.team.join(' · ')}
              비율={팀.result === 'skip' ? 100 : 이김 ? 팀.rate : (팀.reached / Math.max(1, 칸.waves)) * 100}
              강={이김}
              값={
                팀.result === 'skip'
                  ? t('클리어(추정)')
                  : 이김
                    ? t('팀 비교 점수 {점수}', { 점수: 팀.rate })
                    : t('{넘김}/{웨이브} · {전력}', { 넘김: 팀.reached, 웨이브: 칸.waves, 전력: 팀.power === null ? '>128×' : `${팀.power}×` })
              }
            />
          );
        })}
      </div>
    </section>
  );
}

// 설치물이 없는 게임(보스전처럼 캐릭터가 쓰러지면 지는 게임)은 지킬 거점이 없어 팀 HP 로 부른다(2026-12-20 사용자 · WORDS fun QA 표)
const HP말 = {
  거점: {
    이름: '웨이브별 거점 HP (Base HP per Wave)',
    설명: '최선 작전에서 웨이브가 완료될 때 남은 거점 체력입니다(최대 {최대}). 0 으로 떨어진 점이 실패한 웨이브입니다',
    그림: '웨이브별 남은 거점 체력',
    점: '{웨이브}웨이브 · 거점 HP {체력}',
  },
  팀: {
    이름: '웨이브별 팀 HP (Team HP per Wave)',
    설명: '최선 작전에서 웨이브가 완료될 때 남은 팀 체력입니다(최대 {최대}). 0 으로 떨어진 점이 실패한 웨이브입니다',
    그림: '웨이브별 남은 팀 체력',
    점: '{웨이브}웨이브 · 팀 HP {체력}',
  },
};

export function 웨이브HP({ 칸, baseHp, 팀HP }: { 칸: 시뮬칸; baseHp: number; 팀HP: boolean }) {
  const t = use말();
  const 말 = 팀HP ? HP말.팀 : HP말.거점;
  const [W, H, L, R, T, B] = [400, 200, 36, 12, 12, 28];
  const n = 칸.hp.length;
  const x = (i: number): number => L + (n > 1 ? (i / (n - 1)) * (W - L - R) : 0);
  const y = (v: number): number => T + (1 - Math.max(0, Math.min(baseHp, v)) / baseHp) * (H - T - B);
  const 이름 = t(말.이름);
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t(말.설명, { 최대: baseHp })}</p>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t(말.그림)} fill="currentColor" className="fqs-svg">
        {[0, baseHp / 2, baseHp].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity="0.12" />
            <text x={L - 6} y={y(v) + 4} fontSize="11" textAnchor="end">{Math.round(v)}</text>
          </g>
        ))}
        {칸.hp.map((_, i) => (
          <text key={i} x={x(i)} y={H - 10} fontSize="11" textAnchor="middle">{i + 1}</text>
        ))}
        <path d={칸.hp.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={색(0)} strokeWidth="2" />
        {칸.hp.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={v <= 0 ? 5 : 3.5} fill={v <= 0 ? 'var(--panel)' : 색(0)} stroke={색(0)} strokeWidth="2">
            <title>{t(말.점, { 웨이브: i + 1, 체력: v })}</title>
          </circle>
        ))}
      </svg>
    </section>
  );
}

const 퍼센트 = (v: number): string => `${Math.round(v * 1000) / 10}%`;

/** 몬테카를로 칸만 — 웨이브마다 진 회차 비율과 클리어 비율. 비율 사이를 비교하기 쉽게 가장 큰 줄 기준으로 막대를 늘인다 (결정 48) */
export function 패배비율({ 칸 }: { 칸: 시뮬칸 }) {
  const t = use말();
  const mc = 칸.mc;
  if (mc === undefined) return null;
  const 클리어 = mc.wins / mc.runs;
  const 줄 = [...mc.waveLoss.map((v, i) => ({ 이름: t('{웨이브}웨이브에서 패배', { 웨이브: i + 1 }), v, 강: false })), { 이름: t('클리어'), v: 클리어, 강: true }];
  const 큰 = Math.max(...줄.map((r) => r.v)) || 1;
  const 이름 = t('웨이브별 패배 비율 (Wave Loss Rate)');
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('최선 작전을 측정한 도우미 실력으로 {회}회 실행해 어느 웨이브에서 졌는지 집계했습니다', { 회: mc.runs })}</p>
      <div className="fqs-rows">
        {줄.map((r) => (
          <막대줄 key={r.이름} 이름={r.이름} 비율={(r.v / 큰) * 100} 강={r.강} 값={퍼센트(r.v)} />
        ))}
      </div>
    </section>
  );
}

/** 2P 이상 칸은 캐릭터가 여럿이라 번호를 붙이고, 1P 칸은 한 줄이라 이름만 쓴다 */
const 캐릭터글 = (t: ReturnType<typeof use말>, 칸: 시뮬칸, a: { cat: number; name: string }): string => (칸.actions.length > 1 ? t('{번호}번 {이름}§fun QA', { 번호: a.cat + 1, 이름: a.name }) : a.name);

export function 최적배치({ 맵, 칸 }: { 맵: 시뮬맵 | undefined; 칸: 시뮬칸 }) {
  const t = use말();
  const [W, H] = [400, 320];
  const 틀 = 배치계산(맵, 칸, W, H, 16);
  const 이름 = t('최적 배치 (Optimal Placement)');
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('이 인원의 최선 팀이 심은 자리입니다. 회색 선은 적이 오는 길, 짙은 원은 거점, 점 크기는 키운 레벨, 색은 심은 캐릭터입니다')}</p>
      <ul className="fqs-legend">
        {칸.actions.map((a) => (
          <li key={`${a.cat}-${a.name}`}>
            <i style={{ background: 색(a.cat) }} />
            {캐릭터글(t, 칸, a)}
          </li>
        ))}
      </ul>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={t('길과 거점 위에 설치물 배치')} className="fqs-svg fqs-map">
        {틀.길.map((d) => (
          <path key={d} d={d} fill="none" stroke="var(--chart-3)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
        ))}
        {틀.거점 === null ? null : <circle cx={틀.거점.x} cy={틀.거점.y} r="9" fill="var(--ink)" />}
        {틀.점.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={색(p.cat)} stroke="var(--panel)" strokeWidth="2">
            <title>{t('{종류} · 레벨 {레벨}', { 종류: p.kind, 레벨: p.level })}</title>
          </circle>
        ))}
      </svg>
      {틀.점.length === 0 ? <p className="fqs-note">{t('심은 설치물이 없습니다')}</p> : null}
    </section>
  );
}

const 행동이름 = ['공격', '심기', '키우기', '먹이', '줍기'] as const;

export function 역할분담({ 칸 }: { 칸: 시뮬칸 }) {
  const t = use말();
  const 합 = (a: 시뮬칸['actions'][number]): number => a.attack + a.plant + a.grow + a.feed + a.pick;
  const 최대 = Math.max(1, ...칸.actions.map(합));
  const 이름 = t('역할 분담 (Role Split)');
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('최선 작전에서 캐릭터마다 한 행동 횟수입니다. 역할과 맡은 길은 시뮬이 찾은 값입니다')}</p>
      <ul className="fqs-legend">
        {행동이름.map((h, i) => (
          <li key={h}>
            <i style={{ background: 행동색[i] }} />
            {t(h)}
          </li>
        ))}
      </ul>
      <div className="fqs-rows">
        {칸.actions.map((a) => (
          <div className="fqs-row" key={`${a.cat}-${a.name}`}>
            <div className="fqs-name">
              {캐릭터글(t, 칸, a)} · {a.role} · {a.lane}
            </div>
            <div className="fqs-track" aria-hidden="true">
              <span className="fqs-stack" style={{ width: `${(합(a) / 최대) * 100}%` }}>
                {[a.attack, a.plant, a.grow, a.feed, a.pick].map((n, i) => (n > 0 ? <span key={i} style={{ flex: n, background: 행동색[i] }} /> : null))}
              </span>
            </div>
            <div className="fqs-val">{t('공격 {공격} · 심기 {심기}', { 공격: a.attack, 심기: a.plant })}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function 로드아웃({ 칸, 인원 }: { 칸: 시뮬칸; 인원: number }) {
  const t = use말();
  // 1P 칸은 팀(캐릭터)마다 한 줄이고 cat 이 모두 같아 cat 이 아니라 줄 순서로 고른다
  const [순서, set순서] = useState(0);
  const 이름 = t('로드아웃 순위 (Loadout Ranking)');
  const 고른 = Math.min(순서, 칸.loadouts.length - 1);
  const 줄 = 칸.loadouts[고른];
  const 순위 = 줄 === undefined ? [] : [...줄.ranks].sort((a, b) => Number(b.clear) - Number(a.clear) || b.rate - a.rate || b.reached - a.reached);
  const 일등 = 순위[0];
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('팀과 다른 캐릭터는 그대로 두고, 한 캐릭터의 설치물 조합만 변경해 다시 찾은 결과입니다. 숫자는 팀 비교 점수입니다. "≈1위"는 1위와 점수 차이가 오차({오차}) 안입니다', { 오차 })}</p>
      {줄 === undefined ? (
        <p className="fqs-note">{t('이 칸의 로드아웃 비교가 없습니다')}</p>
      ) : (
        <>
          <select aria-label={t('캐릭터')} value={고른} onChange={(e) => set순서(Number(e.target.value))}>
            {칸.loadouts.map((l, i) => (
              <option key={i} value={i}>
                {인원 >= 2 ? t('{이름} ({번호}번)', { 이름: l.name, 번호: l.cat + 1 }) : l.name}
              </option>
            ))}
          </select>
          <div className="fqs-rows">
            {순위.map((r, i) => (
              <막대줄
                key={r.loadout}
                이름={r.loadout}
                비율={r.clear ? r.rate : (r.reached / Math.max(1, 칸.waves)) * 100}
                강={r.clear}
                값={
                  r.clear
                    ? t('팀 비교 점수 {점수}', { 점수: r.rate }) + (i > 0 && 일등?.clear === true && 일등.rate - r.rate <= 오차 ? ` ${t('≈1위')}` : '')
                    : t('{넘김}/{웨이브} 웨이브', { 넘김: r.reached, 웨이브: 칸.waves })
                }
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
