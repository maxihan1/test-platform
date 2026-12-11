// 결정 목록 「테스트 업데이트」 탭의 「테스트가 확인하지 않은 화면」 — 줄마다 체크한 화면만 테스트 추가 · [제외](확인 창) · 제외한 화면 되돌리기 (도메인/작성 §3.6 「★ 결정 목록」 「제외한 화면」)
// [제외] · [되돌리기]는 적용 버튼을 안 기다리고 곧바로 서버에 간다 — 확인 창이 한 번 묻는다(2026-11-04 사용자)

import { useState } from 'react';

import { 로그인역할 } from '../prd/rules.js';
import type { EnvRow } from './api.js';
import { 막힘줄, type 고름하기 } from './AuthoringDecideItems.js';
import { 확인창 } from './ConfirmBox.js';
import { decideApi, type 결정항목 } from './decideApi.js';
import { 켜졌나, type 고른값 } from './decideView.js';
import { use말, use언어 } from './i18n.js';
import { 고른서버를적는다, 마지막서버 } from './layout.js';
import { Modal } from './Modal.js';
import { message, 기다림글자 } from './ui.js';

type 화면항목 = Extract<결정항목, { kind: 'SCREENS' }>;

/** 크롤러가 적은 로그인 상태 「로그인:일반 회원」은 「일반 회원 로그인」으로 읽는다. 그 밖(「로그아웃」 등)은 그대로 */
function 상태글(state: string, t: ReturnType<typeof use말>): string {
  const 역할 = 로그인역할(state);
  return 역할 === null ? state : t('{역할} 로그인', { 역할 });
}

/** 앱 화면 주소 `app:<액티비티>/<요소>` 의 요소가 기계 번호(12자리 16진수 · `패키지:id/이름` 리소스 id)인지 */
const 기계번호 = (요소: string): boolean => /^[0-9a-f]{12}$/.test(요소) || 요소.includes(':id/');

/**
 * 줄의 이름. 기록된 이름이 있으면 그것, 없으면 요소가 사람 말일 때 그 끝 조각, 둘 다 없으면 null("이름 없는 화면").
 * 웹 주소(`/settings/profile`)는 이름이 없을 때 주소 그대로가 가장 잘 읽힌다
 */
export function 화면이름(url: string, name: string): string | null {
  if (name.trim() !== '') return name.trim();
  if (!url.startsWith('app:')) return url;
  const 사이 = url.indexOf('/');
  const 요소 = 사이 < 0 ? '' : url.slice(사이 + 1);
  if (요소 === '' || 기계번호(요소)) return null;
  return 요소.split('/').filter((x) => x !== '').pop() ?? null;
}

/** 이름 옆에 작게 다는 자리. 앱 화면이면 액티비티 이름(`MainActivity`), 웹이면 이름이 따로 있을 때만 주소 */
export function 화면자리(url: string, name: string): string {
  if (!url.startsWith('app:')) return name.trim() === '' ? '' : url;
  const 액티비티 = url.slice(4).split('/')[0] ?? '';
  return 액티비티.split('.').pop() ?? 액티비티;
}

