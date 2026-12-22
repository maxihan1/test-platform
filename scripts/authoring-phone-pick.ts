// 폰에서 실행할 케이스와 케이스마다 다시 실행을 정하는 시각을 선택한다. 이번에 쓰거나 수정한 케이스는 다 실행하고, 수정한 도우미로만 닿은 기존 케이스는 표본만 실행한다 (SPEC 도메인/작성-기획서.md "도우미를 고치면 기존 케이스는 표본만 돈다")
// authoring-phone-split 에서 옮겼다. 그 파일이 300줄을 넘었다. 앱은 수정한 함수를 쓰는 케이스만 다시 실행하고, 앱 · 게임 표본은 수정한 함수를 쓰는 기존 케이스에서 선택한다(authoring-reach-fn)

import { 기준글읽기 } from './authoring-base-text.js';
import { type 구간, type 내용시각, 겹침 } from './authoring-file-times.js';
import { type 돌린판, 닿는파일, 앱케이스나누기, 케이스파일읽기, 살필케이스 } from './authoring-gate3.js';
import { 그때로, 기록종류, 판정하기, 한판들 } from './authoring-phone-split.js';
import type { 파일글 } from './authoring-quality.js';
import { 함수로보기 } from './authoring-reach-fn.js';
import { 바로닿는파일 } from './authoring-reach.js';

/**
 * 폰에서 돌릴 케이스. 이번에 쓰거나 고친 케이스(`바뀐` 에 든 것)는 다 돌고, 바뀐 도우미로만 닿은 기존 케이스는 표본만 돈다(2026-11-16 사용자 "표본만").
 * 표본은 "바뀐 파일 · 화면" 짝마다 1개다. 화면은 그 케이스가 바로 가져다 쓰는 Page Object · Component 다(도우미 너머 화면은 안 센다). 화면을 바로 안 쓰는 케이스는 "화면 없음" 한 칸이다.
 * `닿음` 이 함수 단위면(authoring-reach-fn `함수로보기`) 바뀐 함수를 쓰는 파일만 짝이 된다. 짝이 없는 기존 케이스는 표본 후보가 아니어서 표본에도 뺀 것에도 안 든다.
 * 이번 케이스가 이미 지나는 짝은 더 안 고른다. 앞서 폰에서 Fail 했던 기존 케이스(`꼭`)는 짝과 상관없이 돈다. Fail 이 조용히 사라지지 않게 한다.
 * 이미 돈 기존 케이스(`돈것`)를 먼저 표본으로 써서 부를 때마다 표본이 바뀌어 다시 도는 일을 줄인다. #15526 은 새 케이스 71개에 화면 부품을 고쳐 392개를 골라 열 시간이 넘었다
 */
export function 표본고르기(
  케이스들: readonly string[],
  바뀐: ReadonlySet<string>,
  닿음: (파일: string) => string[],
  바로: (파일: string) => string[],
  고름: { 꼭?: (파일: string) => boolean; 돈것?: (파일: string) => boolean } = {},
): { 표본: string[]; 뺀: string[] } {
  const 화면형태 = /(^|\/)(pages|components)\//;
  const 짝들 = (f: string) => {
    const 화면들 = 바로(f).filter((p) => 화면형태.test(p));
    return 닿음(f)
      .filter((p) => p !== f && 바뀐.has(p))
      .flatMap((h) => (화면들.length === 0 ? [''] : 화면들).map((s) => `${h}\0${s}`));
  };
  const 새것 = [...케이스들].filter((f) => 바뀐.has(f)).sort();
  const 덮은 = new Set(새것.flatMap(짝들));
  const 차례 = (f: string) => (고름.꼭?.(f) ? 0 : 고름.돈것?.(f) ? 1 : 2);
  const 기존 = [...케이스들].filter((x) => !바뀐.has(x)).sort((a, b) => 차례(a) - 차례(b) || a.localeCompare(b));
  const 표본: string[] = [];
  const 뺀: string[] = [];
  for (const f of 기존) {
    const 짝 = 짝들(f);
    if (짝.length === 0 && 차례(f) !== 0) continue;
    const 새짝 = 짝.filter((k) => !덮은.has(k));
    if (새짝.length === 0 && 차례(f) !== 0) {
      뺀.push(f);
      continue;
    }
    for (const k of 새짝) 덮은.add(k);
    표본.push(f);
  }
  return { 표본: [...새것, ...표본].sort(), 뺀: 뺀.sort() };
}

