// 작성 중인 요청의 모니터링 영역 — 소요 시간 · 세부 단계 · 지금 하는 일 · 숫자 네 칸 · AI 작업 기록 (DESIGN.md 「작성 상태」 「모니터링」 · 시안 A안)

import type { AuthoringLogLine, AuthoringProgress } from './api.js';
import { 단계글라벨 } from './authoringStatus.js';
import { 단계판만들기, 단계화면찾기, 실행확인단계인가, 이어받음찾기, type 순서종류 } from './authoringSteps.js';
import { use말, use언어 } from './i18n.js';
import { 시각글자 as 시각 } from './remainText.js';

type 번역 = ReturnType<typeof use말>;

/** 걸린 초 → 「1분 미만」 · 「26분」 · 「1시간 52분」 */
function 시간글(초: number, t: 번역): string {
  if (초 < 60) return t('1분 미만');
  const 분 = Math.round(초 / 60);
  if (분 < 60) return t('{분}분', { 분 });
  const 시 = Math.floor(분 / 60);
  return 분 % 60 === 0 ? t('{시}시간', { 시 }) : t('{시}시간 {분}분', { 시, 분: 분 % 60 });
}

/** 세션 하나는 시간으로 넘어가도 분으로 적는다 — 「세션 1 84분」이 합계 「1시간 52분」과 맞춰 읽힌다 */
function 세션분글(초: number, t: 번역): string {
  return 초 < 60 ? t('1분 미만') : t('{분}분', { 분: Math.round(초 / 60) });
}

/** 메인 AI 의 말에 든 `이름` 은 코드 서식으로 */
function 글({ 값 }: { 값: string }) {
  const 조각들 = 값.split('`');
  return (
    <>
      {조각들.map((조각, i) => (i % 2 === 1 && i < 조각들.length - 1 ? <code key={i}>{조각}</code> : 조각))}
    </>
  );
}