export function 화면고르기({
  service,
  x,
  고른,
  on고름,
  open,
  envs,
  on바뀜,
}: {
  service: string;
  x: 화면항목;
  고른: 고른값 | undefined;
  on고름: 고름하기;
  open: readonly number[];
  envs: readonly EnvRow[];
  /** 제외 · 되돌리기 뒤 목록을 다시 읽는다 */
  on바뀜: () => void;
}) {
  const t = use말();
  const 언어 = use언어();
  const [뺄것, set뺄것] = useState<{ url: string; name: string } | null>(null);
  const [되돌릴것, set되돌릴것] = useState<{ url: string; name: string } | null>(null);
  // 서버 답을 기다리는 화면의 주소 — 누른 줄의 단추만 글자가 바뀐다
  const [바쁨, set바쁨] = useState<string | null>(null);
  const [오류, set오류] = useState<string | null>(null);
  // 같은 화면은 한 줄, 로그인 상태는 그 아래 (2026-10-26 시작 질문)
  const 화면별 = new Map<string, { name: string; states: string[] }>();
  for (const s of x.screens ?? []) {
    const 줄 = 화면별.get(s.url) ?? { name: '', states: [] };
    화면별.set(s.url, { name: 줄.name === '' ? s.name : 줄.name, states: [...줄.states, s.state] });
  }
  const 고르나 = x.picks.includes('FIX') && 켜졌나(x);
  const 바꿀수있나 = x.blockedBy !== 'NO_WRITE';
  const 체크 = new Set(고른?.screens ?? []);
  const 서버필요 = x.env === null;
  const 체크바꾸기 = (새: Set<string>) =>
    on고름(x.key, 새.size === 0 ? null : { pick: 'FIX', screens: [...화면별.keys()].filter((u) => 새.has(u)), ...(서버필요 ? { env: 고른?.env ?? 마지막서버(service, envs) } : {}) });
  // 다시 탐색은 체크 대신 모든 화면이다 — 켜면 체크를 비우고, 끄면 아무것도 안 고른 처음으로 간다 (도메인/작성 §3.6 "제외한 화면" · LEFT-F1-01)
  const 다시 = 고른?.rescan === true;
  const 다시바꾸기 = () => on고름(x.key, 다시 ? null : { pick: 'FIX', rescan: true, ...(서버필요 ? { env: 고른?.env ?? 마지막서버(service, envs) } : {}) });

  async function 바꾸기(url: string, skip: boolean) {
    set바쁨(url);
    set오류(null);
    try {
      await decideApi.skipScreen(service, url, skip);
      if (skip && 체크.has(url)) 체크바꾸기(new Set([...체크].filter((u) => u !== url)));
      set뺄것(null);
      set되돌릴것(null);
      on바뀜();
    } catch (err) {
      set오류(message(err, 언어));
    }
    set바쁨(null);
  }

  return (
    <div className="decide-item">
      <div className="decide-qline">
        <span className="decide-q">
          {x.noRecord === true
            ? t('화면 기록이 아직 없습니다. 실제 화면 대조로 작성하면 테스트가 확인하지 않은 화면을 알 수 있습니다')
            : x.screens === null
              ? t('테스트가 확인하지 않은 화면이 있습니다')
              : 화면별.size === 0
                ? t('테스트가 확인하지 않은 화면이 없습니다')
                : t('테스트가 확인하지 않은 화면 {수}개입니다. 테스트를 만들 화면을 체크해 주세요', { 수: 화면별.size })}
        </span>
        {!고르나 || 다시 || 화면별.size < 2 ? null : (
          <button className="btn ghost small" type="button" onClick={() => 체크바꾸기(new Set(화면별.keys()))}>
            {t('전체 선택')}
          </button>
        )}
      </div>
      {x.needsApply === true ? <small className="hint">{t('승인 대기를 먼저 처리해 주세요')}</small> : null}
      {!고르나 || x.noRecord === true || 화면별.size === 0 ? null : (
        <div className="decide-rescan">
          <small className="hint">
            {다시 ? t('저장된 화면 기록을 쓰지 않고 모든 화면을 처음부터 다시 탐색합니다') : t('애플리케이션이 변경돼 목록이 맞지 않으면 처음부터 다시 탐색합니다')}
          </small>
          <button className="btn ghost small" type="button" aria-pressed={다시} onClick={다시바꾸기}>
            {t('처음부터 다시 탐색')}
          </button>
        </div>
      )}
      {[...화면별].map(([url, 줄]) => (
        <div key={url} className="decide-box decide-screen-row">
          {고르나 ? (
            <input
              type="checkbox"
              aria-label={`${줄.name === '' ? url : 줄.name} ${t('테스트 추가')}`}
              checked={체크.has(url)}
              disabled={다시}
              onChange={() => 체크바꾸기(new Set(체크.has(url) ? [...체크].filter((u) => u !== url) : [...체크, url]))}
            />
          ) : (
            <span />
          )}
          {/* 사람이 읽는 이름이 먼저다. 앱 화면 주소는 액티비티 · 요소 번호라 그대로 보이면 어떤 화면인지 모른다. 주소는 말풍선에 남긴다 */}
          <span title={url}>
            <span className="decide-screen-name">{화면이름(url, 줄.name) ?? t('이름 없는 화면')}</span>
            <small className="hint decide-states">{[화면자리(url, 줄.name), ...줄.states.map((s) => 상태글(s, t))].filter((x) => x !== '').join(' · ')}</small>
          </span>
          {!바꿀수있나 ? null : (
            <button className="btn ghost small" type="button" onClick={() => set뺄것({ url, name: 줄.name })}>
              {t('제외')}
            </button>
          )}
        </div>
      ))}
      {!서버필요 || (체크.size === 0 && !다시) ? null : (
        <label className="decide-text">
          {t('대상 서버')}
          <select
            value={고른?.env ?? ''}
            onChange={(e) => {
              고른서버를적는다(service, e.target.value);
              on고름(x.key, { ...고른!, env: e.target.value });
            }}
          >
            <option value="">{t('서버 선택')}</option>
            {envs.map((e) => (
              <option key={e.env} value={e.env}>
                {e.env}
              </option>
            ))}
          </select>
          {(고른?.env ?? '') === '' ? <small className="hint">{t('대상 서버를 선택하면 진행에 들어갑니다')}</small> : null}
        </label>
      )}
      {x.skipped.length === 0 ? null : (
        <details className="decide-skipped">
          <summary>{t('제외한 화면 {수}개', { 수: x.skipped.length })}</summary>
          {x.skipped.map((s) => (
            <div key={s.url} className="decide-saved">
              <span>
                {s.name === '' ? null : <>{s.name} · </>}
                <span className="prd-id">{s.url}</span>
              </span>
              {!바꿀수있나 ? null : (
                <button className="btn ghost small" type="button" disabled={바쁨 !== null} onClick={() => set되돌릴것({ url: s.url, name: s.name })}>
                  <기다림글자 중={바쁨 === s.url} 평소={t('복원')} 기다림={t('복원하는 중')} />
                </button>
              )}
            </div>
          ))}
        </details>
      )}
      {오류 === null || 뺄것 !== null ? null : <p className="error-text">{오류}</p>}
      <막힘줄 까닭={x.screens === null ? 'AUTHORING_OPEN' : x.blockedBy} open={open} />
      {뺄것 === null ? null : (
        <Modal
          제목={t('화면 제외')}
          onClose={() => set뺄것(null)}
          버튼={
            <>
              <button className="btn ghost" type="button" onClick={() => set뺄것(null)}>
                {t('취소')}
              </button>
              <button className="btn" type="button" disabled={바쁨 !== null} onClick={() => void 바꾸기(뺄것.url, true)}>
                <기다림글자 중={바쁨 === 뺄것.url} 평소={t('제외')} 기다림={t('제외하는 중')} />
              </button>
            </>
          }
        >
          <p>{t('{화면} 화면을 제외합니다', { 화면: 뺄것.name === '' ? 뺄것.url : `${뺄것.name} · ${뺄것.url}` })}</p>
          <ul className="decide-list">
            <li>{t('앞으로 테스트 업데이트에 나오지 않습니다')}</li>
            <li>{t('AI 가 이 화면 테스트를 만들지 않습니다')}</li>
            <li>{t('아래 「제외한 화면」에서 복원할 수 있습니다')}</li>
          </ul>
          {오류 === null ? null : <p className="error-text">{오류}</p>}
        </Modal>
      )}
      {되돌릴것 === null ? null : (
        <확인창
          제목={t('{이름} 화면을 다시 목록에 넣을까요?', { 이름: 되돌릴것.name === '' ? 되돌릴것.url : 되돌릴것.name })}
          확인={t('복원')}
          onClose={() => set되돌릴것(null)}
          on확인={() => {
            // 상자를 먼저 닫는다 — 두 번 눌러도 한 번만 보내고, 실패 줄이 상자 뒤에 숨지 않는다
            set되돌릴것(null);
            void 바꾸기(되돌릴것.url, false);
          }}
        >
          <p>{t('제외를 풀어 그 화면을 테스트 업데이트 목록에 다시 넣습니다. 넣은 뒤에 다시 제외할 수 있습니다')}</p>
        </확인창>
      )}
    </div>
  );
}
