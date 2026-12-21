// 폰 돌려 보기가 도중에 다시 안 돌 케이스를 가르는 부분 — Fail 누적 3번 제외 · 기획서와 다름 표시 · 같은 첫 오류 중단 (authoring-run3-game 이 300줄을 넘어 몸통을 여기로 뗐다)

import { 다름말, 다름읽기, 다름케이스들, 다름파일, 또Fail읽기, 맞대기표시읽기, 이어받은다름읽기 } from './authoring-app-differs.js';
import type { 돌린판 } from './authoring-gate3.js';
import { type 멈춘케이스, 도우미다시쓸것들, 멈춘이름, 멈춘것들, 멈춘파일들, 빨강줄읽기 } from './authoring-proc-rerun.js';
import type { 오류자리말 } from './authoring-helper-rewrite.js';
import { 같은연결이유, 같은오류말, 같은첫오류, 연결이유말 } from './authoring-same-error.js';

type 빨강줄 = readonly (readonly [이름: string, 판정: { 상태: string; 오류?: string | null }])[];

/**
 * Fail 누적 3번으로 제외한 케이스와 도중에 다시 안 돌릴 파일 (작성-프로시저.md "돌려 보기" "Fail 이 누적 3번이면").
 * AI 가 "기획서와 다름" 으로 표시한 케이스(spec-differs.txt)도 같은 길로 뺀다 — 앱 · 게임이 기획서와 달라 Fail 인 케이스는 수정할 일이 없다(게임은 2026-12-06 사용자 "기획서와 다르게 동작 하는건 굳이 수정 안해도")
 */
export function 멈춘읽기(결과폴더: string, 기록머리: string, 대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 목록: (파일: string) => string[] | null, 보류: (파일: string) => ReadonlySet<string>): { 멈춘: 멈춘케이스[]; 다름: 멈춘케이스[]; 멈춤: Set<string>; 다시쓸: (멈춘케이스 & { 도우미: string })[] } {
  const 표시 = 다름읽기(결과폴더);
  const 줄들 = 빨강줄읽기(결과폴더, 기록머리);
  const 멈춘 = 멈춘것들(줄들, 대상, 보류, 표시);
  const 다름 = 다름케이스들(표시, 대상, 목록, 보류, 판들, 이어받은다름읽기(결과폴더));
  return { 멈춘, 다름, 멈춤: 멈춘파일들([...멈춘, ...다름], 판들, 목록, 보류), 다시쓸: 도우미다시쓸것들(줄들, 대상, 보류, 표시) };
}

/**
 * 최종 확인 상한째에도 Fail 인 케이스 가운데 더 수정하지 말라고 알릴 것(`최종상한멈춘것들` 후보에서 고른다).
 * 지금 판정이 그냥 Fail(`빨강이름들`)인 것만이다. 다른 디바이스 · 계정으로 다시 볼 것 · 폰 차이 · 계정 차이는 그 확인을 먼저 한다.
 * 도중 실행에서 빼지 않는다(`멈춤` 에 안 넣는다). 수정하지 않으면 다시 실행할 일이 없다.
 * 3번 Fail 로 이미 제외한 것과 기획서와 다름 표시의 "검증 실패:" Fail 은 뺀다. 표시 케이스라도 시간 초과 · 크래시는 남긴다(`실패빨강` 과 같다)
 */
export function 최종멈춘고르기(후보: readonly 멈춘케이스[], 빨강이름들: ReadonlySet<string>, 멈춘: readonly 멈춘케이스[], 다름: readonly 멈춘케이스[]): 멈춘케이스[] {
  const 셋째 = new Set(멈춘.map(멈춘이름));
  const 표시 = new Set(다름.map(멈춘이름));
  return 후보.filter((m) => 빨강이름들.has(멈춘이름(m)) && !셋째.has(멈춘이름(m)) && !(표시.has(멈춘이름(m)) && /^(?:Error: )?검증 실패:/.test(m.오류)));
}