/** AI 작업 기록 줄들(최신순) — 작성 상세 모니터와 fun QA [측정 기록]의 [로그]가 같이 쓴다 */
export function 작업기록줄들({ log }: { log: AuthoringLogLine[] }) {
  const t = use말();
  const 언어 = use언어();
  const 꼬리표 = { SAID: '', WAIT: t('대기'), RESULT: t('결과'), SESSION: t('세션'), STOP: t('중단'), SILENT: t('응답 없음') };
  return (
    <ol className="mon-log">
      {log.map((줄, i) => (
        <li key={i} className={줄.kind === 'SAID' ? undefined : 'sys'}>
          <time>
            {시각(new Date(줄.at), 언어)}
            {줄.kind === 'SILENT' && 줄.until !== null ? <>~{시각(new Date(줄.until), 언어)}</> : null}
          </time>
          <span>
            {줄.kind === 'SAID' ? null : <i className={`mon-tag ${줄.kind.toLowerCase()}`}>{꼬리표[줄.kind]}</i>}
            <글 값={줄.text} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function AuthoringMonitor({
  진척,
  stage,
  log,
  시작,
  저장,
  지금,
  종류,
}: {
  진척: AuthoringProgress;
  /** 새 칸이 일부만 와서 세부 단계가 없을 때 쓰는 지금 단계 글 */
  stage: string | null;
  log: AuthoringLogLine[] | undefined;
  시작: Date | null;
  /** 진척을 저장한 시각(stageAt) — 세션 시간은 이때까지다 */
  저장: Date | null;
  지금: number;
  /** 애플리케이션 종류 · fun QA — 앞 단계 표지가 아직 없어도 남은 단계를 그 순서로 */
  종류?: 순서종류;
}) {
  const t = use말();
  const 언어 = use언어();
  const { sessions, steps, contextPct, lastSaid, lastSaidAt, requirements: 요구, run, waiting } = 진척;
  const 판 = steps === undefined ? null : 단계판만들기(steps, 종류);
  const 이어받음 = steps === undefined || sessions === undefined ? null : 이어받음찾기(steps, sessions);
  const 지금표지 = 판?.지금.name ?? null;
  // 자식이 끝났으면(올리는 중 · PC 를 비켜 준 동안) 마지막 표지는 지난 일이다 — 에이전트 단계 글을 쓴다
  const 지금글 =
    지금표지 !== null && 진척.childRunning
      ? 단계화면찾기(지금표지, 언어, run?.fail ?? 0).지금
      : stage === null
        ? '—'
        : 단계글라벨(stage, 언어);
  // 소요 시간은 시작부터다 — 첫 세션 전(작업 폴더 · 자료 · 앱 첫 화면 받기)도 든다. 알림 줄의 지난 시간과 같은 기준이다 (AFX-F5-01)
  const 세션합 = sessions?.reduce((합, 초) => 합 + 초, 0) ?? null;
  const 합계초 = 시작 !== null ? (지금 - 시작.getTime()) / 1000 : 세션합;
  const 합계글 = 합계초 === null ? null : 시간글(합계초, t);
  // 세션 시간은 진척을 저장한 때까지라 그때까지 지난 시간에서 빼면 첫 세션 전 시간이다.
  // 자식이 끝난 뒤 단계 글만 올리면 저장 시각만 늘고 세션은 그대로라 안 센다. 에이전트는 세션을 50개까지만 보내 넘으면 앞 세션이 빠진다
  const 앞초 =
    시작 === null || 저장 === null || sessions === undefined || 세션합 === null || !진척.childRunning || sessions.length >= 50
      ? 0
      : (저장.getTime() - 시작.getTime()) / 1000 - 세션합;
  const 조각 = [
    ...(앞초 >= 60 ? [t('세션 시작 전 {시간}', { 시간: 세션분글(앞초, t) })] : []),
    ...(sessions ?? []).map((초, i) => t('세션 {번호} {시간}', { 번호: i + 1, 시간: 세션분글(초, t) })),
  ];
  const 세션들 = 조각.length > 1 ? 조각.join(' · ') : null;
  const 최근대기 = log?.find((줄) => 줄.kind === 'WAIT');
  const 분석중 = run !== undefined && run.fail > 0 && 지금표지 !== null && 실행확인단계인가(지금표지);

  return (
    <div className="mon">
      <div className="mon-time">
        <span className="mon-l">{t('소요 시간')}</span>
        <span>
          {합계글 === null ? '—' : 세션들 === null ? 합계글 : t('{합계} ({세션들})', { 합계: 합계글, 세션들 })}
          {시작 === null ? null : <> · {t('시작 {시각}', { 시각: 시각(시작, 언어) })}</>}
        </span>
        {판 === null ? null : <span className="mon-s">{t('{차례} / {전체} 단계', { 차례: 판.차례, 전체: 판.전체 })}</span>}
      </div>

      <div className="mon-a">
        <div className="mon-a-left">
          {판 === null ? null : (
            <>
              <h3 className="mon-h">{t('케이스 작성 세부 단계')}</h3>
              <ol className="mon-steps">
                {판.끝낸.map((s, i) => (
                  <li key={i} className="done">
                    <i className="mk" aria-hidden="true">
                      ✓
                    </i>
                    <span className="nm">{단계화면찾기(s.name, 언어).이름}</span>
                    <span className="tm">{시간글(s.sec, t)}</span>
                  </li>
                ))}
                <li className="now" aria-current="step">
                  <i className="mk" aria-hidden="true" />
                  <span className="nm">
                    {단계화면찾기(판.지금.name, 언어).이름}
                    <span className="ds">{단계화면찾기(판.지금.name, 언어).설명}</span>
                    {이어받음 === null ? null : (
                      <span className="mon-sub">
                        {t('세션 {시작} 에서 {시간} 실행 후 중단되어, 세션 {지금} 에서 이어서 진행하는 중입니다', {
                          시작: 이어받음.시작세션,
                          시간: 시간글(이어받음.초, t),
                          지금: 이어받음.지금세션,
                        })}
                      </span>
                    )}
                  </span>
                  <span className="tm">{판.지금.sec < 60 ? t('방금 시작') : t('{시간}째', { 시간: 시간글(판.지금.sec, t) })}</span>
                </li>
                {판.남은.map((이름, i) => {
                  const 화면 = 단계화면찾기(이름, 언어);
                  return (
                    <li key={i}>
                      <i className="mk" aria-hidden="true" />
                      <span className="nm">
                        {화면.이름}
                        <span className="ds">{화면.설명}</span>
                      </span>
                      <span className="tm" />
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>

        <div className="mon-a-right">
          <div className="mon-now">
            <span className="mon-l">{t('지금 하는 일')}</span>
            <p className="mon-big">{지금글}</p>
            {lastSaid === undefined ? null : (
              <p className="mon-last">
                {lastSaidAt === undefined ? null : <time>{시각(new Date(lastSaidAt), 언어)}</time>}
                <글 값={lastSaid} />
              </p>
            )}
          </div>

          <div className="mon-facts">
            <div>
              <span className="mon-l">{t('요구사항')}</span>
              {요구 === undefined ? (
                <>
                  <b>—</b>
                  <span className="mon-s">{t('요구사항 목록이 없는 작성')}</span>
                </>
              ) : (
                <>
                  <b>
                    {요구.done}
                    <small> / {t('{수}건', { 수: 요구.target })}</small>
                  </b>
                  <span className="mon-s">
                    {요구.done >= 요구.target ? t('이번 작성 대상 모두 케이스 작성 완료') : t('남은 요구사항 {수}건', { 수: 요구.target - 요구.done })}
                    <br />
                    {t('전체 {전체}건 중 {커버}건 커버 · 제외 {제외}건', { 전체: 요구.total, 커버: 요구.covered, 제외: 요구.excluded })}
                  </span>
                </>
              )}
            </div>
            <div>
              <span className="mon-l">{t('실행 확인')}</span>
              {run === undefined ? (
                <>
                  <b>—</b>
                  <span className="mon-s">{t('아직 실행 전')}</span>
                </>
              ) : (
                <>
                  <b>{t('{회차}회차 완료', { 회차: run.round })}</b>
                  <span className="mon-s">
                    <em className="p">{t('Pass {수}', { 수: run.pass })}</em> · <em className="f">{t('Fail {수}', { 수: run.fail })}</em> /{' '}
                    {t('{수}건', { 수: run.total })}
                    {분석중 ? (
                      <>
                        <br />
                        {t('실패 원인 분석 중')}
                      </>
                    ) : null}
                  </span>
                </>
              )}
            </div>
            <div>
              <span className="mon-l">{t('컨텍스트 사용량')}</span>
              {contextPct === undefined ? (
                <>
                  <b>—</b>
                  <span className="mon-s">{t('아직 측정 전')}</span>
                </>
              ) : (
                <>
                  <b>{contextPct}%</b>
                  <span className="mon-s">
                    <i className="mon-ctx" role="progressbar" aria-label={t('컨텍스트 사용량')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={contextPct}>
                      <i style={{ width: `${String(contextPct)}%` }} />
                      <i className="cut" />
                    </i>
                    {t('60% 에 도달하면 새 세션으로 교체합니다')}
                  </span>
                </>
              )}
            </div>
            <div>
              <span className="mon-l">{t('대기')}</span>
              {waiting !== undefined ? (
                <>
                  <b className="what">{waiting.what}</b>
                  <span className="mon-s">{t('{시각}부터', { 시각: 시각(new Date(waiting.since), 언어) })}</span>
                </>
              ) : (
                <>
                  <b>{t('없음')}</b>
                  {최근대기 === undefined ? null : (
                    <span className="mon-s">
                      {t('최근 대기 {시각}', { 시각: 시각(new Date(최근대기.at), 언어) })}
                      <br />
                      {최근대기.text}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          {log === undefined || log.length === 0 ? null : (
            <>
              <h3 className="mon-h">
                {t('AI 작업 기록')} <span className="mon-s">{t('최신순 · 꼬리표가 붙은 줄은 시스템 기록')}</span>
              </h3>
              <작업기록줄들 log={log} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
