// fun QA 시뮬 리포트 본문. 핵심 숫자 · 난이도 곡선 · 클리어 매트릭스 · 맵 · 인원별 상세 · 자원 공유 비교 · 난이도 역전 (결정 47 · 2026-12-08 사용자 "시안대로")

import { useState } from 'react';

import { type 펀QA리포트, 설치물없음 } from '../authoring/funQa.js';
import type { 시뮬상세 } from '../authoring/funQaSim.js';
import { 난이도곡선 } from '../reporting/difficultyCurve.js';

import { 로드아웃, 웨이브HP, 최적배치, 역할분담, 팀티어, 패배비율 } from './FunQaSimParts.js';
import { 매트릭스칸계산, 맵과인원, 역전쌍계산, 칸찾기, 칸키, 핵심숫자계산 } from './funQaSimView.js';
import { use말 } from './i18n.js';

// "요구 전력 (Required Power)"은 WORDS 의 fun QA 용어다. 요구사항 뜻의 "요구" 가 아니라서 낱말 검사 표시를 단다
const 요구전력말 = {
  최소: '실패한 맵 중 가장 작은 요구 전력 (Required Power)', // words-ok
  곡선: '인원별 최선 작전으로 클리어하는 데 필요한 요구 전력(Required Power, 설치물 발사 속도가 지금의 몇 배여야 하는지)입니다. 1× 선 아래면 현재 전력으로 클리어합니다. 배경 띠는 게임이 표시한 난이도입니다', // words-ok
  // 설치물이 없는 게임은 배수가 캐릭터 공격 간격 · 스킬 · 아이템 재사용 시간을 나눈다(authoring-funqa-design.ts 손배 · 2026-12-20 사용자)
  곡선팀: '인원별 최선 작전으로 클리어하는 데 필요한 요구 전력(Required Power, 캐릭터 공격 · 스킬 · 아이템 재사용 속도가 지금의 몇 배여야 하는지)입니다. 1× 선 아래면 현재 전력으로 클리어합니다. 배경 띠는 게임이 표시한 난이도입니다', // words-ok
  역전: '기획 난이도가 더 쉬운데 요구 전력이 1.2배를 넘게 더 높은 맵 쌍입니다', // words-ok
};

const 전력글 = (p: number): string => (Number.isFinite(p) ? `${p}×` : '>128×');
const 인원수 = (stage: string): number => Number.parseInt(stage.slice(stage.lastIndexOf('@') + 1), 10);

function 숫자({ 값, 이름 }: { 값: string; 이름: string }) {
  return (
    <div className="fqs-kpi">
      <b>{값}</b>
      <span>{이름}</span>
    </div>
  );
}

function 매트릭스({ 리포트, sim, 인원들 }: { 리포트: 펀QA리포트; sim: 시뮬상세; 인원들: number[] }) {
  const t = use말();
  const { 맵들 } = 맵과인원(리포트.stages);
  const 이름 = t('인원별 클리어 매트릭스 (Clear Matrix)');
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('칸마다 그 인원에서 가장 좋은 조합의 결과입니다. 진한 칸은 클리어(숫자는 예상 클리어율), 옅은 칸은 몇 웨이브까지 버텼는지입니다')}</p>
      <div className="fqs-scroll">
        <div className="fqs-matrix" style={{ gridTemplateColumns: `minmax(7em, 1.4fr) repeat(${인원들.length}, minmax(5.5em, 1fr))` }} role="table" aria-label={이름}>
          <div className="fqs-h" role="columnheader" />
          {인원들.map((n) => (
            <div className="fqs-h" role="columnheader" key={n}>{`${n}P`}</div>
          ))}
          {맵들.map((m) => [
            <div className="fqs-m" role="rowheader" key={m.key}>
              {m.name}
              {m.level === null ? null : <small>{m.level}</small>}
            </div>,
            ...인원들.map((n) => {
              const c = 매트릭스칸계산(리포트.stages, sim, 칸키(m.key, n));
              const 키 = `${m.key}-${n}`;
              if (c.종류 === 'none') return <div className="fqs-c" role="cell" key={키}>—</div>;
              if (c.종류 === 'skip') return <div className="fqs-c skip" role="cell" key={키}>{t('추정')}</div>;
              return (
                <div className={c.종류 === 'clear' ? 'fqs-c clear' : 'fqs-c fail'} role="cell" key={키}>
                  {c.종류 === 'clear' ? (c.예상 ? t('예상 클리어율 {율}%', { 율: c.rate }) : t('팀 비교 점수 {점수}', { 점수: c.rate })) : t('{넘김}/{웨이브} 웨이브', { 넘김: c.reached, 웨이브: c.waves })}
                  <small>{c.team}</small>
                </div>
              );
            }),
          ])}
        </div>
      </div>
      <p className="fqs-note">{t('"추정"은 더 적은 인원이 클리어한 맵이라 이 인원도 클리어한다고 본 칸입니다')}</p>
      <p className="fqs-note">{t('예상 클리어율은 최선 작전을 측정한 도우미 실력으로 여러 번 실행해 클리어한 비율입니다. 도우미 실력을 재지 못한 칸은 팀 비교 점수를 보입니다')}</p>
    </section>
  );
}

