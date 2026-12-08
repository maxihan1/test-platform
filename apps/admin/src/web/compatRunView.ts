// 호환성 실행 중 · 결과 화면의 판단 — 실행 순서 줄 · 진행 셈 · 카드 묶기 · 미점검 까닭 묶기 (도메인/호환성 §3.13 「결과 · 판정」 · §8.17 ③ · ④)
// 화면 조각은 CompatRun*.tsx, 판단은 여기

import type { CompatCard, CompatRow, CompatRunDevice, CompatRunResult, 칸값 } from './compatApi.js';

type 번역 = (키: string, 값?: Record<string, string | number>) => string;

/** 비전 의심 종류 (비전 안내서 `issues[].kind`). 모르는 종류는 받은 글자 그대로 둔다. 영어 표의 키다 */
export const 의심글자: Record<string, string> = {
  overlap: '요소 겹침',
  'text-overflow': '텍스트 잘림',
  misaligned: '배치 틀어짐',
  'font-broken': '글꼴 표시 오류',
  'render-broken': '렌더링 오류',
  offscreen: '화면 밖',
};

/** 표 칸 글자. 영어 표의 키다 */
export const 칸글자: Record<칸값, string> = { OK: '·', PENDING: '미판정', CONFIRMED: '확정', NOT_DEFECT: '아님', UNCHECKED: '미점검' };

/** 실행 순서의 상태 알약. 영어 표의 키다 */
export const 상태글자: Record<CompatRunDevice['state'], string> = {
  WAIT: '대기',
  RUNNING: '실행 중',
  CHECKING: 'AI 점검 중',
  DONE: '완료',
  SKIPPED: '건너뜀',
  STOPPED: '중단됨',
};

/** 끝난 상태 — 실행 창의 「점검 상태 4 / 14 완료」 */
export const 끝났나 = (d: Pick<CompatRunDevice, 'state'>): boolean => d.state === 'DONE' || d.state === 'SKIPPED' || d.state === 'STOPPED';

/** 폴더블은 꽂힌 상태를 적는다 — 원격 접기가 생기면 한 폰이 두 줄로 선다 (§3.13 「디바이스 · 점검 상태」) */
export const 접힘글자 = (d: Pick<CompatRunDevice, 'fold'>, t: 번역): string | null => (d.fold === 'OPEN' ? t('펼침') : d.fold === 'FOLDED' ? t('접힘') : null);

/** 지금 몇째 케이스인가 — 도는 케이스(now)가 있으면 그것까지 센다. 케이스 사이에는 끝난 수다 */
export const 케이스차례 = (d: Pick<CompatRunDevice, 'cases' | 'now'>): number => Math.min(d.cases.done + (d.now === null ? 0 : 1), d.cases.total);

/** 실행 순서 한 줄의 설명 — 시안 ③ `AI 점검 완료 · 결함 의심 1` · `케이스 6 / 9` */
export function 순서설명(d: CompatRunDevice, 의심수: number, t: 번역, 지금 = Date.now()): string {
  const 접힘 = 접힘글자(d, t);
  const 본 =
    d.state === 'RUNNING'
      ? t('케이스 {끝난} / {전체}', { 끝난: 케이스차례(d), 전체: d.cases.total })
      : d.state === 'CHECKING'
        ? (점검중글(d, 지금, t) ?? t('AI 점검 {끝난} / {전체}장', { 끝난: d.checks.done, 전체: d.checks.total }))
        : d.state === 'DONE'
          ? t('AI 점검 완료 · 결함 의심 {수}', { 수: 의심수 })
          : d.state === 'WAIT'
            ? ''
            : (d.skipReason ?? '');
  return [접힘, 본].filter((x): x is string => x !== null && x !== '').join(' · ');
}

/** 상태마다 의심이 나온 카드 수 */
export function 상태별의심(cards: readonly CompatCard[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const c of cards) m.set(c.seq, (m.get(c.seq) ?? 0) + 1);
  return m;
}

