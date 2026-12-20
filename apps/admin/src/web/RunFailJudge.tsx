// 실패 카드 맨 아래 「판정」 줄 — 판정이 있으면 결과 한 줄, 없으면 테스트 작성 「결정 필요」로 가는 고리 (도메인/리포팅 「실패 요구사항」 · 작성 §3.6 「★ 결정 목록」 「빠지는 것」)
// 「화면이 맞음」 · 「버그」를 고르는 자리는 결정 목록 하나다(2026-10-26). 버그 뒤 「화면이 맞음으로 바꾸기」만 남아 결정 진행 통로로 그 하나를 보낸다

import { useEffect, useState } from 'react';

import type { FailureBts, FailureCase, FailureJudgment, 지난판정 } from './api.js';
import { BTS이름 } from './btsName.js';
import { RunFailFix, RunFailFixing } from './RunFailFix.js';
import { decideApi } from './decideApi.js';
import { use말, use언어 } from './i18n.js';
import { show } from './ItemSteps.js';
import { Modal } from './Modal.js';
import { prdApi } from './prdApi.js';
import { 케이스서비스, type 판정 } from './role.js';
import { 결정필요주소, 실행결과주소 } from './route.js';
import { message, when } from './ui.js';

// BTS 해결 상태 단계(bts_issue_case.resolution)를 화면 말로. FIXED 는 재검증 통과로 Test Commander 가 닫은 것이다
// 조사(으로 · 로)가 사유마다 달라 문구 통째로 둔다
const 닫힌사유: Record<string, string> = {
  SCREEN_RIGHT: '화면이 맞음으로 닫힘',
  TEST_PROBLEM: '테스트 문제로 닫힘',
  FLAKY: '흔들림으로 닫힘',
  ENV: '환경 문제로 닫힘',
  DUPLICATE: '중복으로 닫힘',
  FIXED: '재검증 통과로 닫힘',
};

/**
 * 올린 이슈는 「확인 중」 · 닫혔으면 사유. 보내는 중 · 등록 실패는 RunFailBts 가 그린다.
 * null(보일 등록이 없음 — 판정으로 안 올림 · 연결 전 실행 · 아직 안 넣음)은 까닭을 하나로 못 집어 아무것도 안 그린다.
 * 열린 이슈 옆에는 판정할 이슈 목록 고리를 둔다. 그 목록에서 여러 건을 선택해 한 번에 닫을 수 있는데 쓰인 적이 없었다 (도메인/BTS §8.15)
 */
function BTS판정({ 칸, 판정목록 }: { 칸: FailureBts | null; 판정목록?: string }) {
  const t = use말();
  if (칸 === null || 칸.state !== 'SENT' || 칸.issueKey === null) return null;
  const 키 = 칸.issueKey;
  return (
    <div className="fc-cause">
      <span className="fc-cause-label">{t('판정')}</span>
      <p className="fc-judged">
        <a href={칸.url ?? '#'} target="_blank" rel="noreferrer">
          {칸.resolution === null
            ? t('{bts} {키} 에서 확인 중', { bts: BTS이름, 키 })
            : t('{bts} {키} · {사유}', { bts: BTS이름, 키, 사유: 닫힌사유[칸.resolution] === undefined ? 칸.resolution : t(닫힌사유[칸.resolution]) })}
        </a>
      </p>
      {칸.resolution !== null || 판정목록 === undefined ? null : (
        <a className="btn ghost small" href={판정목록} target="_blank" rel="noreferrer" title={t('{bts} 목록에서 여러 건을 선택해 한 번에 닫을 수 있습니다', { bts: BTS이름 })}>
          {t('판정할 이슈 모아 보기')}
        </a>
      )}
    </div>
  );
}

// 지난 판정의 판정 말. 흔들림 · 환경 문제 · 중복은 닫힌 이슈에서만 와서 아래 이슈 고리로 그린다
const 지난판정말: Record<지난판정['kind'], string> = {
  BUG: '결함',
  SCREEN: '화면이 맞음',
  TEST: '테스트 문제',
  FLAKY: '흔들림',
  ENV: '환경 문제',
  DUPLICATE: '중복',
};
// 닫힌 이슈의 지난 판정을 위 해결 상태 말로. 결함은 이슈를 닫는 판정이 아니라 오지 않는다(FIXED 는 판정이 아니다)
const 닫힌해결: Record<Exclude<지난판정['kind'], 'BUG'>, string> = { SCREEN: 'SCREEN_RIGHT', TEST: 'TEST_PROBLEM', FLAKY: 'FLAKY', ENV: 'ENV', DUPLICATE: 'DUPLICATE' };

