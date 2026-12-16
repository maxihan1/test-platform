// fun QA 리포트 화면의 본문 조각 — 스테이지 한눈에 표 · 스테이지 지표 기록지 (도메인/게임 §3.10 「fun QA 작성」 결정 42)

import type { 리포트스테이지, 리포트항목, 펀QA리포트 } from '../authoring/funQa.js';

import { 막대폭, 스테이지항목, 적은횟수, 칸항목, 표열 } from './funQaView.js';
import { use말 } from './i18n.js';

/** 「전체」 — 줄은 스테이지, 열은 두 스테이지 넘게 나온 지표 이름이다. 끝 열은 스테이지 한 줄이다 */
export function 한눈에표({ 리포트, 열기 }: { 리포트: 펀QA리포트; 열기: (키: string) => void }) {
  const t = use말();
  const 열 = 표열(리포트);
  return (
    <div className="fq-scroll">
      <table className="fq-table" aria-label={t('스테이지별 지표')}>
        <thead>
          <tr>
            <th scope="col">{t('스테이지')}</th>
            <th scope="col" className="num">{t('플레이 횟수')}</th>
            <th scope="col" className="num">{t('클리어 횟수')}</th>
            {열.map((이름) => (
              <th key={이름} scope="col">{이름}</th>
            ))}
            <th scope="col">{t('요약')}</th>
          </tr>
        </thead>
        <tbody>
          {리포트.stages.map((곳) => (
            <tr key={곳.key}>
              <th scope="row">
                <button type="button" className="fq-link" onClick={() => 열기(곳.key)}>
                  {곳.name}
                </button>
              </th>
              <td className="num">{곳.plays}</td>
              <td className="num">{곳.cleared}</td>
              {열.map((이름) => (
                <td key={이름}>{칸항목(리포트, 곳.key, 이름)?.value ?? '—'}</td>
              ))}
              <td className="fq-line">{곳.line ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function 기록지({ 항목, 번호 }: { 항목: 리포트항목; 번호: number }) {
  const t = use말();
  const 적음 = 항목.plays < 적은횟수;
  const 막대들 = 항목.bars;
  return (
    <article className="fq-card" aria-label={항목.name}>
      <header className="fq-card-head">
        <span className="fq-no">{번호}</span>
        <h3>{항목.name}</h3>
        <span className="tcid">{항목.id}</span>
      </header>
      <div className="fq-value">
        <strong>{항목.value}</strong>
        {항목.sub === undefined ? null : <span>{항목.sub}</span>}
      </div>
      <p className="fq-ai">{항목.ai}</p>
      {막대들 === undefined ? null : (
        <ul className="fq-bars">
          {막대들.map((막대) => (
            <li key={막대.label} className={막대.hot === true ? 'hot' : undefined}>
              <span className="fq-bar-label">{막대.label}</span>
              <span className="fq-bar-track" aria-hidden="true">
                <i style={{ width: `${막대폭(막대들, 막대)}%` }} />
              </span>
              <span className="fq-bar-text">{막대.text}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="fq-how">
        <div>
          <dt>{t('데이터 위치')}</dt>
          <dd>{항목.where}</dd>
        </div>
        <div>
          <dt>{t('단위')}</dt>
          <dd>{항목.unit}</dd>
        </div>
        <div>
          <dt>{t('측정 구간')}</dt>
          <dd>{항목.span}</dd>
        </div>
        <div>
          <dt>{t('집계 방식')}</dt>
          <dd>{항목.agg}</dd>
        </div>
      </dl>
      <p className="fq-plays">
        {t('{수}회 시뮬레이션해서 측정한 값입니다', { 수: 항목.plays })}
        {적음 ? <span className="fq-few">{t('횟수 적음')}</span> : null}
      </p>
      {적음 ? <p className="fq-warn">{t('플레이 횟수가 적어 값이 흔들릴 수 있습니다')}</p> : null}
      {항목.log === undefined ? null : (
        <details className="fq-log">
          <summary>{t('로그 보기')}</summary>
          <div className="fq-scroll">
            <table className="fq-table">
              <thead>
                <tr>
                  {항목.log.head.map((칸, i) => (
                    <th key={`${String(i)}:${칸}`} scope="col">{칸}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {항목.log.rows.map((줄, i) => (
                  <tr key={String(i)}>
                    {줄.map((글, j) => (
                      <td key={String(j)}>{글}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </article>
  );
}

/** 스테이지 하나 — 플레이하지 않은 곳은 그 곳의 사정(note)만 보인다 */
export function 스테이지본문({ 리포트, 곳 }: { 리포트: 펀QA리포트; 곳: 리포트스테이지 }) {
  const t = use말();
  const 항목들 = 스테이지항목(리포트, 곳.key);
  return (
    <>
      <h2 className="fq-stage-title">{곳.name}</h2>
      {곳.line === undefined ? null : <p className="fq-line">{곳.line}</p>}
      {항목들.length === 0 ? (
        <div className="empty">
          {곳.note === undefined ? null : <p>{곳.note}</p>}
          <p>{t('아직 플레이하지 않아 항목이 없습니다')}</p>
        </div>
      ) : (
        항목들.map((항목, i) => <기록지 key={항목.id} 항목={항목} 번호={i + 1} />)
      )}
    </>
  );
}
