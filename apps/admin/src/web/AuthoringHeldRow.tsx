// 입력이 필요한 케이스 표의 줄들 — 묶음 줄 · 원인 줄 · 케이스 한 줄과 펼친 입력 줄. 묶음에 따라 버튼이 달라진다 (도메인/작성-케이스.md "화면은 할 일에 따라 묶는다")

import type { ReactNode } from 'react';

import { 묶음차례, 보류묶음, 보류원인 } from '../catalog/heldGroup.js';
import type { AuthoringHeld as 보류줄 } from './api.js';
import { 입력칸, 칸이름 } from './AuthoringHeldField.js';
import { use말, use언어 } from './i18n.js';
import { when } from './ui.js';

// 이름의 정본은 heldGroup.ts 묶음이름이다(보류 시트도 쓴다). 화면 글자는 번역 표의 키라 여기 한 번 더 적고, 같은지는 화면 테스트가 본다
export const 묶음글: Record<보류묶음, { 이름: string; 설명: string }> = {
  BUG: { 이름: '결함으로 보이는 케이스', 설명: 'AI 가 기획서와 다르게 동작한다고 본 케이스입니다. [다음에 작성]을 누르면 반영 뒤 [남은 요구사항으로 이어 작성]이 다시 작성하고 결함인지는 [결함 판정]에서 정합니다.' },
  EXPECT: { 이름: '기대 결과를 정할 케이스', 설명: '기획서에 판정 기준이 없거나 자료끼리 기준이 달라 AI 가 정하지 못한 케이스입니다. 입력할 칸이 있으면 기대 결과를 넣습니다.' },
  PREP: {
    이름: '준비가 필요한 케이스',
    설명: '계정 · 키 · 데이터 같은 전제가 없어 실행하지 못한 케이스입니다. 준비한 뒤 [다음에 작성]을 누르면 반영 뒤 [남은 요구사항으로 이어 작성]이 다시 작성합니다.',
  },
  RERUN: { 이름: '다시 실행할 케이스', 설명: '디바이스 · 대상 서버 문제나 계정 · 테스트 데이터 준비 실패로 실행하지 못한 케이스입니다. 사유의 문제를 해결한 뒤 [다음에 작성]을 누르면 반영 뒤 [남은 요구사항으로 이어 작성]이 다시 작성하고 실행합니다.' },
  NOAUTO: { 이름: '자동으로 확인할 수 없는 케이스', 설명: '전제를 만들 수단이 앱이나 테스트 환경에 없는 케이스입니다. 반영을 막지 않고, 실행할 때 건너뜁니다. 필요 없으면 [케이스 제외]를 누릅니다.' },
  AI: { 이름: 'AI 가 이어서 확인할 케이스', 설명: '작성이 마지막 실행까지 Fail 이라 남긴 케이스입니다. 반영을 막지 않고, 반영한 뒤 [남은 Fail 수정]으로 이어서 수정합니다.' },
};

export interface 묶음줄 {
  묶음: 보류묶음;
  줄들: 보류줄[];
  원인들: { 원인: string; 줄들: 보류줄[] }[];
}

/** 묶음 차례대로, 묶음 안은 같은 원인이 많은 순으로 — 같은 원인을 한 번에 정하려는 것이다 (점검 D5) */
export function 묶는다(held: 보류줄[]): 묶음줄[] {
  return 묶음차례.flatMap((k) => {
    const 모음 = new Map<string, 보류줄[]>();
    for (const h of held.filter((x) => 보류묶음(x.reason) === k)) 모음.set(보류원인(h.reason), [...(모음.get(보류원인(h.reason)) ?? []), h]);
    const 원인들 = [...모음]
      .map(([원인, 줄들]) => ({ 원인, 줄들 }))
      .sort((a, b) => b.줄들.length - a.줄들.length || a.원인.localeCompare(b.원인, 'ko'));
    return 원인들.length === 0 ? [] : [{ 묶음: k, 줄들: 원인들.flatMap((w) => w.줄들), 원인들 }];
  });
}

export type 상태 = 'open' | 'filled' | 'removed' | 'later';

/** 서버 `held.ts` 의 끝났나 와 같은 규칙 — 칸이 모두 차야 채운 것, 칸이 없으면 제거해야 끝난다 */
export function 상태(h: 보류줄): 상태 {
  if (h.input?.removed === true) return h.input.later === true ? 'later' : 'removed';
  const 다찼나 = h.fields.length > 0 && h.fields.every((f) => h.input?.[f.side]?.[f.key] !== undefined);
  return 다찼나 ? 'filled' : 'open';
}

// 사유 헤더("판정 불가 — " · "보류 — ")는 묶음 이름이 이미 말한다
const 헤더뗀 = (사유: string): string => 사유.replace(/^[^—]*—\s*/u, '');

export type 누름 = '제외' | '다음' | '복원';

