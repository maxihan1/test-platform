// 웹 보조 · 한번 묶음과 마지막 두 번째 브라우저가 "일반 회원 N" 으로 회차가 다 Fail 한 결과를 판정에서 빼고, 원래 계정 결과로 계정 차이를 가른다 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다" · AHI-F2-09)
import type { 돌린판 } from './authoring-gate3.js';

/** 그 결과를 실행한 일반 회원 번호. 기록 이름 끝의 `~계정<N>` 이고 없으면 원래 계정(1)이다 (authoring-run3 부름기록이름) */
export const 판계정 = (p: Pick<돌린판, '기록'>): number => Number(/~계정(\d+)\.json$/.exec(p.기록)?.[1] ?? 1);

/**
 * 일반 회원 N 으로 실행해 회차가 다 Fail 한 결과. 그 계정에 원래 계정의 데이터(팔로우 · 알림 · 목록)가 없으면 케이스가 맞아도 회차마다 Fail 한다.
 * 회차 일부만 Fail 하면 가끔만 Fail 하는 케이스라 보통 Fail 로 센다. 상태들은 회차마다 한 칸이다(케이스 파일 하나에 테스트는 하나 · authoring-gate3 회차어림)
 */
export const 계정Fail = (p: 돌린판): boolean => 판계정(p) > 1 && p.상태들.length > 0 && p.상태들.every((s) => s === 'unexpected');

/** 그 파일 · 기기에 계정 Fail 결과가 한 번이라도 있다. 그 뒤 보조 · 마지막 · 한번은 그 파일을 원래 계정으로만 실행한다 */
export const 계정Fail있음 = (판들: readonly 돌린판[] | undefined): boolean => (판들 ?? []).some(계정Fail);

/**
 * 파일 · 기기마다 마지막 수정 뒤 가장 늦은 계정 Fail 결과와 그 뒤 가장 늦은 원래 계정 결과를 비교한다.
 * 원래 계정으로 Pass 면 계정 차이, 원래 계정 결과가 아직 없으면 확인 전이다. 원래 계정으로도 Fail 이면 보통 Fail 이라 Fail 줄에 나온다.
 * 가장 늦은 것을 보는 이유는 앞에서 Pass 했어도 지금 원래 계정으로 Fail 하면 Fail 줄과 계정 차이를 같이 찍어 수정할지 헷갈리기 때문이다(code-review)
 */
export function 계정차이말(대상: Record<string, number>, 찾기: (파일: string, 기기: string) => readonly 돌린판[] | undefined, 기기들: readonly string[]): { 말들: string[]; 확인전: number } {
  const 차이: string[] = [];
  const 전: string[] = [];
  for (const [파일, 수정] of Object.entries(대상)) {
    for (const 기기 of 기기들) {
      const 판들 = (찾기(파일, 기기) ?? []).filter((p) => p.시작 >= 수정);
      const 계정판 = 판들.filter(계정Fail).sort((a, b) => b.시작 - a.시작)[0];
      if (계정판 === undefined) continue;
      const 원래판 = 판들.filter((p) => 판계정(p) === 1 && p.시작 > 계정판.시작 && p.상태들.length > 0).sort((a, b) => b.시작 - a.시작)[0];
      const 줄 = `- ${파일} (${기기 === 'mobile' ? '휴대폰' : 'PC'} · 일반 회원 ${판계정(계정판)}): ${계정판.오류 ?? '오류 글 없음'}`;
      if (원래판 === undefined) 전.push(줄);
      else if (원래판.상태들.every((s) => s === 'expected')) 차이.push(줄);
    }
  }
  const 묶기 = (머리: string, 줄들: string[]) => (줄들.length === 0 ? [] : [[머리, ...줄들].join('\n')]);
  return {
    말들: [
      ...묶기(`계정 차이 ${차이.length}건. 일반 회원 N 으로는 회차가 다 Fail 하고 원래 계정으로는 Pass 한다. 그 계정에 데이터가 없어서 난 Fail 로 보고 케이스를 수정하지 않는다. 결과 요약에 적는다`, 차이),
      ...묶기(`원래 계정으로 다시 실행할 Fail ${전.length}건. 일반 회원 N 으로만 회차가 다 Fail 했다. 케이스를 수정하지 않고 같은 명령을 다시 부른다. 원래 계정으로 실행해 계정 차이인지 가른다`, 전),
    ],
    확인전: 전.length,
  };
}
