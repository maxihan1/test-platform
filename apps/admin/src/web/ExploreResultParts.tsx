// [탐색적 테스트] › [결과] 화면의 조각. 헤더 부제 · 판정 띠 · 판정과 이슈 등록의 확인 창 (도메인/탐색적테스트 §8.22 "[결과]")

import type { ReactNode } from 'react';

import { BTS이름 } from './btsName.js';
import { 확인창 } from './ConfirmBox.js';
import type { 탐색상세 } from './exploreApi.js';
import { 재현된, 재현안된, 판정이름, type 결함의심, type 판정 } from './exploreResultView.js';
import { 탐색상태 } from './exploreView.js';
import { t as 옮긴다, use말, use언어, type 언어 } from './i18n.js';
import { when } from './ui.js';

export function 부제(run: 탐색상세, 언어: 언어): string {
  const t = (키: string, 값?: Record<string, string | number>): string => 옮긴다(키, 언어, 값);
  const PC들 = [...new Set(run.goals.flatMap((g) => (g.device === null ? [] : [g.device])))];
  return [
    run.status === 'DONE' ? null : run.stalled ? t('응답 없음') : 탐색상태(run.status, 언어),
    run.startedAt === null ? null : when(run.startedAt, 언어),
    run.buildNo === null ? null : t('빌드 {빌드}', { 빌드: run.buildNo }),
    t('목표 {수}개', { 수: run.goals.length }),
    PC들.length === 0 ? null : `Windows PC ${PC들.join(', ')}`,
    t('요청 {이름}', { 이름: run.by }),
    run.tokens === null ? null : t('토큰 사용량 {수}', { 수: run.tokens.toLocaleString() }),
  ]
    .filter((글) => 글 !== null)
    .join(' · ');
}

export function 판정띠({ run }: { run: 탐색상세 }) {
  const t = use말();
  const 의심들 = 재현된(run);
  const 판정한 = 의심들.filter((f) => f.verdict !== null).length;
  const 숫자: [string, number][] = [
    [t('목표'), run.goals.length],
    [t('결함 확정'), 의심들.filter((f) => f.verdict === 'CONFIRMED').length],
    [t('재현 안 됨'), 재현안된(run).length],
    [t('기획 질문'), run.goals.reduce((n, g) => n + g.questions.length, 0)],
  ];
  return (
    <section className="compat-panel rv-sum" aria-label={t('판정 진행')}>
      {의심들.length === 0 ? null : (
        <div className="rv-sum-main">
          <b>{t('결함 의심 {전체}건 중 {수}건 판정 완료', { 전체: 의심들.length, 수: 판정한 })}</b>
          <div className="cr-bar" aria-hidden="true">
            <i style={{ width: `${String((판정한 / 의심들.length) * 100)}%` }} />
          </div>
        </div>
      )}
      <dl className="rv-sum-side">
        {숫자.map(([글, 수]) => (
          <div key={글}>
            <dt>{글}</dt>
            <dd>{수}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export type 물음 = { 일: 'VERDICT'; f: 결함의심; v: 판정 } | { 일: 'ISSUE'; f: 결함의심 };

export function 물음창({ 물음, btsLinked, onClose, on확인 }: { 물음: 물음; btsLinked: boolean; onClose: () => void; on확인: () => void }) {
  const t = use말();
  const 언어 = use언어();
  const 창 = (제목: string, 확인: string, 글: ReactNode) => (
    <확인창 제목={제목} 확인={확인} onClose={onClose} on확인={on확인}>
      <p className="xt-quote">{물음.f.title}</p>
      <p>{글}</p>
    </확인창>
  );
  if (물음.일 === 'ISSUE') return 창(t('{bts} 에 이슈를 등록할까요?', { bts: BTS이름 }), t('{bts} 등록', { bts: BTS이름 }), t('등록한 이슈는 여기서 취소할 수 없습니다. {bts} 에서 처리합니다', { bts: BTS이름 }));
  if (물음.f.verdict === 물음.v) return 창(t('미판정으로 변경할까요?'), t('미판정으로 변경'), t('판정한 사람과 시각도 함께 삭제합니다'));
  if (물음.v === 'NOT_DEFECT') return 창(t('결함 아님으로 판정할까요?'), 판정이름('NOT_DEFECT', 언어), t('결함 아님으로 저장하고 다음 탐색에서 같은 내용을 다시 표시하지 않습니다'));
  if (물음.v === 'ASK') return 창(t('기획 확인으로 판정할까요?'), 판정이름('ASK', 언어), t('기획에 확인할 항목으로 남깁니다. 답이 정해지면 다시 판정할 수 있습니다'));
  return 창(
    t('결함 확정으로 판정할까요?'),
    판정이름('CONFIRMED', 언어),
    btsLinked
      ? t('{bts}에 이슈를 등록하고 재현 절차 · 그림 · 결과 링크를 함께 보냅니다. 등록한 뒤에는 판정을 변경할 수 없습니다', { bts: BTS이름 })
      : t('판정한 사람과 시각을 남깁니다. {bts}를 연결하지 않아 이슈는 등록하지 않습니다', { bts: BTS이름 }),
  );
}