/** 함수 단위로 본 시각과 닿음. 따라가지 못하면 경고를 찍고 undefined 를 돌려준다. 부르는 쪽은 지금처럼 파일 단위로 본다 */
function 함수단위(케이스들: readonly (파일글 & { 때: number; 옛?: 구간[] })[], 결과폴더: string, 바뀐테스트: ReadonlySet<string>, 폴더: string, 기준목록: string | undefined) {
  try {
    // 기준 글은 케이스 폴더의 .ts 만 담는다. 폴더 밖 파일은 함수로보기가 파일 단위로 본다
    const 기준 = 기준글읽기(기준목록, [...바뀐테스트].filter((p) => p.startsWith(`${폴더}/`) && p.endsWith('.ts')).map((p) => `tests/${p}`));
    // 기준 글을 못 읽으면 시각은 함수 단위 그대로 두고 표본만 파일 단위로 선택한다. 말없이 넘어가면 표본이 왜 커졌는지 모른다
    if ('이유' in 기준 && 기준목록 !== undefined && 기준목록 !== '') console.error(`[폰 돌려 보기] 기준 글을 못 읽어 표본을 파일 단위로 선택한다: ${기준.이유}`);
    return 함수로보기(케이스들, 결과폴더, 바뀐테스트, '이유' in 기준 ? null : 기준);
  } catch (e) {
    console.error(`[폰 돌려 보기] 케이스가 쓰는 함수를 따라가지 못해 파일 단위로 본다: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`);
    return undefined;
  }
}

/**
 * 이번 작성이 닿은 폰 케이스(android 선언)와 케이스마다 다시 실행을 정하는 시각. 후보는 웹 돌려 보기 · 끝 검사와 같은 함수(`살필케이스`)로 고른다. 시각 뒤에 돈 기록이 없으면 다시 실행한다.
 * 이번에 쓰거나 고친 케이스는 다 돌고, 바뀐 도우미로만 닿은 기존 케이스는 표본만 돈다(`표본고르기`. 뺀 것은 `뺀기존`).
 * 표본은 앱 · 게임 다 `기준목록` 옆 기준 글과 달라진 함수를 쓰는 기존 케이스에서 고른다. 기준 글이 없으면 지금처럼 바뀐 파일을 가져다 쓰는 케이스에서 고른다.
 * 앱의 시각은 케이스가 실제로 부르는 함수 · 메서드 · 값을 마지막으로 고친 때다(작성 하네스 개선 8번 · 2026-12-18 사용자 승인). 고친 함수를 안 쓰는 Pass 케이스는 다시 돌지 않는다.
 * 파일 단위로 보면 MDA 는 도우미 파일 하나를 고칠 때마다 프로시저가 평균 71개 다시 돌았고, 고친 함수를 실제로 쓰는 것은 평균 12개였다(plans/authoring-harness-1217).
 * 앞서 Fail 했던 앱 케이스는 지금처럼 가져다 쓰는 파일 가운데 가장 늦게 고친 때를 쓴다. 맨 위 실행문 · 폴더 밖 파일 · 따라가지 못한 경우도 파일 단위다.
 * 게임은 파일 단위 시각을 쓰고, 이번에 쓰거나 고친 케이스가 한 번 Pass 였으면 가져다 쓰는 파일을 고쳐도 다시 안 돈다(2026-11-17 사용자 "우선 한번 다 돌고 빨간것만 수정"). 그 케이스의 시각을 케이스 파일 것으로 돌려준다(`초록유지`). 기존 케이스 표본은 고친 뒤 다시 돈다.
 * 11-17 ARG #15649 는 공용 도우미를 고칠 때마다 Pass 였던 케이스까지 다시 돌아 75분 동안 114번을 돌려 서로 다른 케이스는 54건이었다.
 * 앱은 2026-12-06 부터 고친 것을 쓰는 Pass 케이스도 다음 회차에 다시 돈다(사용자). MDA #16183 은 436건을 최종 확인까지 미뤘다가 거기서 61건이 회귀 실패로 한꺼번에 나와 회차를 20시간 넘게 반복했다.
 * `옛` 은 케이스마다 시각을 정한 키가 모두 지금 내용과 같던 지난 구간이다. 판정은 그 구간에 돈 기록과 지금 내용으로 돈 기록을 같이 본다(`옛판으로` · 작성 하네스 개선 8번)
 */
