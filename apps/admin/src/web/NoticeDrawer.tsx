// 알림 서랍 — 오른쪽에서 나오는 가로막지 않는 패널. 볼 수 있는 서비스 전체의 최근 7일 끝난 실행 · 작성을 보인다 (SPEC 공통/5-화면공통 §8 「알림」)

import { useEffect, useRef, useState } from 'react';

import type { NoticeApproval, NoticeRecent, NoticeReserveFail } from './api.js';
import { use말, use언어 } from './i18n.js';
import { 서랍승인목록, 승인안읽은수, 승인열쇠, 승인줄만들기 } from './noticeApproval.js';
import { 서랍예약실패목록, 예약실패열쇠, 예약실패줄만들기 } from './noticeReserve.js';
import { 안읽은수 } from './noticeUnread.js';
import { 거르개, 끝난줄만들기, 서랍목록, 상대시각, 읽음열쇠 } from './noticeView.js';
import { use휴대폰 } from './phone.js';
import { 손잡이, use끌어닫기 } from './Sheet.js';

interface Props {
  recent: NoticeRecent[];
  /** 승인 전 QA 리포트 — 끝난 줄들 앞에 선다 */
  approvals: NoticeApproval[];
  /** 정기 실행 디바이스 예약 실패 — 승인 전 줄 다음에 선다 */
  reserveFails: NoticeReserveFail[];
  읽음: ReadonlySet<string>;
  지금: number;
  onClose: () => void;
  on읽음: (열쇠들: string[]) => void;
  /** 작성 · PRD 고리는 사이드바 서비스로 읽는다 — 누르기 전에 그 알림의 서비스로 바꾼다 */
  서비스바꿈: (접두사: string) => void;
}

/** 애플리케이션마다 몇 건인지. 많은 것 먼저. 같으면 서버가 준 차례(새것 먼저) */
function 앱별수(approvals: readonly NoticeApproval[]): string[] {
  const 수 = new Map<string, number>();
  for (const a of approvals) 수.set(a.serviceName, (수.get(a.serviceName) ?? 0) + 1);
  return [...수].sort((x, y) => y[1] - x[1]).map(([이름, n]) => `${이름} ${String(n)}`);
}

