// [Fun QA] › [리포트] — 측정마다 리포트 목록, 줄을 누르면 그 리포트. 리포트 안은 [시뮬레이션 결과] · [실제 플레이] 탭이다 (도메인/게임 §3.10 「fun QA 작성」 · 2026-12-09 사용자 · [게임 규칙] 탭은 2026-12-13 사용자가 뺐다)

import { useState } from 'react';

import { api } from './api.js';
import { 스테이지본문, 한눈에표 } from './FunQaParts.js';
import { FunQaSim } from './FunQaSim.js';
import { 실제플레이탭 } from './FunQaSimActual.js';
import { 플레이합 } from './funQaView.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { Failed, Loading, useAsync, when } from './ui.js';

function 목록({ service }: { service: string }) {
  const t = use말();
  const 언어 = use언어();
  const 실행들 = useAsync(() => api.listFunQaRuns(service, true), [service]);
  if (실행들.error !== null) return <Failed error={실행들.error} />;
  if (실행들.data === null) return <Loading />;
  const 줄들 = 실행들.data.runs.filter((r) => r.status === 'DONE' && r.replayOf === null);
  return (
    <>
      <Head 제목={t('리포트')} />
      <div className="screen fq">
        {줄들.length === 0 ? (
          <div className="empty fq-empty">
            <p>{t('아직 fun QA 리포트가 없습니다')}</p>
            <a className="btn ghost" href="#/funqa/run">
              {t('측정으로 이동')}
            </a>
          </div>
        ) : (
          <section className="authoring-panel" aria-label={t('리포트 목록')}>
            <div className="fqs-scroll">
              <table className="perf-table">
                <thead>
                  <tr>
                    <th>{t('번호')}</th>
                    <th>{t('완료')}</th>
                    <th>{t('빌드')}</th>
                    <th>{t('측정 범위')}</th>
                    <th>{t('혼자(1P) 클리어')}</th>
                    <th>{t('실제 플레이 (인원별 칸)')}</th>
                    <th>{t('요청')}</th>
                  </tr>
                </thead>
                <tbody>
                  {줄들.map((r) => (
                    <tr key={r.id}>
                      <td className="mono">
                        <a href={`#/funqa/${String(r.id)}`}>#{r.id}</a>
                      </td>
                      <td>{when(r.finishedAt ?? r.createdAt, 언어)}</td>
                      <td>{r.buildNo ?? '—'}</td>
                      <td>{r.maps.length === 0 ? t('시뮬레이션 전 버전') : t('맵 {맵}곳 · {인원}', { 맵: r.maps.length, 인원: r.players.map((n) => `${n}P`).join(' · ') })}</td>
                      <td>{r.cleared1P === null ? '—' : t('{수}곳', { 수: r.cleared1P })}</td>
                      <td className="fq-byp">
                        {r.playedByPlayers.length === 0
                          ? '—'
                          : r.playedByPlayers.map((p) => (
                              <span key={p.players} className={p.played === 0 ? 'fq-byp-zero' : undefined}>
                                {`${String(p.players)}P `}
                                <b>{p.played}</b>
                                {`/${String(p.cells)}`}
                              </span>
                            ))}
                      </td>
                      <td>{r.requestedByName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </>
  );
}

function 상세({ service, 번호 }: { service: string; 번호: number }) {
  const t = use말();
  const 언어 = use언어();
  const [탭, set탭] = useState<'sim' | 'actual'>('sim');
  const 읽음 = useAsync(() => api.getFunQa(service, 번호), [service, 번호]);
  // 빈 글이 「전체」다 — 스테이지 key 는 1자 이상이라 겹치지 않는다
  const [고른, set고른] = useState('');
  if (읽음.error !== null) return <Failed error={읽음.error} />;
  if (읽음.data === null) return <Loading />;
  const { request, report: 리포트 } = 읽음.data;
  if (리포트 === null || request === null) return <div className="empty">{t('리포트를 찾지 못했습니다')}</div>;
  const 곳 = 리포트.stages.find((s) => s.key === 고른);
  const 메타 = [
    <a key="back" href="#/funqa">{t('← 리포트 목록')}</a>,
    // 측정은 [테스트 작성] 상세로 보내지 않는다(2026-12-09 사용자) — 번호는 글자로만
    <span key="id">{t('측정 #{번호}', { 번호: request.id })}</span>,
    ...(리포트.build === undefined ? [] : [<span key="build">{t('빌드 {빌드}', { 빌드: 리포트.build })}</span>]),
    ...(request.finishedAt === null ? [] : [<span key="at">{t('완료 {시각}', { 시각: when(request.finishedAt, 언어) })}</span>]),
    <span key="plays">{t('플레이 {수}회', { 수: 플레이합(리포트.stages) })}</span>,
  ];
  const 요약 = (
    <section className="authoring-panel" aria-label={t('AI 요약')}>
      <h3>{t('AI 요약')}</h3>
      <p className="fq-summary">{리포트.summary}</p>
      {리포트.caveat === undefined ? null : (
        <p className="fq-caveat">
          <b>{t('주의')}</b> {리포트.caveat}
        </p>
      )}
    </section>
  );
  return (
    <>
      <Head 제목={t('리포트 #{번호}', { 번호: request.id })} 부제={메타.flatMap((칸, i) => (i === 0 ? [칸] : [' · ', 칸]))} />
      <div className="screen fq">
        {리포트.sim === undefined ? (
          <>
            {요약}
            <div className="fq-body">
              <nav className="fq-side" aria-label={t('스테이지')}>
                <button type="button" className="fq-pick" aria-pressed={곳 === undefined} onClick={() => set고른('')}>
                  <span>{t('전체')}</span>
                </button>
                {리포트.stages.map((s) => (
                  <button key={s.key} type="button" className="fq-pick" aria-pressed={곳?.key === s.key} onClick={() => set고른(s.key)}>
                    <span>{s.name}</span>
                    <small>{s.cleared} / {s.plays}</small>
                  </button>
                ))}
                <small className="fq-hint">{t('클리어 횟수 / 플레이 횟수')}</small>
              </nav>
              <section className="fq-main">{곳 === undefined ? <한눈에표 리포트={리포트} 열기={set고른} /> : <스테이지본문 리포트={리포트} 곳={곳} />}</section>
            </div>
          </>
        ) : (
          <>
            <div role="tablist" className="scn-tabs" aria-label={t('리포트 구분')}>
              <button type="button" role="tab" className="scn-tab" aria-selected={탭 === 'sim'} onClick={() => set탭('sim')}>
                {t('시뮬레이션 결과')}
              </button>
              <button type="button" role="tab" className="scn-tab" aria-selected={탭 === 'actual'} onClick={() => set탭('actual')}>
                {t('실제 플레이')}
              </button>
            </div>
            {탭 === 'sim' ? (
              <>
                {요약}
                <FunQaSim 리포트={리포트} sim={리포트.sim} />
              </>
            ) : (
              <실제플레이탭 service={service} 번호={request.id} 리포트={리포트} sim={리포트.sim} plans={읽음.data.plans ?? []} />
            )}
          </>
        )}
      </div>
    </>
  );
}

export function FunQa({ service, 번호 }: { service: string; 번호?: number }) {
  return 번호 === undefined ? <목록 service={service} /> : <상세 service={service} 번호={번호} />;
}
