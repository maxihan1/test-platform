// 반영이 실패했을 때 이유와 그 이유에 맞는 다음 길 — 실패한 반영은 최신 실행에서 빠져 이유가 실행 기록에만 남았다 (도메인/작성 §3.6 「★ 반영 때 겹침 검사」 · 점검 12.5)

import { useState } from 'react';

import { api, type AuthoringRun } from './api.js';
import { 실패글 } from './authoringFailText.js';
import { 확인창 } from './ConfirmBox.js';
import { use말, use언어 } from './i18n.js';
import { message, 기다림글자 } from './ui.js';

/**
 * 에이전트 반영 실패 글(scripts/authoring-merge.ts · authoring-held-merge.ts 끝내기 error)의 첫머리로 나눈다. 값은 화면 글자가 아니라 종류 이름이다.
 * 모르는 글은 그 밖(OTHER)이다. 다시 반영을 먼저 권하고 같은 자료로 다시 작성을 옆에 둔다.
 * 이전 버전은 모르는 글을 모두 다시 작성으로 안내했는데, 운영에서 그렇게 안내한 반영 실패 13건 중 12건이 다시 반영으로 풀렸다 (2026-12-19 AHI-F2-08)
 */
export type 반영실패이유 = 'CONFLICT' | 'CHECK' | 'BLIP' | 'CLASH' | 'OTHER';

export function 반영실패이유of(error: string | null): 반영실패이유 {
  const 첫줄 = (error ?? '').split('\n')[0] ?? '';
  // 고를 것이 남은 글만 — "중복 케이스의 번호나 이름 형태가 …" · "중복 케이스 파일이 …" 은 다시 작성할 일이다
  if (/^(?:겹치는|중복) 케이스 \d+건/u.test(첫줄)) return 'CONFLICT';
  // "빨갛다" 는 2026-12-21 전에 저장된 기록의 문구다. 그 기록도 같은 종류로 읽어야 해서 남긴다
  if (/^CI 가 (?:Fail 했다|빨갛다)/u.test(첫줄)) return 'CHECK';
  // 17분 넘게 안 끝난 CI 는 Fail 한 것이 아니라 느린 것이다 — 다시 반영하면 된다(코드 검토)
  if (/^(CI 가 17분|CI 실행 목록을 못 읽어|CI 를 다시 못 돌렸다|PR 을 못 읽었다|초안을 못 풀었다|작성 에이전트가 꺼져)/u.test(첫줄)) return 'BLIP';
  // 다시 반영해도 같은 자리에서 막히는 글만 다시 작성으로 안내한다. 반영 충돌 · 닫힌 PR · 에이전트 PR 이 아니거나 케이스 밖 파일을 변경한 PR ·
  // 반영할 PR 이나 대상 서버가 없는 요청(scripts/authoring-merge.ts · authoring-chain.ts · authoring-merge-row.ts · authoring-held-merge.ts)
  if (/^(?:(?:병합|반영)이 안 됐다|PR 이 열려 있지 않다|중복 케이스 파일이|원본 요청 번호가 없다|이 PR 은 (?:에이전트가 올린|케이스만 바꾼 것이 아니다)|반영할 (?:검토용 PR 주소|대상 서버)가 없다)/u.test(첫줄)) return 'CLASH';
  // 에이전트가 다시 작성하거나 새 요청을 넣으라고 적은 글(대상 서버 검사 scripts/authoring-reverse.ts 대상점검)
  if (/(?:다시 작성한다|새 요청(?:으로|을) 넣어라)$/u.test(첫줄)) return 'CLASH';
  return 'OTHER';
}

/** "CI 가 Fail 했다 (failure): https://…" 의 주소. 없으면 null */
const 검사주소 = (error: string | null): string | null => /https:\/\/\S+/u.exec(error ?? '')?.[0] ?? null;

/** 링크(#…)는 해시 라우터 주소를 덮는다 — 주소는 두고 그 자리로 내려가기만 한다 */
function 가기(id: string) {
  const 칸 = document.getElementById(id);
  칸?.scrollIntoView();
  칸?.focus();
}

interface Props {
  service: string;
  /** 가장 최근 실행 — 반영이 실패한 것만 그린다 */
  실행: AuthoringRun | undefined;
  /** 다시 작성의 원본(맨 처음 작성 요청). 모르거나 권한이 없으면 버튼을 안 그린다 */
  원본: number | null;
  권한: boolean;
  /** 반영(작성머지) 권한 — 없으면 「다시 반영」이 갈 단추가 없다 */
  반영권한: boolean;
  운영자: boolean;
  /** 이 작성 실행에 붙은 겹침 수 — 0 이면 고를 표가 없어 다시 작성 쪽으로 보낸다 */
  겹침수: number;
  reload: () => void;
}