/** 이번 부름에서 표시된 케이스가 있으면 한 줄 알린다. 실행 명령이 비교 표에서 가린 것 · 앞 작성에서 이어받은 것 · 수정한 뒤 또 Fail 해 명령이 적은 것은 그 수를 따로 적는다 */
export function 다름알림(머리: string, 다름: readonly 멈춘케이스[], 결과폴더: string): void {
  const 수 = (표시: ReadonlySet<string>) => 다름.filter((m) => 표시.has(m.tcId ?? m.파일.split('/').pop()!.replace(/\.spec\.ts$/, ''))).length;
  if (다름.length > 0) console.log(`${머리} ${다름말(다름.length, 결과폴더, 수(맞대기표시읽기(결과폴더)), 수(이어받은다름읽기(결과폴더)), 수(또Fail읽기(결과폴더)))}`);
}

const 열개 = (것들: readonly string[]) => `${것들.slice(0, 10).join(' · ')}${것들.length > 10 ? ` · 외 ${것들.length - 10}건` : ''}`;

/**
 * 아직 표시 안 한 확인 문장 Fail 을 tcId 로 모아 수정하기 전에 네 가지 확인을 맡기라고 알린다(3번 Fail 로 제외해 이미 알린 것은 뺀다). 없으면 null.
 * 폰 차이 · 계정 차이는 기획서와 다름이 아니라 넘기지 않는다. `밖` 이 이유를 주는 Fail(화면 값을 못 읽음 · 배운 값만 · 오류 추정 등, `다름기준밖이유`)은 확인에 넘기지 않고 이유별로 따로 알린다.
 * MDA #16183 은 기획서와 다름 40건을 같은 Fail 3번 뒤 · 최종 확인 뒤에 몰아 적어 그동안 다시 실행했다(2026-12-06 사용자). 케이스를 쓴 AI 가 가르면 MDA 25건 중 9건 · BRMO 14건 중 13건이 다름이 아니었다(작성-앱-배우기.md "네 가지 확인")
 */
export function 검증실패안내(빨강: 빨강줄, 다름: readonly 멈춘케이스[], 결과폴더: string, 멈춘: readonly 멈춘케이스[] = [], 밖: (이름: string, tcId: string, 오류: string) => string | null = () => null): string | null {
  const 표시 = new Set([...다름, ...멈춘].map(멈춘이름));
  const 번호 = (이름: string) => (이름.includes(' ') ? 이름.slice(이름.indexOf(' ') + 1) : 이름.split('/').pop()!.replace(/\.spec\.ts$/, ''));
  const 확인할: string[] = [];
  const 이유별 = new Map<string, string[]>();
  for (const [이름, p] of 빨강) {
    const 오류 = p.오류 ?? '';
    if (표시.has(이름) || !/^(?:Error: )?검증 실패:/.test(오류)) continue;
    const 이유 = 밖(이름, 번호(이름), 오류);
    if (이유 === null) 확인할.push(번호(이름));
    else 이유별.set(이유, [...(이유별.get(이유) ?? []), 번호(이름)]);
  }
  const 줄들: string[] = [];
  if (확인할.length > 0) {
    줄들.push(
      `확인 문장 Fail ${확인할.length}건. 기획서와 다름으로 적기 전에 케이스를 쓴 AI 가 아닌 케이스 리뷰 에이전트에게 네 가지 확인을 맡긴다(원문에 그대로 있나 · 화면 값을 실제로 읽었나 · 기대 글자가 다른 위치에 있지 않나 · 원문 조건과 케이스 조작 · 데이터가 같나. 넘길 것은 tpx-author case-review.md §4). ` +
        `넷 다 맞거나 모르겠음이면 수정하지 않고 ${다름파일(결과폴더)} 에 tcId 를 한 줄씩 적는다(다음 실행부터 다시 실행하지 않고 Fail 로 세지 않는다). 하나라도 아니면 근거 둘(무엇이 틀렸나 · 수정하면 왜 Pass 하나)대로 수정하고, 근거 둘을 못 대면 적는다. 기대 결과는 기획서 문장을 그대로 옮길 때만 변경한다: ${열개(확인할)}`,
    );
  }
  const 밖수 = [...이유별.values()].reduce((합, 것들) => 합 + 것들.length, 0);
  if (밖수 > 0) 줄들.push(`기획서와 다름으로 적지 않는 확인 문장 Fail ${밖수}건. 이유에 적힌 대로 처리한다`, ...[...이유별].map(([이유, 것들]) => `- ${이유}: ${열개(것들)}`));
  return 줄들.length === 0 ? null : 줄들.join('\n');
}