/**
 * 이 실행에서 판정하지 않았지만 다른 실행 · 작성 · Issue Bunker 의 판정과 값이 같은 Fail (도메인/리포팅 §7 priorJudgment · BTS §8.15).
 * 닫힌 이슈는 이슈 고리 하나, 그 밖은 판정 · 실행 · 작성 요청 · 사람 · 시각 가운데 있는 것만 잇는다. 다시 판정할 일이 아니라 [화면이 맞음으로 변경]이 없다
 */
function 지난판정글({ p, tcId }: { p: 지난판정; tcId: string }) {
  const t = use말();
  const 언어 = use언어();
  return (
    <p className="fc-judged">
      {p.issueKey !== null && p.kind !== 'BUG' ? (
        <a href={p.url ?? '#'} target="_blank" rel="noreferrer">
          {t('{bts} {키} · {사유}', { bts: BTS이름, 키: p.issueKey, 사유: t(닫힌사유[닫힌해결[p.kind]] ?? p.kind) })}
        </a>
      ) : (
        <>
          {t(지난판정말[p.kind])}
          {p.runId === null ? null : (
            <>
              {' · '}
              <a href={실행결과주소(p.runId, { 펼칠: tcId })}>RUN {p.runId}</a>
            </>
          )}
          {p.requestId === null ? null : (
            <>
              {' · '}
              <a href={`#/authoring/${String(p.requestId)}`}>{t('작성 요청 #{번호}', { 번호: p.requestId })}</a>
            </>
          )}
          {p.byName === null || p.byName === '' ? '' : ` · ${p.byName}`} · {when(p.at, 언어)}
        </>
      )}
    </p>
  );
}

interface Props {
  c: FailureCase;
  runId: number;
  권한: 판정;
  /** 눌러서 서버가 판정을 남겼을 때. 부르는 쪽이 카드 재료를 다시 읽어 사람 이름 · 요청 번호를 서버 값으로 맞춘다 */
  on남김: () => void;
  /** Issue Bunker 에서 판정할 이슈 목록 주소(실패 카드 응답 btsReviewUrl). 실행 결과 표만 넘긴다 */
  판정목록?: string;
}

