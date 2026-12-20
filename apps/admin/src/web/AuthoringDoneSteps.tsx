// 작성이 끝나 PR 이 선 요청의 「다음 단계」 — 만든 케이스 확인 → 다른 곳 → 입력 → 중복 → 반영 → 계정 → 폐기를 한 줄로 (DESIGN.md 「작성 상태」 시안 A · 점검 12.12 · 12.15)
// 입력 · 중복 표를 그 단계 안에 편다 — 표가 맨 아래, 반영 단추가 맨 위에 있어 값을 다 넣고 다시 올라가야 했다

import { useState } from 'react';

import { 계정미등록종류, 준비없음종류 } from '../prd/heldText.js';
import { use준비칸, 계정없음일, 준비없음일 } from './AuthoringAccountHold.js';
import { api, type AuthoringAsset, type AuthoringCoverage, type AuthoringMadeCase, type AuthoringRow } from './api.js';
import { AuthoringConflicts } from './AuthoringConflicts.js';
import { AuthoringHeld, 보류진척 } from './AuthoringHeld.js';
import { 반영단계 } from './AuthoringMergeStep.js';
import { 남은요구이어작성, 일 } from './authoringTodoParts.js';
import { use말 } from './i18n.js';
import type { 판정 } from './role.js';
import { UI케이스인가, 결정필요주소 } from './route.js';
import { RunWindow } from './RunWindow.js';

/** 링크(#…)는 해시 라우터 주소를 덮는다 — 주소는 두고 그 자리로 내려가기만 한다 */
const 내려가기 = (id: string) => () => document.getElementById(id)?.scrollIntoView();

/** 셈에서 계정이 없어 제외한 요구 수 — 셈이 없거나 원장이 없으면 0 */
export function 계정없음수(셈: AuthoringCoverage | null): number {
  return 셈 === null || 'none' in 셈 ? 0 : (셈.excluded[계정미등록종류] ?? 0);
}

/** 셈에서 가이드에 준비 경로가 없어 제외한 요구 수 */
export function 준비없음수(셈: AuthoringCoverage | null): number {
  return 셈 === null || 'none' in 셈 ? 0 : (셈.excluded[준비없음종류] ?? 0);
}

interface Props {
  service: string;
  요청: AuthoringRow;
  할수: 판정;
  차이수: number;
  커버리지: AuthoringCoverage | null;
  보내는중: boolean;
  새줄로: (만든다: () => Promise<{ id: number }>) => void;
  폐기버튼: React.ReactNode;
  reload: () => void;
}

export function 작성끝단계({ service, 요청, 할수, 차이수, 커버리지, 보내는중, 새줄로, 폐기버튼, reload }: Props) {
  const t = use말();
  const held = 요청.held ?? [];
  const conflicts = 요청.conflicts ?? [];
  const 만든것 = 요청.cases ?? null;
  const 표시사본 = (요청.assets ?? []).filter((a: AuthoringAsset) => a.role === 'MARKED');
  const 계정 = 계정없음수(커버리지);
  const 준비 = use준비칸(service, 준비없음수(커버리지), 만든것);
  let 번호 = 0;
  const 다음 = () => String(++번호);

  if (요청.prUrl === null) {
    return (
      <>
        <p>{t('등록한 PR 이 없습니다. 아래 만든 것을 확인하세요.')}</p>
        {폐기버튼 === null ? null : <div className="btns">{폐기버튼}</div>}
      </>
    );
  }
  return (
    <ol>
      {만든것 === null ? (
        <일 표={다음()} 제목={t('만든 케이스 검토')} 설명={t('검토용 PR 로 등록했습니다. 읽어 보고 이상하면 PR 에 댓글을 남기세요.')}>
          <a className="btn ghost" href={요청.prUrl} target="_blank" rel="noreferrer">
            {t('만든 케이스 보기 (PR)')}
          </a>
        </일>
      ) : (
        <일
          표={다음()}
          제목={t('만든 케이스 {수}건 확인', { 수: 만든것.length })}
          설명={t('아래 표에서 이름 · 확인 내용 · 요구사항을 봅니다. 코드는 PR 에서 봅니다.')}
        >
          <div className="btns">
            <button className="btn ghost" type="button" onClick={내려가기('made-cases')}>
              {t('만든 케이스 보기')}
            </button>
            <a className="btn ghost" href={요청.prUrl} target="_blank" rel="noreferrer">
              {t('PR 열기')}
            </a>
          </div>
        </일>
      )}
      {차이수 === 0 ? null : (
        <일
          표={다음()}
          제목={t('기획서와 화면의 차이 {수}건 확인', { 수: 차이수 })}
          설명={t('화면에서 본 값으로 만든 케이스라 미확정 표시가 붙었습니다. 테스트 작성 › 결정 필요에서 어느 쪽이 맞는지 정하세요.')}
        >
          <div className="btns">
            <button className="btn ghost" type="button" onClick={내려가기('diffs')}>
              {t('차이 보기')}
            </button>
            {/* 애플리케이션 없이 열면 다른 애플리케이션 목록이 보일 수 있다(D21) */}
            <a className="btn ghost" href={결정필요주소(service)}>
              {t('결정 필요로 가기')}
            </a>
            {표시사본.map((a) => (
              <a key={a.id} className="btn ghost" href={api.authoringAssetUrl(요청.id, a.id)} download>
                {t('표시한 기획서 다운로드')}
              </a>
            ))}
          </div>
        </일>
      )}
      {held.length === 0 ? null : (
        <보류진척 표={다음()} held={held}>
          <AuthoringHeld service={service} 요청번호={요청.id} held={held} 편집={할수('작성요청')} reload={reload} />
        </보류진척>
      )}
      {/* 겹침은 반영이 겹침으로 실패한 뒤 그 반영의 원본(이 작성 실행)에 붙는다 */}
      {conflicts.length === 0 ? null : (
        <일
          표={다음()}
          제목={t('중복 케이스 {수}건 중 {고른}건 선택', { 수: conflicts.length, 고른: conflicts.length - (요청.conflictsOpen ?? 0) })}
          설명={t('두 케이스 비교를 눌러 내용을 보고 선택합니다.')}
        >
          <AuthoringConflicts service={service} 요청번호={요청.id} conflicts={conflicts} 새것={만든것} 편집={할수('작성요청')} reload={reload} />
        </일>
      )}
      <반영단계 service={service} 요청={요청} 표={다음()} 반영권한={할수('작성머지')} 보내는중={보내는중} 새줄로={새줄로} 커버리지={커버리지} />
      {계정 === 0 ? null : <계정없음일 service={service} 표={다음()} 수={계정} 운영자={할수('설정')} />}
      {준비 === null ? null : <준비없음일 표={다음()} 칸={준비} />}
      {/* 같은 기획서로 두 번 작성한 쪽이 「반영 대기」로 남지 않게 (PRD-F9-16) */}
      {폐기버튼 === null ? null : (
        <일 표={다음()} 제목={t('삭제')} 설명={t('반영하지 않을 테스트면 삭제합니다. 올라간 PR 은 삭제한 뒤 GitHub 에서 닫습니다.')}>
          <div className="btns">{폐기버튼}</div>
        </일>
      )}
    </ol>
  );
}