/** 가운데부터 다시 돌 때 시작 케이스를 고르는 데서 뺄 케이스 — 표시한 것은 이미 가른 Fail 이다 */
export const 다름번호들 = (다름: readonly 멈춘케이스[], 파일: string): string[] => 다름.filter((m) => m.파일 === 파일 && m.tcId !== null).map((m) => m.tcId!);

/**
 * 실패로 세는 Fail — 표시된 케이스라도 첫 오류가 "검증 실패:"(값이 기획서와 다름 · 게임 미션은 앞에 "Error: ")가 아니면 센다.
 * 시간 초과 · 크래시는 기획서와 다른 값이 아니라 케이스나 앱이 깨진 것이라 표시로 가리면 안 된다
 */
export function 실패빨강(빨강: 빨강줄, 다름: readonly 멈춘케이스[]): 빨강줄 {
  const 표시 = new Set(다름.map(멈춘이름));
  return 빨강.filter(([이름, p]) => !(표시.has(이름) && /^(?:Error: )?검증 실패:/.test(p.오류 ?? '')));
}

/**
 * 서로 다른 파일 셋 이상이 같은 첫 오류로 Fail 하면 안내를 찍고 true — 부른 쪽이 다른 출력을 다 찍은 뒤 1 로 끝낸다.
 * 이미 가른 Fail(3번 Fail 로 제외한 것 · 기획서와 다름 표시 · 멈춘 파일)은 세지 않는다. `자리` 는 그 케이스의 오류가 난 tests/ 코드다.
 * `빨강` 에 다시 판정 케이스도 넣으면 연결 이유 묶음에만 포함한다. 같은 첫 오류 묶음은 Fail 만 본다
 */
export function 같은오류안내(
  빨강: 빨강줄, 멈춘: readonly 멈춘케이스[], 다름: readonly 멈춘케이스[], 멈춤: ReadonlySet<string>, 갈래: '앱' | '게임', 자리: (이름: string) => 오류자리말 | undefined = () => undefined,
  이유: (이름: string) => string | undefined = () => undefined,
): boolean {
  const 가른것 = new Set([...멈춘, ...다름].map(멈춘이름));
  const 안가른 = 빨강.filter(([이름]) => !가른것.has(이름) && !멈춤.has(이름.split(' ')[0]!));
  const 남은 = 안가른.filter(([, p]) => p.상태 === '빨강');
  const 묶음 = 같은첫오류(남은.map(([이름, p]) => [이름, '오류' in p ? (p.오류 ?? null) : null]));
  if (묶음 !== null) {
    console.log(같은오류말(묶음, 갈래, 묶음.케이스들.flatMap((이름) => 자리(이름) ?? [])));
    return true;
  }
  // 오류 글이 달라 같은 첫 오류로 안 묶여도 이유가 연결 끊김이면 같다 (작성-기획서.md "Fail 한 케이스는 이유에 따라 한 번 다시 본다").
  // 연결 끊김은 다시 볼 이유라 다른 디바이스 · 계정이 있으면 다시 판정이다. 다른 디바이스로 다시 실행하기 전에 중단하게 그것도 본다
  const 연결 = 같은연결이유(안가른.filter(([, p]) => p.상태 === '빨강' || p.상태 === '다시').map(([이름]) => [이름, 이유(이름)]));
  if (연결 !== null) console.log(연결이유말(연결, 갈래));
  return 연결 !== null;
}