export interface 진행셈 {
  끝난: number;
  전체: number;
  실행중: number;
  점검중: number;
  대기: number;
  /** 아직 결함 아님으로 거르지 않은 의심 카드 */
  의심: number;
  /** 끝난 상태로 남은 상태를 어림한 분. 끝난 상태가 없으면 null */
  남은분: number | null;
}

export function 진행(r: Pick<CompatRunResult, 'devices' | 'cards' | 'run'>, 지금: number): 진행셈 {
  const 끝난 = r.devices.filter(끝났나).length;
  const 다돈 = r.devices.filter((d) => d.state === 'DONE').length;
  const 전체 = r.devices.length;
  const 지난 = 지금 - Date.parse(r.run.startedAt);
  return {
    끝난,
    전체,
    실행중: r.devices.filter((d) => d.state === 'RUNNING').length,
    점검중: r.devices.filter((d) => d.state === 'CHECKING').length,
    대기: r.devices.filter((d) => d.state === 'WAIT').length,
    의심: r.cards.filter((c) => c.verdict !== 'NOT_DEFECT').length,
    // ponytail: 다 돈 상태의 평균으로 어림한다(건너뜀 · 중단은 시간이 안 들어 빼고 센다). 상태마다 케이스 수가 같아 크게 안 빗나간다 — 케이스 소요 기록으로 셀 일이 생기면 서버가 준다
    남은분: 다돈 === 0 || Number.isNaN(지난) ? null : Math.max(1, Math.round(((지난 / 다돈) * (전체 - 끝난)) / 60000)),
  };
}

/**
 * 케이스가 다 완료되고 AI 점검만 남은 상태의 진행 — `AI 점검 중 · 화면 146장 · 3분째`. 연결이 여럿이면 화면 수는 합이고 분은 가장 이른 since 부터다.
 * 화면 수를 모르는 연결이 하나라도 있으면 화면 수를 빼고 적는다. 점검만 남은 때가 아니면 null — 그때는 받은 장 수로 적는다 (§3.13 "점검 진행 표시")
 */
export function 점검중글(d: Pick<CompatRunDevice, 'cases' | 'checking'>, 지금: number, t: 번역): string | null {
  const 연결 = d.checking ?? [];
  if (연결.length === 0 || d.cases.done < d.cases.total) return null;
  // 시각을 못 읽은 연결은 분에서 뺀다 — 다 못 읽으면 0분이다
  const 시각들 = 연결.map((c) => Date.parse(c.since)).filter((x) => !Number.isNaN(x));
  const 분 = 시각들.length === 0 ? 0 : Math.max(0, Math.floor((지금 - Math.min(...시각들)) / 60000));
  const 장 = 연결.some((c) => c.screens === null) ? null : 연결.reduce((a, c) => a + (c.screens ?? 0), 0);
  return 장 === null ? t('AI 점검 중 · {분}분째', { 분 }) : t('AI 점검 중 · 화면 {장}장 · {분}분째', { 장, 분 });
}

/** 실행 창 왼쪽 카드 — 지금 도는 상태. 없으면 점검 중인 첫 상태다 */
export const 지금상태 = (devices: readonly CompatRunDevice[]): CompatRunDevice | null =>
  devices.find((d) => d.state === 'RUNNING') ?? devices.find((d) => d.state === 'CHECKING') ?? null;

/** 실행 창 오른쪽 작은 그림 — 늦게 받은 의심 화면부터 */
export const 최근의심 = (cards: readonly CompatCard[], 수 = 3): CompatCard[] =>
  [...cards].filter((c) => c.verdict !== 'NOT_DEFECT').sort((a, b) => b.screenId - a.screenId).slice(0, 수);

export type 거르개 = '미판정 먼저' | '결함 확정' | '전체';

export interface 카드묶음 {
  key: string;
  name: string;
  cards: CompatCard[];
  /** 의심이 나온 점검 상태 수 */
  발생: number;
  확정: number;
  미판정: number;
}

/**
 * 한 화면의 카드들을 한 묶음으로 — 표 차례(화면 열쇠 차례)를 따른다 (§8.17 ④).
 * `미판정 먼저` 는 미판정 카드가 있는 묶음을 앞에, 묶음 안에서도 미판정 카드를 앞에 둔다. `결함 확정` 은 확정 카드만 남긴다
 */
