// [Fun QA] › [측정] — 맵 · 인원을 선택해 측정을 시작하고, 진행 중인 측정의 단계와 측정 기록을 보인다 (도메인/게임-플레이 "fun QA 작성" "화면" · 2026-12-09 사용자 "테스트 작성에 넣지 말고 Fun QA 하위에")

import { Fragment, useEffect, useState } from 'react';

import { api, ApiError, type FunQa실행 } from './api.js';
import { 맵인원칸, use펀QA선택 } from './AuthoringNewFunQaPick.js';
import { 요청오류말 } from './authoringNewText.js';
import { 확인창 } from './ConfirmBox.js';
import { 측정로그 } from './FunQaRunLog.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { Failed, Loading, useAsync, when, 기다림글자 } from './ui.js';

/** 측정을 건다 — 초안을 세우고 바로 제출한다. 제출이 열린 작성(AUTHORING_OPEN)으로 막히면 새 작성 마법사처럼 초안을 삭제한다 */
export async function 측정걸기(service: string, params: { funQa: true; maps: string[]; players: number[]; play?: false; replayOf?: number }): Promise<number> {
  const { id } = await api.createAuthoringRequest(service, { kind: 'AUTHOR', params });
  try {
    await api.submitAuthoringRequest(service, id);
  } catch (err) {
    if (err instanceof ApiError && err.code === 'AUTHORING_OPEN') await api.discardAuthoring(service, id);
    throw err;
  }
  return id;
}

const 단계글 = { 'fun QA 엔진 설계': '엔진 설계', 'fun QA 규칙 확인': '규칙 확인', 'fun QA 시뮬레이션': '시뮬레이션', 'fun QA 실제 플레이': '실제 플레이', 'fun QA 리포트': '리포트' } as const;
type 단계 = keyof typeof 단계글;
/**
 * 측정이 거치는 단계 — 실제 플레이만 하는 측정은 둘, 실제 플레이를 끈 측정은 셋이다(규칙 확인 측정도 실제 플레이를 켰을 때만 한다 · 결정 48).
 * 에이전트는 Windows PC 게임에서만 규칙 확인 · 실제 플레이를 하므로(authoring-funqa 실제세션만들기) 다른 게임은 켜도 셋이다
 */
const 단계들 = (r: FunQa실행, 윈도우: boolean): 단계[] =>
  r.replayOf !== null ? ['fun QA 실제 플레이', 'fun QA 리포트'] : r.play && 윈도우 ? ['fun QA 엔진 설계', 'fun QA 규칙 확인', 'fun QA 시뮬레이션', 'fun QA 실제 플레이', 'fun QA 리포트'] : ['fun QA 엔진 설계', 'fun QA 시뮬레이션', 'fun QA 리포트'];
const 범위글 = (r: FunQa실행, t: ReturnType<typeof use말>): string =>
  r.replayOf !== null
    ? t('실제 플레이만 · 리포트 #{번호} · 맵 {맵}곳', { 번호: r.replayOf, 맵: r.maps.length })
    : r.maps.length === 0
      ? t('시뮬레이션 전 버전')
      : t('맵 {맵}곳 · {인원}', { 맵: r.maps.length, 인원: r.players.map((n) => `${n}P`).join(' · ') });

function 진행({ 실행, 윈도우, on중단, 중단중 }: { 실행: FunQa실행; 윈도우: boolean; on중단: () => void; 중단중: boolean }) {
  const t = use말();
  const 언어 = use언어();
  const 목록 = 단계들(실행, 윈도우);
  const 지금 = 목록.findIndex((s) => s === 실행.stage);
  return (
    <section className="authoring-panel" aria-label={t('진행 중')}>
      <h3>{t('진행 중 · 측정 #{번호}', { 번호: 실행.id })}</h3>
      <p className="fq-summary">{t('{시각} 시작 · {요청} · {범위}', { 시각: when(실행.createdAt, 언어), 요청: 실행.requestedByName, 범위: 범위글(실행, t) })}</p>
      <ol className="wiz-new-steps" aria-label={t('단계')}>
        {목록.map((s, i) => (
          <li key={s} className={i <= 지금 ? 'done' : undefined} aria-current={i === 지금 ? 'step' : undefined}>
            <i aria-hidden="true" />
            <span>
              {i + 1} {t(단계글[s])}
            </span>
          </li>
        ))}
      </ol>
      {/* 측정은 [테스트 작성] 상세로 보내지 않는다 — 중단 · 실패 이유를 여기서 본다(2026-12-09 사용자 "테스트 작성하는게 아닌데") */}
      <div>
        <button type="button" className="btn ghost" disabled={중단중} onClick={on중단}>
          <기다림글자 중={중단중} 평소={t('측정 중단')} 기다림={t('중단하는 중')} />
        </button>
      </div>
    </section>
  );
}