export function RunFailJudge({ c, runId, 권한, on남김, 판정목록 }: Props) {
  const t = use말();
  const 언어 = use언어();
  const 서비스 = 케이스서비스(c.tcId);
  const [직접, set직접] = useState<FailureJudgment>(null);
  const [바쁨, set바쁨] = useState(false);
  const [오류, set오류] = useState<string | null>(null);
  const [묻는중, set묻는중] = useState(false);
  // 방금 누른 것은 서버 값이 올 때까지 바로 보이고, 카드 재료를 다시 읽어 새 값이 오면 그것이 이긴다
  useEffect(() => set직접(null), [c.judgment]);
  const 지금 = 직접 ?? c.judgment;

  // 덮는 요구 가운데 판에 있는 번호가 없으면 고칠 곳이 없다
  const 바꾸기가능 = 서비스 !== null && 지금?.kind === 'BUG' && 권한('작성요청') && c.reqs.some((r) => r.text !== null);
  // 무엇을 지금 화면 쪽으로 고치는지 창 안에서 보고 고르게 한다 — 카드의 대표 디바이스가 처음 깨진 확인 하나
  const 깨진확인 = c.devices[0]?.item.steps.flatMap((s) => s.assertions).find((a) => a.status === 'FAIL') ?? null;
  // BTS 를 이은 프로젝트는 판정을 BTS 에서만 한다 — 판정 줄은 그 이슈 고리이고 「화면이 맞음으로 바꾸기」가 없다 (도메인/BTS §8.15)
  // 자동 수정으로 통과한 카드는 판정 줄 대신 자동 수정 한 줄이다 — 이미 고쳐 통과해 판정할 것이 없다 (도메인/BTS §8.15 B)
  if (c.autoFix != null) return <RunFailFix fix={c.autoFix} />;
  // 게임 실패 자동 수정이 도는 동안은 판정할 것이 아직 없다 — 결정 필요에도 안 선다. 끝난 뒤에는 그 줄 아래 판정 줄이 선다 (도메인/게임 §3.10 「실패 자동 수정」 7)
  const 고치는중 = c.autoFixing != null && (c.autoFixing.state === 'QUEUED' || c.autoFixing.state === 'FIXING' || c.autoFixing.state === 'WAIT_MERGE' || c.autoFixing.state === 'RERUNNING');
  if (고치는중) return <RunFailFixing fix={c.autoFixing!} />;
  // 보일 등록이 없어도 지난 판정이 있으면 그 줄을 그린다 (도메인/BTS §8.15 실행 결과 실패 카드)
  if (c.bts !== undefined)
    return c.bts === null && c.priorJudgment != null ? (
      <div className="fc-cause">
        <span className="fc-cause-label">{t('판정')}</span>
        <지난판정글 p={c.priorJudgment} tcId={c.tcId} />
      </div>
    ) : (
      <BTS판정 칸={c.bts} 판정목록={판정목록} />
    );

  async function 화면이맞음() {
    set묻는중(false);
    set바쁨(true);
    set오류(null);
    try {
      // 결정 진행은 고를 때 본 기획서 버전을 받는다 — 판 목록 맨 앞이 지금 버전이다
      const 판 = (await prdApi.versions(서비스!))[0]?.version ?? 0;
      const { steps } = await decideApi.run(서비스!, 판, [{ key: `fail:${String(runId)}:${c.tcId}`, pick: 'SCREEN' }]);
      const 요청 = steps.find((s) => s.step === 4)?.requestId;
      if (요청 != null) set직접({ kind: 'SCREEN', requestId: 요청, byName: '', at: new Date().toISOString() });
      on남김();
    } catch (err) {
      set오류(message(err, 언어));
    }
    set바쁨(false);
  }

  return (
    <>
    {c.autoFixing == null ? null : <RunFailFixing fix={c.autoFixing} />}
    <div className="fc-cause">
      <span className="fc-cause-label">{t('판정')}</span>
      {지금 === null && c.priorJudgment != null ? (
        <지난판정글 p={c.priorJudgment} tcId={c.tcId} />
      ) : 지금 === null ? (
        <p className="fc-judged">
          {/* 띠가 다른 애플리케이션이어도 이 실행의 애플리케이션 결정 목록으로 간다 — 띠 것을 열면 이 실패가 없다 */}
          {권한('작성보기') ? <a href={서비스 === null ? '#/authoring?todo=1' : 결정필요주소(서비스)}>{t('테스트 작성 › 결정 필요에서 판정합니다')}</a> : t('테스트 작성 › 결정 필요에서 판정합니다')}
        </p>
      ) : (
        <p className="fc-judged">
          {지금.kind === 'SCREEN' ? (
            <>
              {t('화면이 맞음')} · <a href={`#/authoring/${String(지금.requestId)}`}>{t('작성 요청 #{번호}', { 번호: 지금.requestId })}</a>
            </>
          ) : (
            t('결함')
          )}
          {지금.byName === '' ? '' : ` · ${지금.byName}`} · {when(지금.at, 언어)}
        </p>
      )}
      {!바꾸기가능 ? null : (
        <button type="button" className="btn small" disabled={바쁨} onClick={() => set묻는중(true)}>
          {t('화면이 맞음으로 변경')}
        </button>
      )}
      {!묻는중 ? null : (
        <Modal
          제목={t('화면이 맞다고 판정할까요?')}
          onClose={() => set묻는중(false)}
          버튼={
            <>
              <button type="button" className="btn ghost" onClick={() => set묻는중(false)}>
                {t('아니오')}
              </button>
              <button type="button" className="btn" disabled={바쁨} onClick={() => void 화면이맞음()}>
                {t('화면이 맞음')}
              </button>
            </>
          }
        >
          <p>{t('{번호}가 커버하는 요구사항을 지금 화면에 맞게 수정하는 작성 요청을 바로 만듭니다.', { 번호: c.tcId })}</p>
          {깨진확인 === null ? null : (
            <div className="fc-judge-diff">
              <span>{깨진확인.statement}</span>
              <span>
                {t('기대 {값}', { 값: show(깨진확인.expected, 언어) })} · {t('지금 화면')} <b>{show(깨진확인.actual, 언어)}</b>
              </span>
            </div>
          )}
        </Modal>
      )}
      {오류 === null ? null : (
        <span className="note" role="alert">
          {오류}
        </span>
      )}
    </div>
    </>
  );
}
