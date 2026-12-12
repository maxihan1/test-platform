// fun QA 리포트의 [게임 규칙] 탭. 시뮬레이션이 믿고 쓴 것(엔진 싱크 · 사람 기록 비교 · 도우미 실력 · 게임 규칙)을 보인다 (도메인/게임-플레이 "게임 규칙 배우기" · 결정 48)

import { useState } from 'react';

import type { 펀QA리포트 } from '../authoring/funQa.js';
import type { 시뮬배움, 시뮬상세 } from '../authoring/funQaSim.js';

import { 맵과인원, 칸찾기 } from './funQaSimView.js';
import { use말 } from './i18n.js';

const 싱크기준 = 0.95;
const 퍼센트 = (v: number): string => `${Math.round(v * 1000) / 10}%`;
const 상태말 = { code: '게임 코드', measured: '측정 확인', assumed: '추정' } as const;

function 엔진싱크({ learn, 이름 }: { learn: 시뮬배움; 이름: (맵: string) => string }) {
  const t = use말();
  const 제목 = t('엔진 싱크 (Engine Sync)');
  return (
    <section className="fqs-card" aria-label={제목}>
      <h3>{제목}</h3>
      <p className="fqs-sub">{t('규칙 확인 측정에서 Windows PC 로 맵마다 한 번 플레이한 기록을 시뮬레이션이 얼마나 똑같이 재현하는지입니다. 95% 미만인 맵은 시뮬레이션 결과를 그만큼 덜 믿어야 합니다')}</p>
      <div className="fqs-scroll">
        <table className="fq-table">
          <thead>
            <tr>
              <th>{t('맵')}</th>
              <th className="num">{t('엔진 싱크')}</th>
              <th className="num">{t('사람 기록 엔진 싱크')}</th>
              <th>{t('측정하지 못한 이유')}</th>
            </tr>
          </thead>
          <tbody>
            {learn.maps.map((m) => (
              <tr key={m.map}>
                <td>{이름(m.map)}</td>
                <td className={m.sync !== null && m.sync < 싱크기준 ? 'num fqs-low' : 'num'}>{m.sync === null ? '—' : 퍼센트(m.sync)}</td>
                <td className={m.refSync !== null && m.refSync < 싱크기준 ? 'num fqs-low' : 'num'}>{m.refSync === null ? '—' : 퍼센트(m.refSync)}</td>
                <td className="fq-line">{m.why ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fqs-note">{t('사람 기록 엔진 싱크는 사람이 직접 플레이한 기록을 같은 시뮬레이션으로 재현한 값입니다. 사람 기록이 없는 맵은 — 입니다')}</p>
    </section>
  );
}

function 사람비교({ 리포트, sim, learn }: { 리포트: 펀QA리포트; sim: 시뮬상세; learn: 시뮬배움 }) {
  const t = use말();
  const 제목 = t('사람 기록과 비교 (Reference)');
  const AI율 = (key: string): string => {
    const mc = 칸찾기(sim, key)?.mc;
    const s = 리포트.stages.find((x) => x.key === key);
    if (mc !== undefined) return 퍼센트(mc.wins / mc.runs);
    return s === undefined || s.plays === 0 ? '—' : 퍼센트(s.cleared / s.plays);
  };
  return (
    <section className="fqs-card" aria-label={제목}>
      <h3>{제목}</h3>
      <p className="fqs-sub">{t('사람이 찾은 최선 작전의 클리어율과 AI 가 찾은 최선 작전의 클리어율을 칸마다 비교합니다')}</p>
      {learn.reference.length === 0 ? (
        <p className="fqs-note">{t('비교할 사람 플레이 기록이 없습니다')}</p>
      ) : (
        <div className="fqs-scroll">
          <table className="fq-table">
            <thead>
              <tr>
                <th>{t('맵 · 인원')}</th>
                <th className="num">{t('AI 클리어율')}</th>
                <th className="num">{t('사람 클리어율')}</th>
                <th>{t('사람 작전')}</th>
              </tr>
            </thead>
            <tbody>
              {learn.reference.map((r) => (
                <tr key={r.stage}>
                  <td>{리포트.stages.find((s) => s.key === r.stage)?.name ?? r.stage}</td>
                  <td className="num">{AI율(r.stage)}</td>
                  <td className="num">{퍼센트(r.clear)}</td>
                  <td className="fq-line">{r.plan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function 도우미실력({ learn }: { learn: 시뮬배움 }) {
  const t = use말();
  const 제목 = t('도우미 실력 (Helper Skill)');
  return (
    <section className="fqs-card" aria-label={제목}>
      <h3>{제목}</h3>
      <p className="fqs-sub">{t('규칙 확인 측정에서 조작 도우미가 행동마다 몇 번 해냈고 한 번에 몇 초 걸렸는지입니다. 예상 클리어율은 이 실력으로 최선 작전을 여러 번 실행해 냅니다')}</p>
      {learn.hand.length === 0 ? (
        <p className="fqs-note">{t('규칙 확인 측정을 하지 않아 도우미 실력이 없습니다')}</p>
      ) : (
        <div className="fqs-scroll">
          <table className="fq-table">
            <thead>
              <tr>
                <th>{t('행동')}</th>
                <th className="num">{t('해낸 비율')}</th>
                <th className="num">{t('소요 시간(가운데값)')}</th>
              </tr>
            </thead>
            <tbody>
              {learn.hand.map((h) => (
                <tr key={h.action}>
                  <td>{h.action}</td>
                  <td className={h.tries > 0 && h.ok === 0 ? 'num fqs-low' : 'num'}>{`${h.ok}/${h.tries} · ${h.tries === 0 ? '—' : 퍼센트(h.ok / h.tries)}`}</td>
                  <td className="num">{t('{초}초', { 초: Math.round(h.sec * 100) / 100 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function 규칙표({ learn, 맵들 }: { learn: 시뮬배움; 맵들: { key: string; name: string }[] }) {
  const t = use말();
  const [맵, set맵] = useState(맵들[0]?.key ?? '');
  const 줄 = learn.rules.filter((r) => r.map === null || r.map === 맵);
  const 수 = (s: keyof typeof 상태말): number => 줄.filter((r) => r.status === s).length;
  const 제목 = t('게임 규칙 (Game Rules)');
  return (
    <section className="fqs-card" aria-label={제목}>
      <h3>{제목}</h3>
      <p className="fqs-sub">{t('시뮬레이션이 따르는 규칙입니다. 게임 코드는 게임 코드에서 읽은 규칙, 측정 확인은 규칙 확인 측정 기록으로 확인한 규칙, 추정은 아직 근거로 확인하지 못한 규칙입니다')}</p>
      <div className="fqs-controls">
        <select aria-label={t('맵')} value={맵} onChange={(e) => set맵(e.target.value)}>
          {맵들.map((m, i) => (
            <option key={m.key} value={m.key}>{`${i + 1} ${m.name}`}</option>
          ))}
        </select>
        <small className="fqs-note">{t('게임 코드 {코드} · 측정 확인 {측정} · 추정 {추정}', { 코드: 수('code'), 측정: 수('measured'), 추정: 수('assumed') })}</small>
      </div>
      <div className="fqs-scroll">
        <table className="fq-table">
          <thead>
            <tr>
              <th>{t('내용')}</th>
              <th>{t('근거')}</th>
              <th>{t('상태')}</th>
            </tr>
          </thead>
          <tbody>
            {줄.map((r, i) => (
              <tr key={i}>
                <td>
                  {r.text}
                  {r.map === null ? <small className="fqs-all"> {t('모든 맵')}</small> : null}
                </td>
                <td className="fq-line mono">{r.source}</td>
                <td>
                  <span className={`fqs-state ${r.status}`}>{t(상태말[r.status])}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function 게임규칙탭({ 리포트, sim, learn }: { 리포트: 펀QA리포트; sim: 시뮬상세; learn: 시뮬배움 }) {
  const { 맵들 } = 맵과인원(리포트.stages);
  const 이름 = (맵: string): string => 맵들.find((m) => m.key === 맵)?.name ?? 맵;
  return (
    <div className="fqs">
      <엔진싱크 learn={learn} 이름={이름} />
      <사람비교 리포트={리포트} sim={sim} learn={learn} />
      <도우미실력 learn={learn} />
      <규칙표 learn={learn} 맵들={맵들} />
    </div>
  );
}