function 자원공유({ 리포트, sim }: { 리포트: 펀QA리포트; sim: 시뮬상세 }) {
  const t = use말();
  const 이름 = t('자원 공유 비교 (Shared Economy)');
  // 맵마다 가장 많은 인원의 칸. 함께 쓰기를 다시 실행한 칸(1P 가 아닌 칸)만 비교한다
  const 줄 = 맵과인원(리포트.stages).맵들.flatMap((m) => {
    const 칸 = sim.cells.filter((c) => c.stage.startsWith(`${m.key}@`)).sort((a, b) => 인원수(b.stage) - 인원수(a.stage))[0];
    return 칸?.shared ? [{ 맵: m.name, 인원: 인원수(칸.stage), 칸, 함께: 칸.shared.reached }] : [];
  });
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t('기본은 재화를 주운 캐릭터가 각자 쓰는 가정입니다. 같은 최선 작전을 "함께 쓰기"로 다시 실행해 버틴 웨이브를 비교했습니다(맵마다 가장 많은 인원)')}</p>
      <ul className="fqs-legend">
        <li><i style={{ background: 'var(--blue-1)' }} />{t('각자 쓰기')}</li>
        <li><i style={{ background: 'var(--chart-1)' }} />{t('함께 쓰기')}</li>
      </ul>
      {줄.length === 0 ? <p className="fqs-note">{t('비교할 칸이 없습니다')}</p> : null}
      <div className="fqs-rows">
        {줄.map((r) => (
          <div className="fqs-row" key={r.칸.stage}>
            <div className="fqs-name">{`${r.맵} · ${r.인원}P`}</div>
            <div className="fqs-dots" aria-hidden="true">
              <i style={{ left: `calc(${(r.칸.reached / Math.max(1, r.칸.waves)) * 100}% - 6px)`, background: 'var(--blue-1)' }} />
              <i style={{ left: `calc(${(r.함께 / Math.max(1, r.칸.waves)) * 100}% - 6px)`, background: 'var(--chart-1)' }} />
            </div>
            <div className="fqs-val">{`${r.칸.reached} → ${r.함께} / ${r.칸.waves}`}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function 역전({ 리포트 }: { 리포트: 펀QA리포트 }) {
  const t = use말();
  const 이름 = t('난이도 역전 (Difficulty Inversion)');
  const 쌍 = 역전쌍계산(리포트.stages);
  return (
    <section className="fqs-card" aria-label={이름}>
      <h3>{이름}</h3>
      <p className="fqs-sub">{t(요구전력말.역전)}</p>
      {쌍.length === 0 ? <p className="fqs-note">{t('역전된 맵이 없습니다')}</p> : null}
      <ul className="fqs-pairs">
        {쌍.slice(0, 20).map((p) => (
          <li key={`${p.쉬운.이름}|${p.어려운.이름}`}>
            {`${p.쉬운.이름} (${p.쉬운.난이도}) ${전력글(p.쉬운.전력)} > ${p.어려운.이름} (${p.어려운.난이도}) ${전력글(p.어려운.전력)}`}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FunQaSim({ 리포트, sim }: { 리포트: 펀QA리포트; sim: 시뮬상세 }) {
  const t = use말();
  const { 맵들, 인원들 } = 맵과인원(리포트.stages);
  const 처음맵 = 맵들[0]?.key ?? '';
  const [맵, set맵] = useState(처음맵);
  // 처음엔 첫 맵에서 시뮬한 칸이 있는 가장 큰 인원을 보인다
  const [인원, set인원] = useState(() => [...인원들].reverse().find((n) => 칸찾기(sim, 칸키(처음맵, n)) !== undefined) ?? 인원들.at(-1) ?? 1);
  const 숫자들 = 핵심숫자계산(리포트.stages, sim);
  // 설치물이 없는 게임은 심은 자리 · 로드아웃이 늘 비어 [최적 배치] · [로드아웃 순위]가 빈 칸만 보여 숨긴다
  const 팀HP = 설치물없음(리포트);
  const 큰인원 = 인원들.at(-1) ?? 1;
  const 키 = 칸키(맵, 인원);
  const 칸 = 칸찾기(sim, 키);
  const 맵틀 = sim.maps.find((m) => m.key === 맵);
  const 칸없음 = 매트릭스칸계산(리포트.stages, sim, 키).종류 === 'none' ? t('이 맵은 이 인원으로 시뮬레이션하지 않았습니다') : t('더 작은 인원이 클리어해 건너뛴 칸입니다');
  return (
    <div className="fqs">
      <div className="fqs-kpis">
        <숫자 값={숫자들.혼자 === null ? '—' : String(숫자들.혼자)} 이름={t('혼자(1P) 클리어한 맵')} />
        <숫자 값={String(숫자들.안에)} 이름={t('{인원}명 안에 클리어한 맵', { 인원: 큰인원 })} />
        <숫자 값={String(숫자들.실패)} 이름={t('{인원}명도 실패한 맵', { 인원: 큰인원 })} />
        <숫자 값={숫자들.최소전력 === null ? '—' : `${숫자들.최소전력}×`} 이름={t(요구전력말.최소)} />
      </div>

      <section className="fqs-card" aria-label={t('난이도 곡선 (Difficulty Curve)')}>
        <h3>{t('난이도 곡선 (Difficulty Curve)')}</h3>
        <p className="fqs-sub">{t(팀HP ? 요구전력말.곡선팀 : 요구전력말.곡선)}</p>
        <div className="fqs-scroll">
          <div className="fqs-curve" dangerouslySetInnerHTML={{ __html: 난이도곡선(리포트.stages) }} />
        </div>
      </section>

      <매트릭스 리포트={리포트} sim={sim} 인원들={인원들} />

      <section className="fqs-card" aria-label={t('맵별 상세')}>
        <h3>{t('맵별 상세')}</h3>
        <div className="fqs-controls">
          <select aria-label={t('맵')} value={맵} onChange={(e) => set맵(e.target.value)}>
            {맵들.map((m, i) => (
              <option key={m.key} value={m.key}>{`${i + 1} ${m.name}${m.level === null ? '' : ` · ${m.level}`}`}</option>
            ))}
          </select>
          <div className="fqs-seg" role="group" aria-label={t('인원')}>
            {인원들.map((n) => (
              <button key={n} type="button" aria-pressed={n === 인원} onClick={() => set인원(n)}>{`${n}P`}</button>
            ))}
          </div>
        </div>
      </section>

      {칸 === undefined ? (
        <p className="fqs-skipnote">{칸없음}</p>
      ) : (
        // key 로 칸이 바뀔 때 로드아웃의 캐릭터 선택도 처음으로 돌아간다
        <div key={키} className="fqs-two">
          <팀티어 칸={칸} />
          <웨이브HP 칸={칸} baseHp={맵틀?.baseHp ?? 1} 팀HP={팀HP} />
          <패배비율 칸={칸} />
          {팀HP ? null : <최적배치 맵={맵틀} 칸={칸} />}
          <역할분담 칸={칸} />
          {팀HP ? null : <로드아웃 칸={칸} 인원={인원} />}
        </div>
      )}

      <자원공유 리포트={리포트} sim={sim} />
      <역전 리포트={리포트} />
    </div>
  );
}
