// 작성 요청 상세의 「다음 단계」 — 상태마다 사람이 움직일 것만 모은다. 중단 · 폐기 확인 상자도 여기 있다 (도메인/작성 §7 「중단 · 폐기 · 진척」 · DESIGN.md 「작성 상태」)

import { useState } from 'react';

import { 원래측정 } from '../authoring/funQaPlan.js';

import { api, type AuthoringCoverage, type AuthoringMadeCase, type AuthoringRow } from './api.js';
import { 반영끝, 작성끝단계 } from './AuthoringDoneSteps.js';
import { 보류오류문장 } from './AuthoringHeld.js';
import { 고치기할일 } from './AuthoringEditParts.js';
import { 다시작성원본, 시간판 } from './authoringStatus.js';
import { 이어서작성, 일, 확인글 } from './authoringTodoParts.js';
import { 줄보임, 펀QA행인가 } from './authoringView.js';
import { 확인창 } from './ConfirmBox.js';
import { use말, use언어 } from './i18n.js';
import { Modal } from './Modal.js';
import type { 판정 } from './role.js';
import { when, 기다림글자 } from './ui.js';

type 확인 = 'stop' | 'discard' | null;

interface Props {
  service: string;
  요청: AuthoringRow;
  /** 고른 서비스에서 이 사람이 할 수 있나 (role.ts `판정을만든다`) */
  할수: 판정;
  /** 기획서와 화면의 차이 수 (역방향). 0 이면 확인할 차이 항목을 안 낸다 */
  차이수: number;
  /** 머지를 뺀 최신 작성 실행의 셈 — 머지 행에는 셈이 없다. 남은 요구 수 · GitHub 직접 병합 안내가 이것을 본다 */
  커버리지?: AuthoringCoverage | null;
  /** 뿌리가 케이스 고치기면 온다 — 최신 실행이 반영 행이어도 고치기의 다음 단계를 낸다 (AuthoringEditParts.tsx) */
  고치기?: { 반영실패: boolean };
  /** 머지를 뺀 최신 작성 실행이 만든 케이스 — 반영이 끝난 머지 행에는 없다 */
  만든것?: AuthoringMadeCase[] | null;
  /** 「프로시저 작성」을 켠 애플리케이션 — 실행 종류가 하나라 「바로 실행」을 나누지 않는다 */
  한종류?: boolean;
  reload: () => void;
}