export function AuthoringMergeFailed({ service, 실행, 원본, 권한, 반영권한, 운영자, 겹침수, reload }: Props) {
  const t = use말();
  const 언어 = use언어();
  const [보내는중, set보내는중] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  // 서버에 새 작성 요청을 만든다 — 누르기 전에 한 번 묻는다 (2026-11-26 사용자 · DESIGN.md 「모달」 ①)
  const [묻나, set묻나] = useState(false);
  if (실행?.kind !== 'MERGE' || 실행.status !== 'FAILED') return null;

  function 다시작성() {
    if (원본 === null || 보내는중) return;
    set보내는중(true);
    set오류(null);
    void api
      .createAuthoringRequest(service, { kind: 'RERUN', sourceId: 원본 })
      .then(reload)
      .catch((err: unknown) => set오류(message(err, 언어)))
      .finally(() => set보내는중(false));
  }

  const 읽은이유 = 반영실패이유of(실행.error);
  // 겹침 목록이 안 실렸으면(옛 · 거절된 끝내기) 내려갈 표가 없다
  const 까닭 = 읽은이유 === 'CONFLICT' && 겹침수 === 0 ? 'CLASH' : 읽은이유;
  const 글 = 실행.error === null ? null : 실패글(실행.error, 언어, 운영자);
  const 주소 = 까닭 === 'CHECK' ? 검사주소(실행.error) : null;
  const 다시작성단추 =
    권한 && 원본 !== null ? (
      <button className={까닭 === 'CLASH' ? 'btn' : 'btn ghost'} type="button" disabled={보내는중} onClick={() => set묻나(true)}>
        <기다림글자 중={보내는중} 평소={t('같은 자료로 다시 작성')} 기다림={t('시작하는 중')} />
      </button>
    ) : null;
  const 다시반영단추 = 반영권한 ? (
    <button className="btn" type="button" onClick={() => 가기('merge-button')}>
      {t('다시 반영')}
    </button>
  ) : null;
  const 반영권한없음 = 반영권한 ? null : <p className="hint">{t('반영할 권한이 없습니다. 관리자에게 요청하세요.')}</p>;

  return (
    <section className="authoring-panel authoring-merge-failed" aria-label={t('반영하지 못했습니다')}>
      <h3>{t('반영하지 못했습니다')}</h3>
      <p>{글?.글 ?? t('반영 실패 이유가 기록되지 않았습니다')}</p>
      {글?.원문 == null ? null : (
        <details className="status-raw">
          <summary>{t('원문 보기')}</summary>
          <pre className="mono">{글.원문}</pre>
        </details>
      )}
      {까닭 === 'CONFLICT' ? (
        <>
          <p className="hint">{t('아래 표에서 케이스마다 선택한 뒤 다시 반영하세요.')}</p>
          {/* 고르는 단추는 작성 쓰기 권한에만 있다 — 없는 사람에게는 내려갈 곳이 없다 */}
          {권한 ? (
            <div className="btns">
              <button className="btn" type="button" onClick={() => 가기('conflicts')}>
                {t('중복 케이스 선택')}
              </button>
            </div>
          ) : null}
        </>
      ) : 까닭 === 'BLIP' ? (
        <>
          <p className="hint">{t('잠깐 끊긴 것이라 그대로 다시 반영하면 됩니다.')}</p>
          {다시반영단추 === null ? 반영권한없음 : <div className="btns">{다시반영단추}</div>}
        </>
      ) : 까닭 === 'OTHER' ? (
        <>
          <p className="hint">{t('다시 반영해 보고, 같은 문제가 또 나오면 같은 자료로 다시 작성하세요.')}</p>
          {반영권한없음}
          <div className="btns">
            {다시반영단추}
            {다시작성단추}
          </div>
        </>
      ) : (
        <>
          <p className="hint">
            {까닭 === 'CHECK'
              ? t('만든 테스트가 자동 검사를 통과하지 못했습니다. 검사 결과를 보고 같은 자료로 다시 작성하세요.')
              : t('같은 자료로 다시 작성하면 지금까지 반영된 케이스를 기준으로 처음부터 다시 만듭니다. 지금까지의 실행은 실행 기록에 남습니다.')}
          </p>
          <div className="btns">
            {주소 === null ? null : (
              <a className="btn ghost" href={주소} target="_blank" rel="noreferrer">
                {t('검사 결과 보기')}
              </a>
            )}
            {다시작성단추}
          </div>
        </>
      )}
      {오류 === null ? null : <p className="error-text">{오류}</p>}
      {!묻나 || 원본 === null ? null : (
        <확인창
          제목={t('같은 자료로 다시 작성할까요?')}
          확인={t('다시 작성 시작')}
          onClose={() => set묻나(false)}
          on확인={() => {
            set묻나(false);
            다시작성();
          }}
        >
          <p>{t('지금까지 반영된 케이스를 기준으로 처음부터 다시 만듭니다. 지금까지의 실행은 실행 기록에 남고, 시작한 작성은 목록에서 삭제할 수 있지만 쓴 시간은 복원할 수 없습니다')}</p>
        </확인창>
      )}
    </section>
  );
}
