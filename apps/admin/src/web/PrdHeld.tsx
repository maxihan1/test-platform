// 「PRD 관리」 할 일 칸의 보류 카드 둘 — 계정이 없어 못 쓴 요구(계정 등록 뒤) · 가이드에 준비 경로가 없어 못 쓴 요구(가이드 저장 뒤)를 보이고 그 요구만 이어 작성하게 한다
// (도메인/작성 §3.6 "★ 역할별 계정" "보류 카드" · "★ 준비 경로 요청")

import { useState } from 'react';

import { 준비묶음 } from '../prd/heldText.js';
import { api } from './api.js';
import { 보류오류문장 } from './AuthoringHeld.js';
import { 확인창 } from './ConfirmBox.js';
import { use지금앱 } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { 종류 } from './kind.js';
import type { PrdHeld } from './prdApi.js';
import { PRD항목주소 } from './route.js';

/** [남은 요구사항으로 이어 작성] 버튼 · 확인 창 · 오류. 두 카드가 같은 통로(작성 상세의 이어 작성)로 간다 */
function 이어작성({ service, 뿌리, 건수, 막힘 }: { service: string; 뿌리: number | null; 건수: number; 막힘: string }) {
  const t = use말();
  const 언어 = use언어();
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  const [묻나, set묻나] = useState(false);

  function 보내기(): void {
    if (보내는중 || 뿌리 === null) return;
    set보내는중(true);
    set오류(null);
    // 새 요청이라 새 번호로 간다 — 작성 상세의 「남은 요구로 이어 작성」과 같은 통로다
    void api
      .createAuthoringRequest(service, { kind: 'AUTHOR', continueFrom: 뿌리 })
      .then(({ id }) => {
        window.location.hash = `#/authoring/${String(id)}`;
      })
      .catch((err: unknown) => set오류(보류오류문장(err, 언어)))
      .finally(() => set보내는중(false));
  }

  return (
    <>
      <button className="btn small" disabled={보내는중 || 뿌리 === null} onClick={() => set묻나(true)}>
        {t('남은 요구사항으로 이어 작성')}
      </button>
      {뿌리 === null ? <span className="note">{막힘}</span> : null}
      {오류 === null ? null : (
        <span className="note" role="alert">
          {오류}
        </span>
      )}
      {!묻나 ? null : (
        <확인창
          제목={t('남은 요구사항 {수}건으로 작성을 시작할까요?', { 수: 건수 })}
          확인={t('작성 시작')}
          onClose={() => set묻나(false)}
          on확인={() => {
            set묻나(false);
            보내기();
          }}
        >
          <p>{t('이 요구사항만 다시 작성하는 새 작성 요청을 만들고 작성 상세로 이동합니다. 요청을 만들면 복원할 수 없고 작성 상세에서 중단만 할 수 있습니다')}</p>
        </확인창>
      )}
    </>
  );
}

export function PrdHeldCard({ service, held, 쓰나 }: { service: string; held: PrdHeld; 쓰나: boolean }) {
  const t = use말();
  const 건수 = Object.keys(held.reqs).length;
  const 다등록 = held.roles.length > 0 && held.roles.every((r) => r.registered);
  // 아직 계정이 없는 역할만 적는다 — 넣은 역할까지 적으면 무엇을 더 등록해야 하는지 흐려진다
  const 역할글 = held.roles.filter((r) => 다등록 || !r.registered).map((r) => r.role).join(' · ');

  return (
    <section className="prd-card" aria-labelledby="prd-held-title">
      <header>
        <h2 id="prd-held-title">
          {다등록
            ? t('보류 {건수}건 — {역할} 계정을 등록했습니다', { 건수, 역할: 역할글 })
            : t('보류 {건수}건 — {역할} 계정이 등록되지 않았습니다', { 건수, 역할: 역할글 })}
        </h2>
        <small>{다등록 ? t('이어 작성하면 이 요구사항만 다시 작성합니다') : t('등록하면 이 요구사항만 다시 작성합니다')}</small>
      </header>
      <footer>
        <a className="btn ghost small" href={`#/settings/${encodeURIComponent(service)}`}>
          {t('설정에서 계정 등록')}
        </a>
        {쓰나 ? (
          <이어작성
            service={service}
            뿌리={held.roles.some((r) => r.registered) ? held.continueFrom : null}
            건수={건수}
            막힘={다등록 ? t('이어 작성할 작성 요청이 없습니다') : t('계정을 등록한 뒤에 이어 작성할 수 있습니다')}
          />
        ) : null}
      </footer>
    </section>
  );
}

/** 가이드에 준비 경로가 없어 못 쓴 요구. 같은 상태끼리 묶어 무엇을 적어 주면 풀리는지 보인다. 이어 작성은 가이드를 그 뒤에 저장했을 때만 연다 */
export function PrdPrepCard({ service, held, 쓰나 }: { service: string; held: PrdHeld; 쓰나: boolean }) {
  const t = use말();
  const 앱종류 = use지금앱()?.kind;
  const { 가이드 } = 종류(앱종류);
  const 묶음 = 준비묶음(held.prep.reqs);
  const 건수 = Object.keys(held.prep.reqs).length;
  const 저장됨 = held.prep.guideSaved;
  // 계정 보류와 뿌리를 같이 쓴다. 가이드를 안 고쳤으면 다시 맡겨도 같은 제외만 나와 이 카드에서는 막는다
  const 뿌리 = 저장됨 ? held.continueFrom : null;

  return (
    <section className="prd-card" aria-labelledby="prd-prep-title">
      <header>
        <h2 id="prd-prep-title">{t('준비 경로가 없어 못 쓴 요구사항 {건수}건', { 건수 })}</h2>
        <small>
          {저장됨
            ? t('{가이드}를 저장했습니다. 이어 작성하면 이 요구사항만 다시 작성합니다', { 가이드: t(가이드) })
            : t('{가이드}에 아래 상태를 만드는 방법(API · 관리 명령)을 적고 저장하면 이 요구사항만 다시 작성합니다', { 가이드: t(가이드) })}
        </small>
      </header>
      <ul className="prd-prep-needs">
        {묶음.map((x) => (
          <li key={x.상태}>
            <span className="prd-prep-need">{x.상태}</span>
            <span className="prd-prep-count">{t('{건수}건', { 건수: x.번호들.length })}</span>
            <span className="prd-prep-reqs">
              {x.번호들.map((r) => (
                <a key={r} className="mono" href={PRD항목주소(r)}>
                  {r}
                </a>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <footer>
        <a className="btn ghost small" href="#/prd/guide">
          {t('{가이드} 열기', { 가이드: t(가이드) })}
        </a>
        {/* API 는 준비 API 가 API 문서에 있으면 된다. 문서에만 있고 가이드에 안 적혔으면 가이드에 한 줄 적어 저장한다 */}
        {앱종류 === 'API' ? (
          <a className="btn ghost small" href="#/api/docs">
            {t('API 문서 열기')}
          </a>
        ) : null}
        {쓰나 ? (
          <이어작성
            service={service}
            뿌리={뿌리}
            건수={건수}
            막힘={저장됨 ? t('이어 작성할 작성 요청이 없습니다') : t('가이드를 저장한 뒤에 이어 작성할 수 있습니다')}
          />
        ) : null}
      </footer>
    </section>
  );
}