/** 묶음 줄 — 이름 · 건수 · 할 일 한 문장. 표가 오른쪽으로 밀려도 글이 보이게 왼쪽에 붙인다 */
export function 묶음머리({ k, 수, 막나, 접힘, 접는다, 단추 }: { k: 보류묶음; 수: number; 막나: boolean; 접힘: boolean; 접는다: () => void; 단추: ReactNode }) {
  const t = use말();
  return (
    <tr className="held-group">
      <th colSpan={5} scope="rowgroup">
        <div className="held-sticky">
          <div className="held-head">
            <b>{t(묶음글[k].이름)}</b>
            <span className="hint">{t('{수}건', { 수 })}</span>
            {막나 ? (
              단추
            ) : (
              <button className="btn ghost" type="button" aria-expanded={!접힘} onClick={접는다}>
                {접힘 ? t('펼치기') : t('접기')}
              </button>
            )}
          </div>
          <p className="hint">{t(묶음글[k].설명)}</p>
        </div>
      </th>
    </tr>
  );
}

/** 같은 원인이 2건 이상인 줄 — 원인 글은 AI 가 남긴 사유라 옮기지 않는다 */
export function 원인머리({ 원인, 수, 단추 }: { 원인: string; 수: number; 단추: ReactNode }) {
  const t = use말();
  return (
    <tr className="held-cause">
      <td colSpan={5}>
        <div className="held-sticky held-head">
          <span>{원인}</span>
          <span className="hint">{t('{수}건', { 수 })}</span>
          {단추}
        </div>
      </td>
    </tr>
  );
}

interface Props {
  h: 보류줄;
  /** 반영을 막지 않는 묶음은 입력 전이라고 적지 않는다. 사람이 할 일이 아니다 */
  막나: boolean;
  /** AI 가 이어서 확인할 케이스는 [케이스 제외]만 둔다. 파일을 남겨 반영 뒤 [남은 Fail 수정]이 맡는다 */
  제외만: boolean;
  펼침: boolean;
  편집: boolean;
  /** 여러 건을 차례로 보내는 동안은 줄 버튼도 잠근다 */
  잠김: boolean;
  알림: { 글: string; 오류: boolean } | null;
  초안들: Record<string, string>;
  고침: (칸: string, 글: string) => void;
  편다: (누른것: HTMLElement) => void;
  저장: (칸: string, 글: string) => void;
  묻는다: (무엇: 누름) => void;
}

export function 보류줄칸({ h, 막나, 제외만, 펼침, 편집, 잠김, 알림, 초안들, 고침, 편다, 저장, 묻는다 }: Props) {
  const t = use말();
  const 언어 = use언어();
  const s = 상태(h);
  const 뺌 = s === 'removed' || s === 'later';
  const 상태글: Record<상태, string> = { open: 막나 ? t('입력 전') : '', filled: t('입력 완료'), removed: t('제외함'), later: t('다음 이어 작성에서 작성') };
  return (
    <>
      <tr className={펼침 ? 'open' : undefined}>
        <td className="mono">{h.tcId}</td>
        <td className={뺌 ? 'held-rm' : undefined}>
          {/* 파일 경로는 사람이 할 일과 상관없다 — 이름이 없는 옛 응답에만 쓴다 */}
          {h.name ?? <span className="mono">{h.file}</span>}
        </td>
        <td>{헤더뗀(h.reason)}</td>
        <td className="held-state">
          <span className={뺌 ? 'held-rm' : undefined}>{상태글[s]}</span>
          {h.input === null ? null : (
            <span className="hint">
              <br />
              {h.input.by} · {when(h.input.at, 언어)}
            </span>
          )}
          {알림 !== null && !펼침 ? <p className={알림.오류 ? 'error-text' : 'hint'}>{알림.글}</p> : null}
        </td>
        <td className="held-btns">
          {!편집 ? null : 뺌 ? (
            <button className="btn ghost" type="button" disabled={잠김} onClick={() => 묻는다('복원')}>
              {t('복원')}
            </button>
          ) : (
            <>
              {제외만 || h.fields.length === 0 ? null : (
                <button className="btn ghost" type="button" disabled={잠김} aria-expanded={펼침} onClick={(e) => 편다(e.currentTarget)}>
                  {펼침 ? t('접기') : t('입력')}
                </button>
              )}
              <button className="btn ghost" type="button" disabled={잠김} onClick={() => 묻는다('제외')}>
                {t('케이스 제외')}
              </button>
              {/* 이번 반영에서만 빼고 다음 이어 작성이 그 요구를 다시 쓴다 — 제외는 영영 뺀다 (작성 §3.6 "★ 보류 케이스" · 2026-11-30 사용자) */}
              {제외만 ? null : (
                <button className="btn ghost" type="button" disabled={잠김} onClick={() => 묻는다('다음')}>
                  {t('다음에 작성')}
                </button>
              )}
            </>
          )}
        </td>
      </tr>
      {펼침 ? (
        <tr className="open">
          <td colSpan={5}>
            <div className="held-open">
              <div className="held-fields">
                {h.fields.map((f) => (
                  <입력칸 key={칸이름(f)} f={f} 값={초안들[칸이름(f)] ?? ''} 바꿈={(v) => 고침(칸이름(f), v)} 벗어남={(v) => 저장(칸이름(f), v)} />
                ))}
              </div>
              <p className={알림?.오류 === true ? 'error-text' : 'hint'}>{알림 === null ? t('칸을 벗어나면 바로 저장됩니다') : 알림.글}</p>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