const 상태글: Record<string, string> = { DONE: '완료', RUNNING: '실행 중', PENDING: '대기', FAILED: '실패', STOPPED: '중단' };
/** 진행 중인 측정이 있으면 단계를 따라가려고 다시 읽는 간격 */
const 다시읽기ms = 30_000;

/** 윈도우 — 이 게임이 Windows PC 게임인가(애플리케이션 gamePlatform) */
export function FunQaRun({ service, 윈도우 }: { service: string; 윈도우: boolean }) {
  const t = use말();
  const 언어 = use언어();
  const 선택 = use펀QA선택(service, true);
  const 실행들 = useAsync(() => api.listFunQaRuns(service), [service]);
  const [플레이, set플레이] = useState(true);
  const [묻나, set묻나] = useState(false);
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  const [중단묻나, set중단묻나] = useState(false);
  const [중단중, set중단중] = useState(false);
  const [이을것, set이을것] = useState<number | null>(null);
  const [로그열린, set로그열린] = useState<number | null>(null);
  const [삭제할것, set삭제할것] = useState<number | null>(null);
  const 도는 = 실행들.data?.runs.find((r) => r.status === 'RUNNING' || r.status === 'PENDING');
  const { reload } = 실행들;
  useEffect(() => {
    if (도는 === undefined) return;
    const 타이머 = setInterval(() => void reload(), 다시읽기ms);
    return () => clearInterval(타이머);
  }, [도는?.id, reload]);
  if (실행들.error !== null) return <Failed error={실행들.error} />;
  if (실행들.data === null) return <Loading />;
  const 비었다 = 선택.맵들.length === 0 || 선택.인원들.length === 0;
  const 시작 = async () => {
    set보내는중(true);
    set오류(null);
    try {
      await 측정걸기(service, { funQa: true, maps: 선택.맵들, players: 선택.인원들, ...(플레이 ? {} : { play: false as const }) });
      await reload();
    } catch (err) {
      set오류(요청오류말(err, false, false, t, 언어));
    }
    set보내는중(false);
  };
  const 중단 = async (id: number) => {
    set중단중(true);
    set오류(null);
    try {
      await api.stopAuthoring(service, id);
      await reload();
    } catch (err) {
      set오류(요청오류말(err, false, false, t, 언어));
    }
    set중단중(false);
  };
  const 이어서 = async (id: number) => {
    set보내는중(true);
    set오류(null);
    try {
      await api.createAuthoringRequest(service, { kind: 'RERUN', sourceId: id, resume: true });
      await reload();
    } catch (err) {
      set오류(요청오류말(err, false, false, t, 언어));
    }
    set보내는중(false);
  };
  const 삭제 = async (id: number) => {
    set보내는중(true);
    set오류(null);
    try {
      await api.discardAuthoring(service, id);
      await reload();
    } catch (err) {
      set오류(요청오류말(err, false, false, t, 언어));
    }
    set보내는중(false);
  };
  return (
    <>
      <Head 제목={t('측정')} />
      <div className="screen fq">
        {도는 === undefined ? null : <진행 실행={도는} 윈도우={윈도우} 중단중={중단중} on중단={() => set중단묻나(true)} />}
        <section className="authoring-panel" aria-label={t('신규 측정')}>
          <h3>{t('신규 측정')}</h3>
          {선택.가능 ? (
            <>
              <맵인원칸 선택={선택} 플레이={플레이 && 윈도우} />
              <label className="wiz-fq-player">
                <input type="checkbox" checked={플레이} onChange={(e) => set플레이(e.target.checked)} />
                <span>{t('Windows PC 에서 규칙 확인과 실제 플레이까지 합니다')}</span>
              </label>
              <small className="wiz-new-hint">{t('시뮬레이션 전에 맵마다 두 번 플레이해 게임 규칙과 도우미 실력을 확인하고, 시뮬레이션 뒤에 칸(맵 × 인원)마다 최선 작전을 플레이합니다. 끄면 규칙 확인과 실제 플레이 없이 시뮬레이션만 합니다')}</small>
              <div>
                <button type="button" className="btn" disabled={비었다 || 도는 !== undefined || 보내는중} onClick={() => set묻나(true)}>
                  <기다림글자 중={보내는중} 평소={t('측정 시작')} 기다림={t('측정을 시작하는 중')} />
                </button>
                {도는 === undefined ? null : <small className="wiz-new-hint"> {t('진행 중인 측정이 완료되면 시작할 수 있습니다')}</small>}
              </div>
              {오류 === null ? null : <p className="fq-caveat" role="alert">{오류}</p>}
            </>
          ) : (
            <p className="fq-summary">{t('게임 기능 작성이 완료되어야 fun QA 를 작성할 수 있습니다')}</p>
          )}
        </section>
        {!묻나 ? null : (
          <확인창
            제목={t('측정을 시작할까요?')}
            확인={t('측정 시작')}
            onClose={() => set묻나(false)}
            on확인={() => {
              set묻나(false);
              void 시작();
            }}
          >
            <p>
              {플레이
                ? t('맵 {맵}곳 · {인원} 시뮬레이션을 시작합니다. 시뮬레이션 뒤에 칸(맵 × 인원)마다 Windows PC 를 할당해 실제로 플레이합니다', { 맵: 선택.맵들.length, 인원: 선택.인원들.map((n) => `${n}P`).join(' · ') })
                : t('맵 {맵}곳 · {인원} 시뮬레이션을 시작합니다. 실제 플레이는 하지 않습니다', { 맵: 선택.맵들.length, 인원: 선택.인원들.map((n) => `${n}P`).join(' · ') })}
            </p>
          </확인창>
        )}
        {!중단묻나 || 도는 === undefined ? null : (
          <확인창
            제목={t('측정을 중단할까요?')}
            확인={t('측정 중단')}
            onClose={() => set중단묻나(false)}
            on확인={() => {
              set중단묻나(false);
              void 중단(도는.id);
            }}
          >
            <p>{t('측정 #{번호} 을 중단합니다. 완료된 맵 결과는 7일 동안 남아 [이어서 측정]으로 남은 맵만 실행할 수 있습니다', { 번호: 도는.id })}</p>
          </확인창>
        )}
        {이을것 === null ? null : (
          <확인창
            제목={t('측정을 이어서 할까요?')}
            확인={t('이어서 측정')}
            onClose={() => set이을것(null)}
            on확인={() => {
              const id = 이을것;
              set이을것(null);
              void 이어서(id);
            }}
          >
            <p>{t('측정 #{번호} 의 엔진 설계 · 규칙 확인 · 완료된 맵 결과를 다시 쓰고 남은 단계만 실행합니다. 작업 폴더가 남아 있지 않으면 처음부터 실행합니다', { 번호: 이을것 })}</p>
          </확인창>
        )}
        {삭제할것 === null ? null : (
          <확인창
            제목={t('측정을 삭제할까요?')}
            확인={t('삭제')}
            onClose={() => set삭제할것(null)}
            on확인={() => {
              const id = 삭제할것;
              set삭제할것(null);
              void 삭제(id);
            }}
          >
            <p>{t('#{번호} 측정을 [측정 기록]에서 삭제합니다. 삭제한 측정은 복원하거나 이어서 측정할 수 없습니다', { 번호: 삭제할것 })}</p>
          </확인창>
        )}
        <section className="authoring-panel" aria-label={t('측정 기록')}>
          <h3>{t('측정 기록')}</h3>
          {실행들.data.runs.length === 0 ? (
            <p className="fq-summary">{t('아직 측정 기록이 없습니다')}</p>
          ) : (
            <div className="fqs-scroll">
              <table className="perf-table">
                <thead>
                  <tr>
                    <th>{t('번호')}</th>
                    <th>{t('시작')}</th>
                    <th>{t('빌드')}</th>
                    <th>{t('측정 범위')}</th>
                    <th>{t('상태')}</th>
                    <th>{t('요청')}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {실행들.data.runs.map((r) => (
                    <Fragment key={r.id}>
                      <tr>
                        <td className="mono">#{r.id}</td>
                        <td>{when(r.createdAt, 언어)}</td>
                        <td>{r.buildNo ?? '—'}</td>
                        <td>{범위글(r, t)}</td>
                        <td>
                          {t(상태글[r.status] ?? r.status)}
                          {r.status === 'FAILED' && r.error !== null ? <small className="fq-caveat"> {r.error.split('\n')[0]}</small> : null}
                        </td>
                        <td>{r.requestedByName}</td>
                        <td className="fq-run-acts">
                          {r.status === 'DONE' ? <a href={`#/funqa/${String(r.replayOf ?? r.id)}`}>{t('리포트')}</a> : null}
                          {r.canResume ? (
                            <button type="button" className="btn ghost small" disabled={도는 !== undefined || 보내는중} onClick={() => set이을것(r.id)}>
                              {t('이어서 측정')}
                            </button>
                          ) : null}
                          {r.status === 'FAILED' || r.status === 'STOPPED' ? (
                            <button type="button" className="btn ghost small" aria-expanded={로그열린 === r.id} onClick={() => set로그열린(로그열린 === r.id ? null : r.id)}>
                              {t('로그')}
                            </button>
                          ) : null}
                          {r.canDiscard ? (
                            <button type="button" className="btn ghost small" disabled={보내는중} onClick={() => set삭제할것(r.id)}>
                              {t('삭제')}
                            </button>
                          ) : null}
                        </td>
                      </tr>
                      {로그열린 === r.id ? (
                        <tr>
                          <td colSpan={7} aria-label={t('AI 작업 기록')}>
                            <측정로그 service={service} id={r.id} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
