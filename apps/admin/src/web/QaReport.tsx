// QA 리포트 하나 보기 — 서버가 짓는 HTML 리포트를 화면 안에 싣고, 그 위에 버전 · 다운로드 · 승인 · 남은 리스크 문장 수정을 둔다 (도메인/리포팅 §8.21 「리포트 보기」 · 「승인」)
// 첫 장 · 종류별 구획을 화면이 따로 그리지 않는다 — 리포트 글은 서버 한 곳(reporting/qaReportText*.ts)이 짓고, 화면이 따로 지으면 같은 숫자를 다른 말로 적게 된다

import { useEffect, useRef, useState } from 'react';

import { ApiError, type User } from './api.js';
import { 확인창 } from './ConfirmBox.js';
import { Head } from './Head.js';
import { use말, use언어 } from './i18n.js';
import { 거절문장, 문장수정 } from './QaReportEdit.js';
import { qaReportApi, 리포트이름, 리포트파일주소, type 리포트응답, type 리포트형식 } from './qaReportApi.js';
import { 할수있나 } from './role.js';
import { Failed, Loading, useAsync, when, 기다림글자 } from './ui.js';

const 형식들: { 형식: 리포트형식; 이름: string }[] = [
  { 형식: 'PDF', 이름: 'PDF' },
  { 형식: 'HTML', 이름: 'HTML' },
  { 형식: 'DOCX', 이름: '워드' },
];

/** 화면이 미리 아는 막힘 — 서버가 잠금 안에서 다시 본다. AI 일은 응답에 상태가 없어 서버 거절로만 알린다 */
function 승인못하는까닭(r: 리포트응답): string | null {
  const 마지막 = Math.max(...r.versions.map((v) => v.version));
  if (r.version < 마지막) return '새 버전이 있습니다. 가장 최근 버전에서 승인할 수 있습니다';
  if (r.summary.overview.running > 0) return '진행 중인 실행이 완료되면 승인할 수 있습니다';
  return null;
}

/** 문서 높이에 iframe 을 맞춘다 — 안에서 따로 스크롤하면 휴대폰에서 화면 스크롤과 엉킨다. 사진이 늦게 오면 높이가 또 바뀐다 */
export function 문서칸({ src }: { src: string }) {
  const t = use말();
  const 틀 = useRef<HTMLIFrameElement>(null);
  const [실음, set실음] = useState(false);
  const 지켜봄 = useRef<ResizeObserver | null>(null);
  useEffect(() => () => 지켜봄.current?.disconnect(), []);
  const 맞춘다 = () => {
    const 문서 = 틀.current?.contentDocument;
    if (틀.current === null || 문서 === null || 문서 === undefined) return;
    // body 를 잰다 — documentElement 는 지금 칸 높이 아래로 안 줄어 펼친 절을 다시 접어도 빈칸이 남는다
    const 높이 = () => {
      if (틀.current !== null) 틀.current.style.height = `${String(문서.body.scrollHeight)}px`;
    };
    높이();
    지켜봄.current?.disconnect();
    if (typeof ResizeObserver !== 'undefined' && 문서.body !== null) {
      지켜봄.current = new ResizeObserver(높이);
      지켜봄.current.observe(문서.body);
    }
    set실음(true);
  };
  return (
    <div className="qar-doc-wrap">
      {실음 ? null : <Loading />}
      {/* 스크립트는 막고(리포트 HTML 에는 스크립트가 없다) 같은 출처만 열어 높이를 읽는다. 문서 안 링크(PR · 사진)는 새 탭으로 나간다 */}
      <iframe
        ref={틀}
        className="qar-doc"
        title={t('리포트 본문')}
        src={src}
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        onLoad={맞춘다}
      />
    </div>
  );
}