export function 카드묶기(rows: readonly CompatRow[], cards: readonly CompatCard[], 거름: 거르개): 카드묶음[] {
  const 묶음들 = rows.flatMap((r) => {
    const 것들 = cards.filter((c) => c.key === r.key && (거름 !== '결함 확정' || c.verdict === 'CONFIRMED'));
    if (것들.length === 0) return [];
    const 미판정 = 것들.filter((c) => c.verdict === null).length;
    return [{
      key: r.key,
      name: r.name,
      cards: 거름 === '미판정 먼저' ? [...것들].sort((a, b) => Number(a.verdict !== null) - Number(b.verdict !== null)) : 것들,
      발생: new Set(것들.map((c) => c.seq)).size,
      확정: 것들.filter((c) => c.verdict === 'CONFIRMED').length,
      미판정,
    }];
  });
  return 거름 === '미판정 먼저' ? [...묶음들].sort((a, b) => Number(a.미판정 === 0) - Number(b.미판정 === 0)) : 묶음들;
}

export interface 미점검줄 {
  key: string;
  name: string;
  /** 까닭마다 그 까닭으로 못 본 디바이스 이름들 — 시안 `3대 미점검 — DMA-UI-040 이 5단계에서 실패 (SM-A325N · …)` */
  까닭들: { 까닭: string; 디바이스: string[] }[];
}

const 열이름 = (d: CompatRunDevice, t: 번역) => [d.model, 접힘글자(d, t)].filter((x): x is string => x !== null).join(' ');

export function 미점검들(rows: readonly CompatRow[], devices: readonly CompatRunDevice[], t: 번역): 미점검줄[] {
  const 상태 = new Map(devices.map((d) => [d.seq, d]));
  return rows.flatMap((r) => {
    const 묶음 = new Map<string, string[]>();
    for (const c of r.cells) {
      if (c.value !== 'UNCHECKED') continue;
      const 까닭 = c.reason ?? t('찍힌 화면이 없습니다');
      const d = 상태.get(c.seq);
      묶음.set(까닭, [...(묶음.get(까닭) ?? []), d === undefined ? String(c.seq) : 열이름(d, t)]);
    }
    return 묶음.size === 0 ? [] : [{ key: r.key, name: r.name, 까닭들: [...묶음].map(([까닭, 디바이스]) => ({ 까닭, 디바이스 })) }];
  });
}

/** 화면 수 상한에 걸린 디바이스마다 한 줄 — 프로시저 여럿이 걸렸으면 그만큼 선다 */
export const 한도줄들 = (devices: readonly CompatRunDevice[], t: 번역): { 열쇠: string; 디바이스: string; 글: string }[] =>
  devices.flatMap((d) =>
    d.capped.map((c) => ({
      열쇠: `${String(d.seq)}-${c.tcId}`,
      디바이스: 열이름(d, t),
      글: t('{케이스} 부터 AI 점검을 하지 못했습니다 · 연결 하나에 {수}장 한도', { 케이스: c.tcId, 수: c.max }),
    })),
  );

/** 표의 마지막 열 — 의심이 나온 상태 수 / 전체 상태, 의심 없이 미점검만 있으면 `미점검 N` */
export function 발생글(r: CompatRow, 상태수: number, t: 번역): string {
  const 의심 = r.cells.filter((c) => c.value === 'PENDING' || c.value === 'CONFIRMED' || c.value === 'NOT_DEFECT').length;
  if (의심 > 0) return `${String(의심)} / ${String(상태수)}`;
  return t('미점검 {수}', { 수: r.cells.filter((c) => c.value === 'UNCHECKED').length });
}