export function 폰고르기(
  트리: string,
  폴더: string,
  바뀐: readonly string[],
  판들: Map<string, 돌린판[]>,
  결과폴더: string,
  게임 = true,
  기준목록?: string,
): { 대상: Record<string, number>; 뺀기존: string[]; 초록유지: string[]; 옛: Record<string, 구간[]> } {
  const 케이스들 = 케이스파일읽기(트리, 폴더, 결과폴더);
  const 바뀐테스트 = new Set(바뀐.filter((p) => p.startsWith('tests/')).map((p) => p.slice('tests/'.length)));
  const 볼것 = 살필케이스(케이스들, 바뀐테스트);
  const 앱들 = 앱케이스나누기(케이스들, 볼것).앱;
  // 게임은 표본에만 쓴다. 표본을 고를 기존 케이스가 없으면 따라가지 않는다
  const 함수 = !게임 || 앱들.some((f) => !바뀐테스트.has(f)) ? 함수단위(케이스들, 결과폴더, 바뀐테스트, 폴더, 기준목록) : undefined;
  const 파일시각 = new Map(케이스들.map((f) => [f.경로, { 때: f.때, 옛: f.옛 ?? [] }]));
  const 모름 = { 때: 0, 옛: [] };
  const 파일닿음 = 닿는파일(케이스들);
  const 시각 = (f: string): 내용시각 => {
    const 파일 = 겹침(파일닿음(f).map((p) => 파일시각.get(p) ?? 모름));
    if (게임 || 함수 === undefined) return 파일;
    const 함수시각 = 함수.시각(f);
    // 앞서 Fail 했던 케이스는 지금처럼 가져다 쓰는 파일을 고치면 다시 돈다 (작성 하네스 개선 8번 "이전에 Fail 이던 케이스는 지금처럼 항상 실행해요"). 복원해 그 내용일 때 기록으로 판정하면 그 기록으로 본다
    const 그때 = 그때로(함수시각.때, 함수시각.옛, 판들.get(f));
    return 한판들(그때.판들, 그때.수정).some((p) => p.빨강) ? 파일 : 함수시각;
  };
  // 앞서 폰에서 Fail 했던 기존 케이스는 꼭 돌고, 고친 뒤 이미 돈 케이스를 표본으로 먼저 쓴다. 순서 확인 판의 Pass 는 앞 Fail 을 지우지 않는다(판정하기와 같다)
  // 이전 내용으로 복원한 케이스는 판정처럼 그 내용일 때 기록으로 본다(그때로). 다른 내용일 때 Fail 로 꼭 돌지 않고, 그 내용으로 돈 케이스를 표본으로 먼저 쓴다
  const 고른판 = new Map(
    앱들.map((f) => {
      const s = 시각(f);
      return [f, 그때로(s.때, s.옛, 판들.get(f))] as const;
    }),
  );
  const 늦은 = (f: string) => (고른판.get(f)?.판들 ?? []).filter((p) => !기록종류(p.기록).순서).reduce<돌린판 | undefined>((a, b) => (a === undefined || b.시작 > a.시작 ? b : a), undefined);
  const { 표본, 뺀 } = 표본고르기(앱들, 바뀐테스트, 함수?.닿음 ?? 파일닿음, 바로닿는파일(케이스들), {
    꼭: (f) => 늦은(f)?.상태들.includes('unexpected') === true,
    돈것: (f) => (늦은(f)?.시작 ?? -Infinity) >= (고른판.get(f)?.수정 ?? Infinity),
  });
  const 초록유지: string[] = [];
  const 옛: Record<string, 구간[]> = {};
  const 대상 = Object.fromEntries(
    표본.map((f) => {
      const 늦은시각 = 시각(f);
      const 자기 = 파일시각.get(f) ?? 늦은시각;
      const 돈 = 판들.get(f);
      // 이번에 쓰거나 고친 케이스가 케이스 · 부품 모두 지금 내용으로 돈 기록이 없고, 케이스 파일이 지금 내용일 때 기록이 다 Pass 면 그 Pass 를 그대로 둔다.
      // 케이스 파일을 이전 내용으로 복원했으면 그 내용이던 구간의 기록도 같이 본다(그때로). 그 기록은 부품을 고치기 전 것이다. 고친 뒤였으면 지금 내용으로 돈 기록이다.
      // 기존 케이스 표본은 지키지 않는다. 그 짝에서 고친 부품을 폰에서 도는 것이 표본 하나뿐이다
      const 그때 = 그때로(자기.때, 자기.옛, 돈);
      const 지금 = 그때로(늦은시각.때, 늦은시각.옛, 돈);
      if (게임 && 바뀐테스트.has(f) && 한판들(지금.판들, 지금.수정).length === 0 && 판정하기(한판들(그때.판들, 그때.수정), [], [1]).상태 === '초록') {
        초록유지.push(f);
        옛[f] = 자기.옛;
        return [f, 자기.때];
      }
      옛[f] = 늦은시각.옛;
      return [f, 늦은시각.때];
    }),
  );
  return { 대상, 뺀기존: 뺀, 초록유지, 옛 };
}