function 승인칸({ r, 관리자, on바뀜 }: { r: 리포트응답; 관리자: boolean; on바뀜: () => void }) {
  const t = use말();
  const 언어 = use언어();
  const [중, set중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  const [복사함, set복사함] = useState(false);
  const [묻나, set묻나] = useState(false);
  const a = r.approval;

  if (a !== null) {
    return (
      <div className="qar-sign">
        <p>
          <b>{t('승인됨 · {승인자}', { 승인자: a.byName ?? a.by })}</b> · {when(a.at, 언어)}
          {a.late ? <> · {t('사후 승인')}</> : null}
        </p>
        {a.sha256 === null ? null : (
          <p className="qar-hash">
            {/* 지문은 문서 안에 못 넣는다(자기 지문을 자기 안에 담을 수 없다) — 화면에 보인다 (§3.17 「첫 장」 승인) */}
            {t('PDF 지문')} <code title={a.sha256}>{a.sha256.slice(0, 12)}</code>
            <button
              type="button"
              className="btn ghost"
              onClick={() => void navigator.clipboard.writeText(a.sha256 ?? '').then(() => set복사함(true), () => set복사함(false))}
            >
              {복사함 ? t('복사함') : t('복사')}
            </button>
          </p>
        )}
      </div>
    );
  }
  // 승인은 관리자 일이다 — 못 하는 사람에게는 자리를 안 그린다(role.ts). 상태는 머리 칩이 말한다
  if (!관리자) return null;
  const 까닭 = 승인못하는까닭(r);
  const 승인 = async () => {
    set묻나(false);
    set중(true);
    set오류(null);
    try {
      await qaReportApi.approve(r.id);
      on바뀜();
    } catch (e) {
      set오류(거절문장(e, t, 언어));
      // 그사이 남이 승인했거나 새 버전이 섰으면 지금 상태를 다시 읽는다
      if (e instanceof ApiError && (e.code === 'ALREADY_APPROVED' || e.code === 'NOT_LATEST')) on바뀜();
    } finally {
      set중(false);
    }
  };
  return (
    // 문서를 읽는 동안 늘 보이는 아래 고정 줄이다. 위 칸에 두면 읽기 전에 누르는 자리였고, 다 읽은 뒤에는 위로 다시 올라가야 했다
    <div className="qar-bar">
      <p>
        {t('승인은 이 리포트의 시험 범위와 결과를 확인했다는 뜻입니다')}
        {까닭 === null ? null : <span className="hint qar-bar-why">{t(까닭)}</span>}
      </p>
      <div className="qar-acts">
        <button type="button" className="btn primary" disabled={까닭 !== null || 중} onClick={() => set묻나(true)}>
          <기다림글자 중={중} 평소={t('승인')} 기다림={t('승인하는 중')} />
        </button>
      </div>
      {!묻나 ? null : (
        <확인창 제목={t('QA 리포트를 승인할까요?')} 확인={t('승인')} onClose={() => set묻나(false)} on확인={() => void 승인()}>
          <p>{t('「{이름}」 버전 {버전} 을 지금 내용의 PDF 로 저장합니다. 승인은 취소할 수 없고 이 버전은 더 이상 수정할 수 없습니다', { 이름: 리포트이름(r, t), 버전: r.version })}</p>
        </확인창>
      )}
      {오류 === null ? null : (
        <p className="qar-error" role="alert">
          {오류}
        </p>
      )}
    </div>
  );
}

export function QaReport({ id, user }: { id: number; user: User }) {
  const t = use말();
  const 리포트 = useAsync(() => qaReportApi.get(id), [id]);
  // 승인 · 문장 수정 뒤 문서를 다시 받는다 — key 가 바뀌면 iframe 이 새로 실린다
  const [판, set판] = useState(0);
  const 다시 = () => {
    void 리포트.reload();
    set판((n) => n + 1);
  };

  if (리포트.error !== null) return <Failed error={리포트.error} />;
  if (리포트.data === null) return <Loading />;
  const r = 리포트.data;
  const 승인됨 = r.approval !== null;
  const 쓰나 = 할수있나(user, r.service, '실행');

  return (
    <div className="qar qar-view">
      <Head
        위치={t('QA 리포트')}
        제목={리포트이름(r, t)}
        부제={
          <span className="qar-sub">
            <span className={승인됨 ? 'qar-state ok' : 'qar-state wait'}>{승인됨 ? t('승인됨') : t('승인 전')}</span>
            {r.summary.overview.serviceName} · {r.env}
            {r.versions.length > 1 ? (
              <select
                aria-label={t('버전')}
                value={r.id}
                // 버전마다 리포트 번호가 달라 주소를 바꾼다 — 보낸 주소로 같은 버전이 열린다
                onChange={(e) => {
                  window.location.hash = `#/qa-reports/${e.target.value}`;
                }}
              >
                {r.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {t('버전 {버전}', { 버전: v.version })}
                    {v.approvedAt === null ? '' : ` · ${t('승인됨')}`}
                  </option>
                ))}
              </select>
            ) : (
              <> · {t('버전 {버전}', { 버전: r.version })}</>
            )}
          </span>
        }
        행동={
          <details className="qar-down">
            <summary className="btn ghost">{t('다운로드')}</summary>
            <ul>
              {형식들.map((f) => (
                <li key={f.형식}>
                  <a href={리포트파일주소(r.id, f.형식)} target="_blank" rel="noreferrer">
                    {f.형식 === 'DOCX' ? t(f.이름) : f.이름}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        }
      />
      <div className="qar-panel">
        {승인됨 ? <승인칸 r={r} 관리자={user.role === 'admin'} on바뀜={다시} /> : null}
        {/* 승인된 버전은 서버가 409 로 막는다 — 단추를 안 그린다 */}
        {쓰나 && !승인됨 ? (
          <문장수정
            key={`${String(r.id)}:${r.updatedAt}`}
            ai={r.ai}
            저장하기={(글) => qaReportApi.saveAi(r.id, 글)}
            단추={t('남은 리스크 문장 수정')}
            이름={t('남은 리스크')}
            on바뀜={다시}
          />
        ) : null}
      </div>
      {/* 판이 바뀌면 칸을 새로 그린다 — 다시 싣는 동안 「불러오는 중」이 다시 보이게 */}
      <문서칸 key={판} src={리포트파일주소(r.id, 'HTML')} />
      {승인됨 ? null : <승인칸 r={r} 관리자={user.role === 'admin'} on바뀜={다시} />}
    </div>
  );
}
