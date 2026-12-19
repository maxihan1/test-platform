// 작성 상세의 입력이 필요한 케이스(보류) — 다음 단계 안의 표 · 할 일에 따른 묶음 · 줄 아래 펼쳐 값 넣기 · 진척 (도메인/작성 §3.6 「★ 보류 케이스」 · 작성-케이스.md "화면은 할 일에 따라 묶는다" · DESIGN.md 「작성 상태」 시안 A)

import { Fragment, useState } from 'react';

import { 막는묶음인가, 보류묶음 } from '../catalog/heldGroup.js';
import { api, ApiError, type AuthoringHeld as 보류줄, type AuthoringHeldValue } from './api.js';
import { 값으로, 칸이름 } from './AuthoringHeldField.js';
import { 묶는다, 묶음글, 묶음머리, 보류줄칸, 상태, 원인머리, type 누름 } from './AuthoringHeldRow.js';
import { 일 } from './authoringTodoParts.js';
import { 확인창 } from './ConfirmBox.js';
import { use말, use언어, type 언어, t as 번역 } from './i18n.js';
import { message, 기다림글자 } from './ui.js';

// 보류 통로에서만 만나는 서버 코드. 모르면 공통 번역(message)으로 넘긴다 — AuthoringNew 의 작성오류와 같은 모양
const 보류오류: Record<string, string> = {
  HELD_OPEN: '입력이 필요한 케이스가 남아 있어 아직 반영할 수 없습니다. 새로고침해 보세요',
  HELD_UNKNOWN: '입력이 필요한 케이스를 읽지 못했습니다. 같은 자료로 다시 작성하세요.',
  NO_CONTINUE: '이 요청은 남은 요구사항으로 이어 작성할 수 없어 다음에 작성을 쓸 수 없습니다. 케이스 제외를 쓰세요',
  MERGE_ACTIVE: '반영이 대기 중이거나 진행 중이라 지금은 값을 변경할 수 없습니다',
  BAD_HELD: '넣은 값이 이 케이스의 칸과 맞지 않습니다',
};

export function 보류오류문장(err: unknown, 언어: 언어): string {
  const 말 = err instanceof ApiError ? 보류오류[err.code] : undefined;
  if (말 === undefined) return message(err, 언어);
  const 옮긴말 = 번역(말, 언어);
  return err instanceof ApiError && err.message !== '' ? `${옮긴말} — ${err.message}` : 옮긴말;
}

export function 보류셈(held: 보류줄[]): { 전체: number; 채움: number; 제거: number } {
  const 상태들 = held.map(상태);
  return { 전체: held.length, 채움: 상태들.filter((s) => s === 'filled').length, 제거: 상태들.filter((s) => s === 'removed' || s === 'later').length };
}

/** 반영 때 대상 서버를 물어야 하나 — 제거만 했으면 돌릴 케이스가 없다 */
export function 값을채웠나(held: 보류줄[]): boolean {
  return held.some((h) => h.input !== null && h.input.removed !== true);
}

/**
 * 다음 단계의 입력 칸 — 진척 막대 아래에 표를 바로 편다. 표가 반영 단계 바로 위라 값을 다 넣고 위로 올라가지 않는다 (점검 12.15).
 * 진척은 반영을 막는 묶음만 센다. 서버 heldOpen 과 같은 케이스다
 */
export function 보류진척({ 표, held, children }: { 표: string; held: 보류줄[]; children: React.ReactNode }) {
  const t = use말();
  const 막는것 = held.filter((h) => 막는묶음인가(보류묶음(h.reason)));
  if (막는것.length === 0) {
    const 남은것 = 묶는다(held).map((g) => t('{이름} {수}건', { 이름: t(묶음글[g.묶음].이름), 수: g.줄들.length }));
    return (
      <일 표={표} 제목={남은것.join(' · ')} 설명={t('반영을 막지 않습니다')}>
        {children}
      </일>
    );
  }
  const { 전체, 채움, 제거 } = 보류셈(막는것);
  return (
    <일 표={표} 제목={t('입력이 필요한 케이스 {전체}건 중 {처리}건 완료', { 전체, 처리: 채움 + 제거 })} 설명={t('입력 완료 {채움} · 제외 {제거}', { 채움, 제거 })}>
      <div className="status-bar held-bar" aria-hidden="true">
        <i style={{ width: `${String(Math.round(((채움 + 제거) / 전체) * 100))}%` }} />
      </div>
      {children}
    </일>
  );
}

