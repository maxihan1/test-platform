// 작성 상세 「다음 단계」의 계정 없음 칸 — 어느 역할 계정이 없어 어느 요구를 못 썼는지와 넣을 곳 (도메인/작성 §3.6 「★ 역할별 계정」 · 점검 12.4) · 가이드에 준비 경로가 없어 못 쓴 요구 칸

import { 준비묶음 } from '../prd/heldText.js';
import { 일 } from './authoringTodoParts.js';
import { use지금앱 } from './Head.js';
import { use말 } from './i18n.js';
import { 종류 } from './kind.js';
import { prdApi, type PrdHeld } from './prdApi.js';
import { PRD항목주소 } from './route.js';
import { useAsync } from './ui.js';

/**
 * 셈은 이 실행 것(건수)이고 역할 · 요구 번호는 「PRD 관리」 보류 카드가 읽는 서비스 지금 값이다 —
 * 작성 응답에는 역할이 없다(계약 밖). 둘이 어긋나면(그새 계정을 넣었다) 지금 값을 믿는다
 */
export function 계정없음일({ service, 표, 수, 운영자 }: { service: string; 표: string; 수: number; 운영자: boolean }) {
  const t = use말();
  const 지금 = useAsync<PrdHeld>(() => prdApi.now(service).then((p) => p.held), [service]);
  const held = 지금.data;
  const 없는역할 = held === null ? [] : held.roles.filter((r) => !r.registered).map((r) => r.role);
  const 번호들 = held === null ? [] : Object.entries(held.reqs).filter(([, 역할들]) => 역할들.some((r) => 없는역할.includes(r))).map(([번호]) => 번호);

  // 그새 계정을 다 넣었으면 이어 작성은 「PRD 관리」 보류 카드가 맡는다
  if (held !== null && 없는역할.length === 0) {
    return (
      <일 표={표} 제목={t('계정이 없어 못 쓴 요구사항 {수}건', { 수 })} 설명={t('필요한 계정을 모두 등록했습니다. PRD 관리에서 이 요구사항만 이어 작성하세요')}>
        <a className="btn ghost" href="#/prd">
          {t('PRD 관리로 가기')}
        </a>
      </일>
    );
  }
  const 역할 = 없는역할.join(' · ');
  const 설명 =
    held === null
      ? t('역할 계정이 없어 테스트를 못 쓴 요구사항입니다. 계정을 등록하면 이 요구사항만 이어 작성합니다')
      : t('{역할} 계정이 없어 테스트를 못 썼습니다. 계정을 등록하면 이 요구사항만 이어 작성합니다', { 역할 });
  return (
    <일 표={표} 제목={t('계정이 없어 못 쓴 요구사항 {수}건', { 수 })} 설명={설명}>
      {지금.error === null ? null : <p className="hint">{지금.error}</p>}
      {번호들.length === 0 ? null : (
        <p className="made-reqs">
          {/* 수는 이 실행 셈이고 번호는 서비스 지금 값이라 어긋날 수 있다 — 무엇의 번호인지 적는다 (코드 검토) */}
          <span className="hint">{t('이 애플리케이션에서 이 계정이 없어 작성하지 못한 요구사항')}</span>{' '}
          {번호들.map((r) => (
            <a key={r} className="mono made-req" href={PRD항목주소(r)}>
              {r}
            </a>
          ))}
        </p>
      )}
      {/* 설정 메뉴가 없는 사람에게 「설정에서」는 따라갈 수 없는 길이다 (점검 11.3) */}
      {운영자 ? (
        <a className="btn ghost" href={`#/settings/${encodeURIComponent(service)}`}>
          {역할 === '' ? t('설정에서 계정 등록') : t('설정에서 {역할} 계정 등록', { 역할 })}
        </a>
      ) : (
        <p className="hint">{역할 === '' ? t('관리자에게 계정 등록을 요청하세요') : t('관리자에게 {역할} 계정 등록을 요청하세요', { 역할 })}</p>
      )}
    </일>
  );
}

/**
 * [다음 단계]의 준비 경로 없음 칸. 상태 묶음은 [PRD 관리] 카드가 읽는 애플리케이션 지금 값이다(계정 칸과 같은 이유).
 * 제목 건수는 묶음이 서면 그 합이고 없으면 이 실행 집계다. 집계는 케이스가 있는 준비 줄을 빼고 세어 묶음과 어긋났다 (작성-케이스 "★ 준비 경로 요청" 표 "화면" · 2026-12-18).
 * 가이드를 저장하면 이어 작성은 [PRD 관리] 카드가 맡는다
 */
export function 준비없음일({ service, 표, 수 }: { service: string; 표: string; 수: number }) {
  const t = use말();
  const { 가이드 } = 종류(use지금앱()?.kind);
  const 지금 = useAsync<PrdHeld>(() => prdApi.now(service).then((p) => p.held), [service]);
  const 묶음 = 지금.data === null ? [] : 준비묶음(지금.data.prep.reqs);
  return (
    <일
      표={표}
      제목={t('준비 경로가 없어 못 쓴 요구사항 {수}건', { 수: 묶음.length === 0 ? 수 : 묶음.reduce((a, x) => a + x.번호들.length, 0) })}
      설명={t('{가이드}에 아래 상태를 만드는 방법(API · 관리 명령)을 적고 저장하면 이 요구사항만 이어 작성합니다', { 가이드: t(가이드) })}
    >
      {지금.error === null ? null : <p className="hint">{지금.error}</p>}
      {묶음.length === 0 ? null : (
        <ul className="prd-prep-needs">
          {묶음.map((x) => (
            <li key={x.상태}>
              <span className="prd-prep-need">{x.상태}</span>
              <span className="prd-prep-count">{t('{건수}건', { 건수: x.번호들.length })}</span>
            </li>
          ))}
        </ul>
      )}
      <a className="btn ghost" href="#/prd/guide">
        {t('{가이드} 열기', { 가이드: t(가이드) })}
      </a>
    </일>
  );
}