/** 의심 네모를 그림 위 퍼센트 자리로 — box 는 원본 픽셀 [x, y, 가로, 세로] 근사값이다. 그림 크기를 모르거나 꼴이 틀리면 null */
export function 네모자리(box: readonly number[], 가로: number, 세로: number): { left: string; top: string; width: string; height: string } | null {
  if (box.length !== 4 || 가로 <= 0 || 세로 <= 0) return null;
  const [x, y, w, h] = box as [number, number, number, number];
  const 퍼 = (v: number, 전체: number) => `${String(Math.max(0, Math.min(100, (v * 100) / 전체)))}%`;
  return { left: 퍼(x, 가로), top: 퍼(y, 세로), width: 퍼(w, 가로), height: 퍼(h, 세로) };
}

/**
 * 카드 아래 한 줄 — 시안 `DMA-UI-031 4단계 · 터치 직전 캡처`. 비전은 뒤로 가기 · 세션 닫기 직전에도 찍는다 —
 * 그 사진에 「터치 직전」을 붙이면 그 단계에서 누른 다른 화면을 가리킨다 (2026-11-07 COMPAT-F1-08 뒤 사용자)
 */
// 비전 ui-check.json 의 before 값(비전 안내서 10절) → 카드 문구. 나머지 누르기 · 글자 넣기는 「터치 직전」, 빈 값은 찍은 때를 모르니 꼬리를 안 단다
// 게임 명령은 `game <명령>` 으로 온다. PC 게임 키 명령에 "터치 직전"을 붙이면 없던 터치를 가리킨다 (2026-12-08 CUX — 실행 21265 실측)
const 찍은때글: Record<string, string> = {
  back: '{번호} {단계}단계 · 뒤로 가기 직전 캡처',
  'session/delete': '{번호} {단계}단계 · 테스트 종료 직전 캡처',
  // 페이지 이동 · 딥링크 · 앱 켜기 · 주소 열기는 모두 navigate 로 온다. 누른 화면이 아니라 떠나기 전 화면이다 (§3.13 결정 20)
  navigate: '{번호} {단계}단계 · 화면 이동 직전 캡처',
  'game swipe': '{번호} {단계}단계 · 스와이프 직전 캡처',
  'game long-press': '{번호} {단계}단계 · 길게 누르기 직전 캡처',
  'game key': '{번호} {단계}단계 · 키 입력 직전 캡처',
  'game key-down': '{번호} {단계}단계 · 키 누르기 직전 캡처',
  'game key-up': '{번호} {단계}단계 · 키 떼기 직전 캡처',
  'game click': '{번호} {단계}단계 · 클릭 직전 캡처',
  'game drag': '{번호} {단계}단계 · 드래그 직전 캡처',
  'game scroll': '{번호} {단계}단계 · 스크롤 직전 캡처',
  'game type': '{번호} {단계}단계 · 글자 입력 직전 캡처',
  'game pointer': '{번호} {단계}단계 · 포인터 입력 직전 캡처',
  '': '{번호} {단계}단계',
};

export const 찍은때 = (c: Pick<CompatCard, 'tcId' | 'step' | 'before'>, t: 번역): string =>
  c.step === null ? c.tcId : t(찍은때글[c.before] ?? '{번호} {단계}단계 · 터치 직전 캡처', { 번호: c.tcId, 단계: c.step });

/** 표 줄을 둘로 가른다 — 판정할 의심이 있는 줄이 먼저 서고, 미점검만 있는 줄은 접어 둔다. 실행 21265 는 미점검 18줄이 의심 4줄을 아래로 밀었다 (2026-12-08 CUX) */
export function 표줄가르기(rows: readonly CompatRow[]): { 의심: CompatRow[]; 미점검만: CompatRow[] } {
  const 미점검만 = (r: CompatRow) => r.cells.every((c) => c.value === 'UNCHECKED' || c.value === 'OK');
  return { 의심: rows.filter((r) => !미점검만(r)), 미점검만: rows.filter(미점검만) };
}

/** 짝 그림 위 글자 — `0.3초 뒤` · `0.4초 전` (§8.17 ④ "두 장 카드") */
export const 짝시각글 = (ms: number, t: 번역): string => {
  const 초 = (Math.abs(ms) / 1000).toFixed(1);
  return ms < 0 ? t('{초}초 전', { 초 }) : t('{초}초 뒤', { 초 });
};