interface Props {
  service: string;
  /** 보류를 가진 실행(최신 끝난 작성 실행) 번호 — 서버가 그 행에만 입력을 받는다 */
  요청번호: number;
  held: 보류줄[];
  /** 작성 쓰기 권한. **화면이 버튼을 안 그리는 것은 편의다** — 서버 gate 가 다시 막는다 */
  편집: boolean;
  reload: () => void;
}

export function AuthoringHeld({ service, 요청번호, held, 편집, reload }: Props) {
  const t = use말();
  const 언어 = use언어();
  const [열린, set열린] = useState<string | null>(null);
  const [초안들, set초안들] = useState<Record<string, string>>({});
  const [알림, set알림] = useState<{ tcId: string; 글: string; 오류: boolean } | null>(null);
  // 제외 · 복원 · 다음에 작성은 서버에 남는 값을 바꾼다 — 누르기 전에 한 번 묻는다 (2026-11-26 사용자 · DESIGN.md 「모달」 ①)
  const [묻는것, set묻는것] = useState<{ 제목: string; 본문: string; 단추: string; 실행: () => void } | null>(null);
  /** 여러 건을 차례로 보내는 묶음 단추(`group:PREP` · `cause:PREP:테스트 계정 없음` …) — 그동안 표의 단추가 모두 잠긴다 */
  const [보내는것, set보내는것] = useState<string | null>(null);
  const [일괄오류, set일괄오류] = useState<string | null>(null);
  const [펼친묶음, set펼친묶음] = useState<readonly 보류묶음[]>([]);

  if (held.length === 0) return null;

  function 보낸다(tcId: string, 일감: () => Promise<unknown>, 성공글: string | null) {
    set알림(null);
    void 일감()
      .then(() => {
        if (성공글 !== null) set알림({ tcId, 글: 성공글, 오류: false });
        reload();
      })
      .catch((err: unknown) => set알림({ tcId, 글: 보류오류문장(err, 언어), 오류: true }));
  }

  // 서버 통로는 한 건씩이라 차례로 보낸다(2026-12-19 사용자 승인). 하나가 거절되면 거기서 중단하고 몇 건을 넘겼는지 알린다. 이미 넘긴 것은 그대로 남는다
  function 모두넘긴다(무엇: string, 대상: 보류줄[]) {
    set보내는것(무엇);
    set알림(null);
    set일괄오류(null);
    let 된 = 0;
    void 대상
      .reduce<Promise<unknown>>(
        (앞, h) =>
          앞.then(() => api.putAuthoringHeld(service, 요청번호, h.tcId, { removed: true, later: true })).then(() => {
            된 += 1;
          }),
        Promise.resolve(),
      )
      .catch((err: unknown) => set일괄오류([t('{전체}건 중 {된}건을 넘긴 뒤 중단했습니다', { 전체: 대상.length, 된 }), 보류오류문장(err, 언어)].join('. ')))
      .finally(() => {
        set보내는것(null);
        reload();
      });
  }

  function 편다(h: 보류줄, 누른것: HTMLElement) {
    if (열린 === h.tcId) return set열린(null);
    // 좁은 화면에서 표가 오른쪽으로 밀린 채 펼치면 입력 칸이 화면 밖(왼쪽)에 그려진다 — 표를 왼쪽 끝으로 되돌린다
    const 표자리 = 누른것.closest('.authoring-diffs-wrap');
    if (표자리) 표자리.scrollLeft = 0;
    set열린(h.tcId);
    set알림(null);
    set초안들(Object.fromEntries(h.fields.map((f) => [칸이름(f), String(h.input?.[f.side]?.[f.key] ?? '')])));
  }

  // 한 칸을 벗어나면 그 케이스의 입력 전체를 보낸다 — 서버가 tcId 단위로 통째로 바꾼다
  function 저장(h: 보류줄, 바뀐칸: string, 새글: string) {
    const 지금 = { ...초안들, [바뀐칸]: 새글 };
    const 몸: { params?: Record<string, AuthoringHeldValue>; expected?: Record<string, AuthoringHeldValue> } = {};
    for (const f of h.fields) {
      const v = 값으로(f, 지금[칸이름(f)] ?? '');
      if (v === null) return set알림({ tcId: h.tcId, 글: t('숫자를 넣으세요'), 오류: true });
      if (v !== undefined) 몸[f.side] = { ...몸[f.side], [f.key]: v };
    }
    if (몸.params === undefined && 몸.expected === undefined) {
      if (h.input !== null) 보낸다(h.tcId, () => api.deleteAuthoringHeld(service, 요청번호, h.tcId), null);
      return;
    }
    보낸다(h.tcId, () => api.putAuthoringHeld(service, 요청번호, h.tcId, 몸), t('저장했습니다'));
  }

  function 묻는다(h: 보류줄, 무엇: 누름) {
    const 이름 = h.name ?? h.tcId;
    const 물음 = {
      제외: {
        제목: t('케이스 {이름}을 반영에서 제외할까요?', { 이름 }),
        본문: t('제외하면 이번 반영에서 빠지고, 이어 작성도 이 케이스의 요구사항을 다시 작성하지 않습니다. 역할 계정이 없어 보류한 케이스는 계정을 등록하면 다시 작성합니다. 반영하기 전에는 같은 줄의 [복원]으로 다시 넣을 수 있습니다'),
        단추: t('제외'),
        일감: () => api.putAuthoringHeld(service, 요청번호, h.tcId, { removed: true }),
      },
      다음: {
        제목: t('케이스 {이름}을 다음 이어 작성으로 넘길까요?', { 이름 }),
        본문: t('이번 반영에서는 케이스를 빼고, 반영 뒤 「남은 요구사항으로 이어 작성」을 누르면 이 케이스의 요구사항을 새 번호로 다시 작성합니다. 같은 줄의 「복원」을 누르면 다시 넣습니다'),
        단추: t('다음에 작성'),
        일감: () => api.putAuthoringHeld(service, 요청번호, h.tcId, { removed: true, later: true }),
      },
      복원: {
        제목: t('케이스 {이름}의 제외를 풀까요?', { 이름 }),
        본문: t('제외를 풀면 넣어 둔 입력값이 삭제되고 케이스가 「입력 필요」 상태가 됩니다. 삭제한 입력값은 복원할 수 없습니다'),
        단추: t('복원'),
        일감: () => api.deleteAuthoringHeld(service, 요청번호, h.tcId),
      },
    }[무엇];
    set묻는것({ 제목: 물음.제목, 본문: 물음.본문, 단추: 물음.단추, 실행: () => 보낸다(h.tcId, 물음.일감, null) });
  }

  // 막는 묶음만 둔다. 넣어 둔 값을 삭제하지 않으려고 입력 전인 케이스만 넘긴다. [케이스 제외]는 다시 맡지 않는 결정이라 묶지 않는다
  function 모두단추(무엇: string, 줄들: 보류줄[]) {
    const 대상 = 줄들.filter((h) => h.input === null);
    if (!편집 || 대상.length < 2) return null;
    return (
      <button
        className="btn ghost"
        type="button"
        disabled={보내는것 !== null}
        onClick={() =>
          set묻는것({
            제목: t('케이스 {수}건을 다음 이어 작성으로 넘길까요?', { 수: 대상.length }),
            본문: t('입력 전인 케이스 {수}건을 이번 반영에서 빼고, 반영 뒤 [남은 요구사항으로 이어 작성]을 누르면 요구사항을 새 번호로 다시 작성합니다. 값을 넣어 둔 케이스는 넘기지 않습니다. 줄마다 [복원]으로 다시 넣을 수 있습니다', {
              수: 대상.length,
            }),
            단추: t('다음에 작성'),
            실행: () => 모두넘긴다(무엇, 대상),
          })
        }
      >
        <기다림글자 중={보내는것 === 무엇} 평소={t('{수}건 모두 다음에 작성', { 수: 대상.length })} 기다림={t('저장하는 중')} />
      </button>
    );
  }

  const 접는다 = (k: 보류묶음) => set펼친묶음((앞) => (앞.includes(k) ? 앞.filter((x) => x !== k) : [...앞, k]));

  return (
    <section id="held" className="authoring-held" aria-label={t('입력이 필요한 케이스')}>
      <p className="hint">{t('AI 가 남긴 사유로 할 일을 나눴습니다. 넣은 값은 테스트의 기본값이 되고, 실행할 때 변경할 수 있습니다.')}</p>
      {일괄오류 === null ? null : (
        <p className="error-text" role="alert">
          {일괄오류}
        </p>
      )}
      <div className="authoring-diffs-wrap">
        <table className="dhist" aria-label={t('입력이 필요한 케이스')}>
          <thead>
            <tr>
              <th>{t('케이스')}</th>
              <th>{t('확인 내용')}</th>
              <th>{t('입력이 필요한 것')}</th>
              <th>{t('상태')}</th>
              <th />
            </tr>
          </thead>
          {묶는다(held).map(({ 묶음: k, 줄들, 원인들 }) => {
            const 막나 = 막는묶음인가(k);
            // 막지 않는 두 묶음은 사람이 할 일이 아니라 접어 둔다
            const 접힘 = !막나 && !펼친묶음.includes(k);
            return (
              <tbody key={k}>
                <묶음머리 k={k} 수={줄들.length} 막나={막나} 접힘={접힘} 접는다={() => 접는다(k)} 단추={막나 ? 모두단추(`group:${k}`, 줄들) : null} />
                {접힘
                  ? null
                  : 원인들.map(({ 원인, 줄들: 같은원인 }) => (
                      <Fragment key={원인}>
                        {/* 원인이 하나뿐인 묶음은 묶음 줄이 곧 원인 줄이다 */}
                        {원인들.length > 1 && 같은원인.length > 1 ? (
                          <원인머리 원인={원인} 수={같은원인.length} 단추={막나 ? 모두단추(`cause:${k}:${원인}`, 같은원인) : null} />
                        ) : null}
                        {같은원인.map((h) => (
                          <보류줄칸
                            key={h.tcId}
                            h={h}
                            막나={막나}
                            제외만={k === 'AI'}
                            펼침={열린 === h.tcId && 상태(h) !== 'removed' && 상태(h) !== 'later'}
                            편집={편집}
                            잠김={보내는것 !== null}
                            알림={알림?.tcId === h.tcId ? 알림 : null}
                            초안들={초안들}
                            고침={(칸, v) => set초안들((앞) => ({ ...앞, [칸]: v }))}
                            편다={(누른것) => 편다(h, 누른것)}
                            저장={(칸, v) => 저장(h, 칸, v)}
                            묻는다={(무엇) => 묻는다(h, 무엇)}
                          />
                        ))}
                      </Fragment>
                    ))}
              </tbody>
            );
          })}
        </table>
      </div>
      {묻는것 === null ? null : (
        <확인창
          제목={묻는것.제목}
          확인={묻는것.단추}
          onClose={() => set묻는것(null)}
          on확인={() => {
            set묻는것(null);
            묻는것.실행();
          }}
        >
          <p>{묻는것.본문}</p>
        </확인창>
      )}
    </section>
  );
}