export function NoticeDrawer({ recent, approvals, reserveFails, 읽음, 지금, onClose, on읽음, 서비스바꿈 }: Props) {
  const t = use말();
  const 언어 = use언어();
  const [고른거르개, set거르개] = useState<거르개>('all');
  const 닫기 = useRef<HTMLButtonElement>(null);
  // 휴대폰에서는 아래에서 올라오는 전체 화면 판이라 다른 서랍처럼 손잡이로 끌어 닫는다 (DESIGN.md 「휴대폰의 창」)
  const 휴대폰 = use휴대폰();
  const 끌기 = use끌어닫기(onClose);

  // 모달이 아니라 포커스를 가두지 않는다. 다만 열면 닫는 버튼으로 들어가야 키보드만 쓰는 사람이 서랍을 찾는다
  useEffect(() => {
    닫기.current?.focus();
  }, []);

  useEffect(() => {
    const 누름 = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', 누름);
    return () => document.removeEventListener('keydown', 누름);
  }, [onClose]);

  const 안읽음 = 안읽은수(recent, 읽음) + 승인안읽은수(approvals, 읽음) + reserveFails.filter((r) => !읽음.has(예약실패열쇠(r))).length;
  const 예약목록 = 서랍예약실패목록(reserveFails, 읽음, 고른거르개);
  const 목록 = 서랍목록(recent, 읽음, 고른거르개);
  const 승인목록 = 서랍승인목록(approvals, 읽음, 고른거르개);
  const 칩들: [거르개, string][] = [
    ['all', t('전체')],
    ['run', t('실행')],
    ['authoring', t('작성')],
    ['unread', t('안 읽음 {수}', { 수: 안읽음 })],
  ];

  // 승인 전 리포트 한 줄. 묶음을 펼치면 이 줄들이 선다
  const 승인줄그리기 = (a: NoticeApproval) => {
        const 줄 = 승인줄만들기(a, 언어);
        return (
          <li key={줄.열쇠} className={읽음.has(줄.열쇠) ? 'nt-item' : 'nt-item unread'}>
            <a
              className="nt-item-link"
              href={줄.열기}
              onClick={() => {
                // 리포트 화면의 머리 · 목록으로 돌아가기는 사이드바 애플리케이션을 따른다. 그 리포트의 애플리케이션으로 맞춘다
                서비스바꿈(a.prefix);
                on읽음([줄.열쇠]);
                onClose();
              }}
            >
              <span className="nt-dot" aria-hidden="true" />
              <span className="nt-item-body">
                <span className="nt-item-title">{줄.머리}</span>
                <span className="nt-item-sub">{줄.서비스}</span>
              </span>
              <time className="nt-item-time" dateTime={줄.갱신때}>
                {상대시각(줄.갱신때, 지금, 언어)}
              </time>
            </a>
          </li>
        );
  };

  return (
    <aside className="nt-drawer" id="nt-drawer" aria-label={t('알림')} style={휴대폰 ? 끌기.판 : undefined}>
      {휴대폰 ? <손잡이 끌기={끌기} /> : null}
      <div className="nt-drawer-head">
        <h2>{t('알림')}</h2>
        <button className="btn ghost" onClick={() => on읽음([...recent.map(읽음열쇠), ...approvals.map(승인열쇠), ...reserveFails.map(예약실패열쇠)])} disabled={안읽음 === 0}>
          {t('모두 읽음 처리')}
        </button>
        <button ref={닫기} className="nt-x" aria-label={t('닫기')} onClick={onClose}>
          ×
        </button>
      </div>

      <div className="nt-chips">
        {칩들.map(([값, 글]) => (
          <button key={값} className={값 === 고른거르개 ? 'nt-chip on' : 'nt-chip'} aria-pressed={값 === 고른거르개} onClick={() => set거르개(값)}>
            {글}
          </button>
        ))}
      </div>

      {목록.length + 승인목록.length + 예약목록.length === 0 ? (
        <p className="nt-empty">{recent.length + approvals.length + reserveFails.length === 0 ? t('최근 7일 동안 종료된 실행과 작성이 없습니다') : t('조건에 맞는 알림이 없습니다')}</p>
      ) : (
        <ul className="nt-list">
          {승인목록.length === 0 ? null : 승인목록.length === 1 ? (
            승인줄그리기(승인목록[0])
          ) : (
            // 승인 전 리포트가 여럿이면 한 줄로 묶는다. 빌드 · 성능 실행마다 한 줄씩 쌓여 끝난 실행 · 작성 소식이 50줄 아래로 밀렸다
            <li className={승인목록.some((a) => !읽음.has(승인열쇠(a))) ? 'nt-item nt-group unread' : 'nt-item nt-group'}>
              <details>
                <summary className="nt-item-link">
                  <span className="nt-dot" aria-hidden="true" />
                  <span className="nt-item-body">
                    <span className="nt-item-title">{t('승인 전 QA 리포트 {수}건', { 수: 승인목록.length })}</span>
                    <span className="nt-item-sub">{앱별수(승인목록).join(' · ')}</span>
                  </span>
                  <span className="nt-group-caret" aria-hidden="true">
                    ▸
                  </span>
                </summary>
                <ul className="nt-sublist">{승인목록.map(승인줄그리기)}</ul>
              </details>
            </li>
          )}
          {예약목록.map((r) => {
            const 줄 = 예약실패줄만들기(r, 언어);
            return (
              <li key={줄.열쇠} className={읽음.has(줄.열쇠) ? 'nt-item' : 'nt-item unread'}>
                <a
                  className="nt-item-link"
                  href={줄.열기}
                  onClick={() => {
                    on읽음([줄.열쇠]);
                    onClose();
                  }}
                >
                  <span className="nt-dot" aria-hidden="true" />
                  <span className="nt-item-body">
                    <span className="nt-item-title">{줄.머리}</span>
                    <span className="nt-item-sub">{[r.reason, 줄.서비스].join(' · ')}</span>
                  </span>
                </a>
              </li>
            );
          })}
          {목록.map((n) => {
            const 줄 = 끝난줄만들기(n, 언어);
            const 안읽었나 = !읽음.has(줄.열쇠);
            return (
              <li key={줄.열쇠} className={안읽었나 ? 'nt-item unread' : 'nt-item'}>
                <a
                  className="nt-item-link"
                  href={줄.열기}
                  onClick={() => {
                    if (줄.종류 === 'authoring') 서비스바꿈(줄.접두사);
                    on읽음([줄.열쇠]);
                    onClose();
                  }}
                >
                  <span className="nt-dot" aria-hidden="true" />
                  <span className="nt-item-body">
                    <span className="nt-item-title">{줄.머리}</span>
                    <span className="nt-item-sub">{[...줄.집계, 줄.서비스].join(' · ')}</span>
                  </span>
                  <time className="nt-item-time" dateTime={줄.끝난때}>
                    {상대시각(줄.끝난때, 지금, 언어)}
                  </time>
                </a>
                {줄.확인필요 === 0 ? null : (
                  <div className="nt-item-prd">
                    <span className="case-tag">{t('PRD 확인 필요 {수}건', { 수: 줄.확인필요 })}</span>
                    <a
                      href="#/authoring?todo=1"
                      onClick={() => {
                        서비스바꿈(줄.접두사);
                        on읽음([줄.열쇠]);
                        onClose();
                      }}
                    >
                      {t('결정 필요 목록에서 확인')}
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="nt-foot">{t('볼 수 있는 애플리케이션 전체 · 최근 7일')}</p>
    </aside>
  );
}