/**
 * 반영이 끝난 요청 — 넣은 케이스로 바로 이어 간다 (점검 12.3). 실행 하나에 한 종류만 담겨 기능 · UI 를 따로 건다(서버 runKind).
 * 「프로시저 작성」을 켠 애플리케이션(한종류)은 종류가 하나라 한 번에 건다 — 나눠 걸면 두 갈래가 같이 든 프로시저가 두 번 돈다 (작성 §3.6 「두 갈래」)
 * 남은 요구로 이어 작성은 누를 수 있을 때만 — 못 누르는 줄을 「할 수 없습니다」로 남기면 할 일처럼 읽힌다 (점검 N17)
 */
export function 반영끝({
  service,
  운영자,
  요청,
  만든것,
  한종류,
  셈,
  권한,
  보내는중,
  새번호로,
}: {
  service: string;
  운영자: boolean;
  요청: AuthoringRow;
  만든것: AuthoringMadeCase[] | null;
  한종류: boolean;
  셈: AuthoringCoverage | null;
  권한: boolean;
  보내는중: boolean;
  새번호로: (뿌리: number) => void;
}) {
  const t = use말();
  const [돌릴것, set돌릴것] = useState<string[] | null>(null);
  const 번호들 = (만든것 ?? []).map((c) => c.tcId);
  const UI번호들 = 번호들.filter(UI케이스인가);
  const 기능번호들 = 번호들.filter((n) => !UI케이스인가(n));
  const 실행들 = (
    한종류
      ? [{ 글: t('테스트 {수}건 바로 실행', { 수: 번호들.length }), 번호들 }]
      : [
          { 글: t('기능 테스트 {수}건 바로 실행', { 수: 기능번호들.length }), 번호들: 기능번호들 },
          { 글: t('UI 테스트 {수}건 바로 실행', { 수: UI번호들.length }), 번호들: UI번호들 },
        ]
  ).filter((g) => g.번호들.length > 0);
  // 이 칸을 모르는 옛 응답에는 안 그린다
  const 이어작성 = 요청.canContinue !== undefined && (요청.canContinue || typeof 요청.continuedBy === 'number');
  const 계정 = 계정없음수(셈);
  const 준비 = use준비칸(service, 준비없음수(셈), 만든것);
  // 칸 표는 보이는 칸만 차례로 매긴다
  const 보이는칸 = [이어작성, 계정 > 0, 준비 !== null];
  const 표of = (차례: number) => String.fromCharCode(65 + 보이는칸.slice(0, 차례).filter(Boolean).length);
  return (
    <>
      <p>
        {만든것 === null
          ? t('테스트가 반영됐습니다. 케이스 목록에서 새 케이스를 볼 수 있습니다.')
          : t('테스트 {수}건을 케이스 목록에 넣었습니다.', { 수: 만든것.length })}
      </p>
      <div className="btns">
        {실행들.map((g) => (
          <button key={g.글} className="btn" type="button" onClick={() => set돌릴것(g.번호들)}>
            {g.글}
          </button>
        ))}
        {만든것 === null ? (
          <a className="btn ghost" href="#/cases">
            {t('케이스 목록 열기')}
          </a>
        ) : (
          <button className="btn ghost" type="button" onClick={내려가기('made-cases')}>
            {t('만든 케이스 {수}건 보기', { 수: 만든것.length })}
          </button>
        )}
      </div>
      {!보이는칸.some(Boolean) ? null : (
        <ol>
          {이어작성 ? <남은요구이어작성 요청={요청} 셈={셈} 권한={권한} 보내는중={보내는중} 새번호로={새번호로} /> : null}
          {계정 === 0 ? null : <계정없음일 service={service} 표={표of(1)} 수={계정} 운영자={운영자} />}
          {준비 === null ? null : <준비없음일 표={표of(2)} 칸={준비} />}
        </ol>
      )}
      {돌릴것 === null ? null : <RunWindow tcIds={돌릴것} onClose={() => set돌릴것(null)} />}
    </>
  );
}
