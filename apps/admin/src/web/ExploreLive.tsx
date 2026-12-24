// [탐색]의 진행 화면. 목표 목록 · 지금 확인하는 결함 의심 · 실시간 PC 화면 · 기록 · [탐색 중단] (도메인/탐색적테스트 §8.22 "진행 화면")

import { 작업기록줄들 } from './AuthoringMonitor.js';
import { 탐색화면주소, type 탐색상세 } from './exploreApi.js';
import { 목표상태, 지금의심, 하는중인가 } from './exploreView.js';
import { use말, use언어 } from './i18n.js';
import { PC화면 } from './PcScreen.js';
import { 기다림글자, when } from './ui.js';

export function 탐색진행({ run, 쓰나, 중단중, on중단 }: { run: 탐색상세; 쓰나: boolean; 중단중: boolean; on중단: () => void }) {
  const t = use말();
  const 언어 = use언어();
  const 대기 = run.status === 'PENDING';
  const 의심 = 지금의심(run);
  const 다시확인 = run.goals.some((g) => g.status === 'CHECKING');
  const 완료 = run.goals.filter((g) => g.status === 'DONE').length;
  const 상태 = 대기 ? t('대기 중') : run.stalled ? t('응답 없음') : t('진행 중');
  const 요약 = [
    run.startedAt === null ? null : t('{시각} 시작', { 시각: when(run.startedAt, 언어) }),
    run.by,
    run.buildNo === null ? null : t('빌드 {빌드}', { 빌드: run.buildNo }),
    t('목표 {전체}개 중 {수}개 완료', { 전체: run.goals.length, 수: 완료 }),
  ].filter((글) => 글 !== null);

  return (
    <section className="authoring-panel" aria-label={상태}>
      <h3>{t('{상태} · 탐색 #{번호}', { 상태, 번호: run.id })}</h3>
      <p className="fq-summary">{요약.join(' · ')}</p>
      {대기 ? <p className="fq-caveat">{t('순서를 기다리는 중입니다. 같은 게임의 테스트 작성이나 앞선 측정 · 탐색이 완료되면 시작합니다')}</p> : null}
      <div className={대기 ? undefined : 'xt-live'}>
        <div>
          <ol className="xt-steps" aria-label={t('탐색 목표')}>
            {run.goals.map((g) => {
              const 지금 = 하는중인가(g);
              return (
                <li key={g.seq} className={지금 ? 'now' : g.status === 'DONE' ? 'done' : undefined} aria-current={지금 ? 'step' : undefined}>
                  <span className="no" aria-hidden="true">{g.status === 'DONE' ? '✓' : g.seq}</span>
                  <span>
                    <strong>{g.title}</strong>
                    <small>{목표상태(g, run.findings, 언어)}</small>
                  </span>
                </li>
              );
            })}
          </ol>
          {의심 === null ? null : (
            <section className="xt-now" aria-label={t('지금 확인하는 결함 의심')}>
              <h4>{t('지금 확인하는 결함 의심')}</h4>
              <p>{의심.title}</p>
              <small>
                {t('같은 조건에서 {전체}회 중 {수}회 나타났습니다', { 전체: 의심.tries, 수: 의심.hits })}.{' '}
                {다시확인 ? t('다른 AI가 절차만 보고 재현을 확인하는 중입니다') : t('이 목표가 완료되면 다른 AI가 절차만 보고 재현을 확인합니다')}
              </small>
            </section>
          )}
        </div>
        {대기 ? null : (
          <div className="xt-view">
            <figure className="xt-shot">
              {run.screen ? (
                <>
                  <PC화면 주소={탐색화면주소(run.id)} 기다림글={t('게임을 여는 중')} />
                  <figcaption className="xt-badge">
                    <i aria-hidden="true" />
                    {t('실시간 · Windows PC')}
                  </figcaption>
                </>
              ) : (
                <p className="live-wait">{t('PC를 기다리는 중입니다')}</p>
              )}
            </figure>
            <section className="mon xt-log" aria-label={t('기록')}>
              {run.log.length === 0 ? <p className="fq-summary">{t('아직 AI 작업 기록이 없습니다')}</p> : <작업기록줄들 log={run.log} />}
            </section>
          </div>
        )}
      </div>
      <div className="xt-between">
        {쓰나 ? (
          <button type="button" className="btn ghost" disabled={중단중} onClick={on중단}>
            <기다림글자 중={중단중} 평소={t('탐색 중단')} 기다림={t('중단하는 중')} />
          </button>
        ) : null}
        <span>{t('목표 사이마다 PC를 반납합니다. 정식 실행이 기다리고 있으면 먼저 실행합니다')}</span>
      </div>
    </section>
  );
}