export function AuthoringTodo({ service, 요청, 할수, 차이수, 커버리지 = null, 고치기, 만든것 = null, 한종류 = false, reload }: Props) {
  const t = use말();
  const 언어 = use언어();
  const [열린, set열린] = useState<확인>(null);
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  // 다시 작성은 서버에 새 작성 요청을 만든다 — 누르기 전에 한 번 묻는다 (2026-11-26 사용자 · DESIGN.md 「모달」 ①)
  const [다시작성묻나, set다시작성묻나] = useState(false);

  const 보 = 줄보임(요청, Date.now());
  // DONE·FAILED 로 끝난 뒤 남은 멈춤 요청은 무시한다 (도메인/작성 §7 — 서버가 지우지 않는다)
  const 멈춤요청됨 = 요청.status === 'RUNNING' && 요청.stopRequestedAt != null;
  // 자식이 끝나고 올리는 중이면 서버가 멈춤을 안 받는다. 버튼이 사라진 까닭을 말한다
  const 올리는중 = 요청.status === 'RUNNING' && !멈춤요청됨 && 요청.canStop !== true && 요청.progress?.childRunning === false;

  /**
   * 누르면 곧장 서버로 가는 일(반영 · 다시 작성 · 이어서 작성). 새 실행은 같은 번호의 실행 기록에 쌓이므로
   * 이 쪽에 머물러 다시 읽는다 — 새 번호로 보내면 한 요청이 번호 여럿으로 흩어진다 (§7 「실행 기록」, 2026-09-29)
   */
  function 새줄로(만든다: () => Promise<{ id: number }>) {
    if (보내는중) return;
    set보내는중(true);
    set오류(null);
    void 만든다()
      .then(() => reload())
      .catch((err: unknown) => set오류(보류오류문장(err, 언어)))
      .finally(() => set보내는중(false));
  }

  /**
   * 남은 요구로 이어 작성 — 새 요청이라 **새 번호로 간다**(실행 기록 규칙의 예외, 도메인/작성 §3.6 「★ 원장」).
   * 서버가 막으면(다른 탭이 먼저 눌렀다) 까닭을 띄우고 다시 읽는다 — 항목이 까닭 줄로 바뀐다
   */
  function 새번호로(뿌리: number) {
    if (보내는중) return;
    set보내는중(true);
    set오류(null);
    void api
      .createAuthoringRequest(service, { kind: 'AUTHOR', continueFrom: 뿌리 })
      .then(({ id }) => {
        window.location.hash = `#/authoring/${String(id)}`;
      })
      .catch((err: unknown) => {
        set오류(보류오류문장(err, 언어));
        reload();
      })
      .finally(() => set보내는중(false));
  }

  function 닫는다() {
    set열린(null);
    set오류(null);
  }

  function 확인했다() {
    set보내는중(true);
    set오류(null);
    const 할일 =
      열린 === 'stop'
        ? api.stopAuthoring(service, 요청.id).then(() => {
            닫는다();
            reload();
          })
        : api.discardAuthoring(service, 요청.id).then(() => {
            // 폐기한 것은 목록에서 사라진다. 여기 남으면 사라진 행을 보고 있게 된다
            window.location.hash = '#/authoring';
          });
    void 할일.catch((err: unknown) => set오류(보류오류문장(err, 언어))).finally(() => set보내는중(false));
  }

  const 중단버튼 =
    요청.canStop === true ? (
      <button className="btn ghost" type="button" onClick={() => set열린('stop')}>
        {t('작성 중단')}
      </button>
    ) : null;
  const 폐기버튼 =
    요청.canDiscard === true ? (
      <button className="btn ghost" type="button" onClick={() => set열린('discard')}>
        {t('삭제')}
      </button>
    ) : null;

  let 본문: React.ReactNode;
  if (요청.discardedAt) {
    본문 = <p>{t('삭제됨')} · {when(요청.discardedAt, 언어)}</p>;
  } else if (고치기 !== undefined) {
    본문 = <고치기할일 {...{ service, 요청, 할수, 보내는중, 새줄로, 중단버튼, 폐기버튼 }} 반영실패={고치기.반영실패} />;
  } else if (요청.status === 'DRAFT') {
    본문 = (
      <>
        <p>{t('이 요청은 대기열에 들어가지 못했습니다. 삭제하고 새 요청으로 다시 넣으세요')}</p>
        <div className="btns">{폐기버튼}</div>
      </>
    );
  } else if (요청.status === 'PENDING' || 요청.status === 'RUNNING') {
    본문 = (
      <>
        <p>
          {보 === 'stalled'
            ? t('작성 응답이 끊겼습니다. 작성 중단을 누른 뒤 이어서 작성하세요')
            : t('지금은 없습니다. 작성이 완료되면 여기에 검토할 것이 생깁니다. 이 페이지를 닫아도 됩니다.')}
        </p>
        {멈춤요청됨 ? (
          <p className="hint">
            {t('중단하는 중')} · {when(요청.stopRequestedAt ?? '', 언어)}
          </p>
        ) : null}
        {올리는중 ? <p className="hint">{t('저장하고 PR 을 만드는 중 — 중단할 수 없습니다')}</p> : null}
        {중단버튼 === null ? null : (
          <>
            <div className="btns">{중단버튼}</div>
            <span className="hint">
              {요청.status === 'PENDING'
                ? t('아직 시작 전이라 누르면 바로 취소됩니다.')
                : t('30초 안에 중단됩니다. 만든 것은 남겨 두어 이어서 작성할 수 있습니다.')}
            </span>
          </>
        )}
      </>
    );
  } else if (요청.status === 'DONE' && 펀QA행인가(요청)) {
    // 반영할 PR 이 없다 — 결과는 [Fun QA] › [리포트]의 그 측정 리포트다. 실제 플레이만 한 측정은 원래 측정의 리포트에 덧붙는다 (도메인/게임-플레이 "fun QA 작성")
    본문 = (
      <>
        <p>{t('fun QA 리포트를 작성했습니다. 반영할 케이스는 없습니다')}</p>
        <div className="btns">
          <a className="btn" href={`#/funqa/${String(원래측정(요청.params) ?? 요청.id)}`}>
            {t('fun QA 리포트 보기')}
          </a>
          {폐기버튼}
        </div>
      </>
    );
  } else if (요청.status === 'DONE' && 요청.kind === 'MERGE') {
    본문 = <반영끝 {...{ service, 요청, 만든것, 한종류, 보내는중, 새번호로 }} 운영자={할수('설정')} 셈={커버리지} 권한={할수('작성요청')} />;
  } else if (요청.status === 'DONE') {
    본문 = <작성끝단계 {...{ service, 요청, 할수, 차이수, 커버리지, 보내는중, 새줄로, 폐기버튼, reload }} />;
  } else {
    // FAILED · STOPPED — 고른다. 중단이면 이어서 작성이 맨 앞이다 (시안 A, 2026-09-28 사용자)
    const 권한 = 할수('작성요청');
    const 원본 = 다시작성원본(요청);
    const 중단 = 요청.status === 'STOPPED';
    // 버튼이 없으면 왜 없는지 말한다 — 제목과 설명만 남고 버튼이 사라지면 누를 길을 찾아 헤맨다 (2026-09-28 검토)
    // 「처음부터 다시」를 두 상태 모두 말한다 — 이어서 작성과 헷갈리면 안 된다 (2026-09-28 검토)
    const 설명 = !권한
      ? t('다시 작성할 권한이 없습니다. 관리자에게 작성 쓰기 권한을 요청하세요.')
      : [
          요청.status === 'FAILED'
            ? t('원인을 먼저 수정한 뒤 누르세요. 넣었던 자료 그대로 같은 요청에서 처음부터 다시 실행합니다.')
            : t('넣었던 자료 그대로 같은 요청에서 처음부터 다시 실행합니다. 지금까지의 실행은 실행 기록에 남습니다.'),
          ...(요청.compare === true ? [t('대상 서버와 시작 주소도 원본 그대로 씁니다.')] : []),
        ].join(' ');
    const 다시작성 = (
      <일 표={중단 ? 'B' : 'A'} 제목={t('같은 자료로 다시 작성')} 설명={설명}>
        {권한 && 원본 !== null ? (
          <button
            className={중단 ? 'btn ghost' : 'btn'}
            type="button"
            disabled={보내는중}
            onClick={() => set다시작성묻나(true)}
          >
            <기다림글자 중={보내는중} 평소={t('같은 자료로 다시 작성')} 기다림={t('시작하는 중')} />
          </button>
        ) : null}
      </일>
    );
    본문 = (
      <ol>
        {중단 ? <이어서작성 service={service} 요청={요청} 권한={권한} 보내는중={보내는중} 새줄로={새줄로} /> : null}
        {다시작성}
        {폐기버튼 === null ? null : (
          <일
            표={중단 ? 'C' : 'B'}
            제목={t('삭제')}
            설명={중단 ? t('목록에서 사라집니다. 보관한 작업물도 삭제합니다. 통계와 토큰 기록은 남습니다.') : t('목록에서 사라집니다. 통계와 토큰 기록은 남습니다.')}
          >
            <div className="btns">{폐기버튼}</div>
          </일>
        )}
      </ol>
    );
  }

  // 카드와 같은 계산이어야 한다 — 마지막 신호의 elapsedSec 를 그대로 쓰면 카드는 19분, 이 창은 11분이라고 했다 (2026-09-28 화면 검사)
  const 시간 = 시간판(요청, Date.now());
  const 분 = Math.floor((시간.한도?.지난ms ?? 시간.걸린ms ?? 0) / 60_000);

  return (
    <section className="authoring-todo" aria-label={t('다음 단계')}>
      <h3>{t('다음 단계')}</h3>
      {본문}
      {열린 === null && 오류 !== null ? <p className="error-text">{오류}</p> : null}

      {!다시작성묻나 ? null : (
        <확인창
          제목={t('같은 자료로 다시 작성할까요?')}
          확인={t('다시 작성 시작')}
          onClose={() => set다시작성묻나(false)}
          on확인={() => {
            set다시작성묻나(false);
            const 원본 = 다시작성원본(요청);
            if (원본 !== null) 새줄로(() => api.createAuthoringRequest(service, { kind: 'RERUN', sourceId: 원본 }));
          }}
        >
          <p>{t('넣었던 자료 그대로 같은 요청에서 처음부터 다시 실행합니다. 지금까지의 실행은 실행 기록에 남습니다')}</p>
        </확인창>
      )}
      {열린 === null ? null : (
        <Modal
          제목={열린 === 'stop' ? t('작성을 중단할까요?') : t('이 요청을 삭제할까요?')}
          onClose={닫는다}
          버튼={
            <>
              <button className="btn ghost" type="button" onClick={닫는다}>
                {t('아니오')}
              </button>
              <button className="btn" type="button" disabled={보내는중} onClick={확인했다}>
                {열린 === 'stop'
                  ? 보내는중 ? t('중단하는 중') : t('작성 중단')
                  : 보내는중 ? t('삭제하는 중') : t('삭제')}
              </button>
            </>
          }
        >
          <p>
            {확인글(열린, 요청, 고치기 !== undefined, 분, t)}
            {열린 === 'discard' ? (
              <>
                <br />
                {t('복원할 수 없습니다.')}
              </>
            ) : null}
          </p>
          {/* 폐기는 PR 을 닫지 않는다(§7 discard) — 닫을 곳을 찾아 헤매지 않게 그 PR 로 바로 보낸다 (점검 12.13) */}
          {열린 === 'discard' && 요청.prUrl !== null ? (
            <p>
              <a href={요청.prUrl} target="_blank" rel="noreferrer">
                {t('PR 닫으러 가기')}
              </a>
            </p>
          ) : null}
          {오류 === null ? null : <p className="err">{오류}</p>}
        </Modal>
      )}
    </section>
  );
}
