// 실패 카드 머리의 꼬리표 — 판정을 남겼나 · 다시 돌린 결과 · 흔들리는 테스트 · 디바이스마다의 판정 (도메인/실행 §8.3 · 점검 2.17 · 2.24)

import type { FailureJudgment, Platform, RunItemSummary, 지난판정 } from './api.js';
import { BTS이름 } from './btsName.js';
import { 회차요약 } from './group.js';
import { use말 } from './i18n.js';
import { 실행결과주소 } from './route.js';
import { PLATFORM_LABEL, Verdict, 돈디바이스들 } from './ui.js';
import type { 다시돌린결과 } from './useRerunResults.js';

/**
 * 디바이스가 둘 이상인 실행에서 디바이스마다 이 케이스의 판정 (실행 §8.3 표 2번 줄).
 * 디바이스 칩으로 걸러도 모든 디바이스를 적는다 — 「PC 에서만 깨졌나」를 펼치지 않고 보려는 칸이다
 */
export function 디바이스꼬리표({ tcId, items, 통과로바뀐 = [] }: { tcId: string; items: RunItemSummary[]; 통과로바뀐?: Platform[] }) {
  const t = use말();
  // 실제로 돈 디바이스로 센다 — 칩 칸(실행디바이스들)은 PC 만 돌아도 모바일 칸을 두어 꼬리표가 하나짜리에도 붙었다
  const 돈 = 돈디바이스들(items);
  if (돈.length < 2) return null;
  // 회차는 펼친 카드의 통과 · 미실행 줄과 같은 규칙으로 접는다 — 한 번이라도 실패면 실패, 모두 통과면 통과, 그 밖은 미실행
  const 칸들 = 돈.flatMap((p) => {
    const 칸 = items.filter((i) => i.tcId === tcId && i.platform === p);
    return 칸.length === 0 ? [] : [{ p, 판정: 회차요약(칸).status }];
  });
  return (
    <span className="fc-devs">
      {칸들.map(({ p, 판정 }) => (
        <span key={p} className="fc-dev">
          {t(PLATFORM_LABEL[p])}{' '}
          {/* 자동 수정 카드에서 실패였던 디바이스만 「실패 → 통과」 — 통과하던 디바이스는 그대로다 (도메인/BTS §8.15 B) */}
          {통과로바뀐.includes(p) ? (
            <>
              <Verdict status="FAIL" /> → <Verdict status="PASS" />
            </>
          ) : (
            <Verdict status={판정} />
          )}
        </span>
      ))}
    </span>
  );
}

// 지난 판정은 Issue Bunker 에서 닫은 사유까지 온다. 결함 · 화면이 맞음은 이 실행 판정과 같은 말이다
const 판정함글: Record<지난판정['kind'], string> = {
  BUG: '판정함 · 결함',
  SCREEN: '판정함 · 화면이 맞음',
  TEST: '판정함 · 테스트 문제',
  FLAKY: '판정함 · 흔들림',
  ENV: '판정함 · 환경 문제',
  DUPLICATE: '판정함 · 중복',
};

/**
 * 판정한 카드와 아직 안 본 카드를 가른다. 안 본 카드에는 꼬리표를 달지 않는다 — 대부분이 안 본 카드다.
 * 이 실행에서 판정하지 않았어도 다른 실행 · 작성 · Issue Bunker 의 판정과 값이 같으면 판정한 카드다 (도메인/리포팅 §7 priorJudgment).
 * 그때 꼬리표는 그 판정을 남긴 곳으로 간다. 이 실행 이슈가 열려 있으면 판정 줄은 그 이슈라 지난 판정으로 가는 곳이 여기뿐이다
 */
export function 판정꼬리표({ judgment, prior, tcId }: { judgment: FailureJudgment; prior?: 지난판정 | null; tcId: string }) {
  const t = use말();
  const kind = judgment?.kind ?? prior?.kind;
  if (kind === undefined) return null;
  const 곳 = judgment == null && prior != null ? 판정한곳(prior, tcId, t) : null;
  if (곳 === null) return <span className="fc-tag">{t(판정함글[kind])}</span>;
  return (
    <a className="fc-tag" href={곳.href} title={곳.이름} target={곳.밖 ? '_blank' : undefined} rel={곳.밖 ? 'noreferrer' : undefined}>
      {t(판정함글[kind])}
    </a>
  );
}

/** 지난 판정을 남긴 곳. 닫힌 이슈 → 판정한 실행 → 작성 요청 순이고 갈 곳이 없으면 null 이다 */
function 판정한곳(p: 지난판정, tcId: string, t: ReturnType<typeof use말>) {
  if (p.issueKey !== null && p.url !== null) return { href: p.url, 이름: `${BTS이름} ${p.issueKey}`, 밖: true };
  if (p.runId !== null) return { href: 실행결과주소(p.runId, { 펼칠: tcId }), 이름: `RUN ${String(p.runId)}`, 밖: false };
  if (p.requestId !== null) return { href: `#/authoring/${String(p.requestId)}`, 이름: t('작성 요청 #{번호}', { 번호: p.requestId }), 밖: false };
  return null;
}

/** 게임 · 같은 빌드에서 Pass 한 적이 있는 Fail. 제품 결함인지 묻기 전에 테스트를 먼저 본다. 누르면 Pass 한 그 실행에서 이 케이스 카드가 펼쳐진 채 열린다 */
export function 흔들림꼬리표({ tcId, passRun }: { tcId: string; passRun: number | null | undefined }) {
  const t = use말();
  if (passRun == null) return null;
  return (
    <a className="fc-tag" href={실행결과주소(passRun, { 펼칠: tcId })} title={t('같은 빌드의 RUN {번호}에서 Pass', { 번호: passRun })}>
      {t('흔들리는 테스트')}
    </a>
  );
}

/** 이 케이스를 「실패 다시 실행」으로 다시 돌린 결과. 누르면 그 실행에서 이 케이스 카드가 펼쳐진 채 열린다 */
export function 다시돌림꼬리표({ tcId, 결과 }: { tcId: string; 결과: 다시돌린결과 | undefined }) {
  const t = use말();
  if (결과 === undefined) return null;
  const 글 =
    결과.status === 'PASS'
      ? t('RUN {번호}에서 Pass', { 번호: 결과.runId })
      : 결과.status === 'FAIL'
        ? t('RUN {번호}에서도 Fail', { 번호: 결과.runId })
        : t('RUN {번호}에서 Not tested', { 번호: 결과.runId });
  return (
    <a className="fc-tag" href={실행결과주소(결과.runId, { 펼칠: tcId })}>
      {글}
    </a>
  );
}
