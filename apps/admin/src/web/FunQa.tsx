// 게임 fun QA 화면 — 가장 늦게 끝난 리포트 하나. 위에 AI 요약, 왼쪽에 「전체」와 스테이지, 본문에 표 또는 지표 기록지 (도메인/게임 §3.10 「fun QA 작성」 결정 42)

import { useState } from 'react';

import { api } from './api.js';
import { 스테이지본문, 한눈에표 } from './FunQaParts.js';
import { FunQaSim } from './FunQaSim.js';
import { 플레이합 } from './funQaView.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { Failed, Loading, useAsync, when } from './ui.js';

export function FunQa({ service }: { service: string }) {
  const t = use말();
  const 언어 = use언어();
  const 읽음 = useAsync(() => api.getFunQa(service), [service]);
  // 빈 글이 「전체」다 — 스테이지 key 는 1자 이상이라 겹치지 않는다
  const [고른, set고른] = useState('');

  if (읽음.error !== null) return <Failed error={읽음.error} />;
  if (읽음.data === null) return <Loading />;
  const { canStart, request, report: 리포트 } = 읽음.data;

  if (리포트 === null || request === null) {
    return (
      <>
        <Head 제목={t('fun QA')} />
        <div className="screen">
          <div className="empty fq-empty">
            <p>{t('아직 fun QA 리포트가 없습니다')}</p>
            <p>
              {canStart
                ? t('테스트 작성에서 새 작성을 요청할 때 작성 종류를 fun QA 로 선택하면 리포트가 생성됩니다')
                : t('게임 기능 작성이 완료되어야 fun QA 를 작성할 수 있습니다')}
            </p>
            <a className="btn ghost" href="#/authoring">
              {t('테스트 작성으로 이동')}
            </a>
          </div>
        </div>
      </>
    );
  }

  const 곳 = 리포트.stages.find((s) => s.key === 고른);
  const 메타 = [
    <a key="id" href={`#/authoring/${String(request.id)}`}>{t('작성 #{번호}', { 번호: request.id })}</a>,
    ...(리포트.build === undefined ? [] : [<span key="build">{t('빌드 {빌드}', { 빌드: 리포트.build })}</span>]),
    ...(request.finishedAt === null ? [] : [<span key="at">{t('완료 {시각}', { 시각: when(request.finishedAt, 언어) })}</span>]),
    <span key="plays">{t('플레이 {수}회', { 수: 플레이합(리포트.stages) })}</span>,
    <span key="stages">{t('스테이지 {수}개', { 수: 리포트.stages.length })}</span>,
    <span key="items">{t('항목 {수}건', { 수: 리포트.items.length })}</span>,
  ];

  return (
    <>
      <Head 제목={t('fun QA')} 부제={메타.flatMap((칸, i) => (i === 0 ? [칸] : [' · ', 칸]))} />
      <div className="screen fq">
        <section className="authoring-panel" aria-label={t('AI 요약')}>
          <h3>{t('AI 요약')}</h3>
          <p className="fq-summary">{리포트.summary}</p>
          {리포트.caveat === undefined ? null : (
            <p className="fq-caveat">
              <b>{t('주의')}</b> {리포트.caveat}
            </p>
          )}
        </section>
        {리포트.sim === undefined ? (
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
            <section className="fq-main">
              {곳 === undefined ? <한눈에표 리포트={리포트} 열기={set고른} /> : <스테이지본문 리포트={리포트} 곳={곳} />}
            </section>
          </div>
        ) : (
          <FunQaSim 리포트={리포트} sim={리포트.sim} />
        )}
      </div>
    </>
  );
}
