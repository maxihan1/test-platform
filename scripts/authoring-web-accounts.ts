// 웹 보조 AI(묶음)마다, 그리고 마지막 실행의 두 번째 브라우저에 "일반 회원 N" 계정을 나눠 준다. 결과 폴더 web-accounts.json 에 묶음 → 계정 번호를 적는다 (작성-에이전트 "브라우저 번호표" · 2026-12-06 사용자)
// 브라우저 자리가 2개가 되면서 보조 둘이 같은 계정으로 상태를 바꾸는 케이스를 동시에 실행할 수 있다. 계정을 고르는 규칙은 디바이스 실행과 같다(authoring-phone-split `계정번호들` · `묶음계정글`)

import { mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 기본역할, 출처 } from '@platform/kit/accounts';

import { 계정번호들, 묶음계정글 } from './authoring-phone-split.js';
import { 동시계정번호 } from './authoring-roles.js';

const 표파일 = (결과폴더: string) => join(결과폴더, 'web-accounts.json');

function 표읽기(결과폴더: string): Record<string, number> {
  try {
    const 몸: unknown = JSON.parse(readFileSync(표파일(결과폴더), 'utf8'));
    return typeof 몸 === 'object' && 몸 !== null ? Object.fromEntries(Object.entries(몸).filter(([, v]) => typeof v === 'number')) : {};
  } catch {
    return {}; // 없거나 깨진 표는 빈 표다. 묶음 차례대로 다시 정할 뿐이다
  }
}

/**
 * 표를 읽고 쓰는 동안 잡는 잠금. 보조 둘이 같은 때 처음 부르면 같은 번호를 받아 나눈 뜻이 없어진다.
 * ponytail: 5초 안에 못 잡으면 잠금 없이 간다. 주인이 죽어 남은 잠금 폴더는 지우지 않는다(그 뒤로는 잠금 없이 돈다)
 */
function 잠그고<T>(결과폴더: string, 일: () => T): T {
  const 잠금 = `${표파일(결과폴더)}.lock`;
  const 쉼 = new Int32Array(new SharedArrayBuffer(4));
  for (let i = 0; i < 200; i++) {
    try {
      mkdirSync(잠금);
      try {
        return 일();
      } finally {
        rmdirSync(잠금);
      }
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      Atomics.wait(쉼, 0, 0, 25);
    }
  }
  return 일();
}

/** 케이스가 계정 칸에 직접 적은 "일반 회원 N" 번호. 그 계정은 묶음에 주지 않는다. 주면 일반 회원 칸과 같은 사람이 된다 */
export function 케이스가쓴계정번호들(글들: readonly string[]): Set<number> {
  return new Set(글들.flatMap((글) => [...글.matchAll(/\baccount:\s*(['"`])(.*?)\1/g)].map(([, , 역할 = '']) => 동시계정번호(역할)).filter((n): n is number => n !== null)));
}

const 아이디 = (글: string | undefined, 주소: string): string => {
  try {
    const 줄들 = JSON.parse(글 ?? '[]') as { baseUrl?: unknown; role?: unknown; loginId?: unknown }[];
    const 줄 = 줄들.find((a) => a.role === 기본역할 && 출처(a.baseUrl) === 출처(주소));
    return typeof 줄?.loginId === 'string' ? 줄.loginId : '?';
  } catch {
    return '?';
  }
};

/**
 * 이 묶음이 쓸 계정 글 · 일반 회원 번호(기록 이름 `~계정<N>` · 원래 계정이면 1)와 출력 한 줄. 나눌 계정이 없거나("일반 회원 N" 없음) main 이면 null 이고 원래 계정 그대로다.
 * "heal-<묶음>" 은 같은 묶음이다. 계정은 2 · 3 … 다음 원래 계정(1) 차례로 주고, 모자라면 앞 묶음과 같은 계정을 쓴다. 원래 계정은 main 도 쓴다
 */
export function 웹묶음계정(결과폴더: string, 묶음: string, 계정글: string | undefined, 주소: string, 뺄번호들: ReadonlySet<number> = new Set()): { 글: string | undefined; 번호: number; 말: string } | null {
  const 키 = 묶음.replace(/^heal-/, '');
  const 번호들 = 계정번호들(계정글, 주소).filter((n) => n === 1 || !뺄번호들.has(n));
  if (키 === 'main' || 번호들.length <= 1) return null;
  const 차례 = [...번호들.filter((n) => n !== 1), 1];
  const { 번호, 표 } = 잠그고(결과폴더, () => {
    const 표 = 표읽기(결과폴더);
    const 있던 = 표[키];
    if (있던 !== undefined && 번호들.includes(있던)) return { 번호: 있던, 표 };
    const 새 = 차례[Object.keys(표).filter((k) => k !== 키).length % 차례.length]!;
    const 임시 = `${표파일(결과폴더)}.${process.pid}`;
    writeFileSync(임시, JSON.stringify({ ...표, [키]: 새 }));
    renameSync(임시, 표파일(결과폴더));
    return { 번호: 새, 표 };
  });
  const 글 = 묶음계정글(계정글, 주소, 번호);
  const 같이 = [...(번호 === 1 ? ['main'] : []), ...Object.entries(표).filter(([k, n]) => k !== 키 && n === 번호).map(([k]) => k)];
  const 이름 = 번호 === 1 ? 기본역할 : `${기본역할} ${번호}`;
  return {
    글,
    번호,
    말:
      `[돌려 보기] 묶음 ${키} 계정: ${이름}(${아이디(글, 주소)}). 케이스의 일반 회원 칸이 이 계정으로 실행된다. 화면 탐침(playwright-cli)으로 로그인할 때도 이 아이디로 한다(크롤이 저장한 로그인 상태는 원래 계정이다)` +
      (같이.length > 0 ? `. 계정이 모자라 ${같이.join(' · ')} 와 같은 계정을 쓴다` : ''),
  };
}

/**
 * 웹 마지막 실행의 두 번째 브라우저에 보내도 되는 파일. 계정 칸이 일반 회원뿐이거나 없다.
 * 일회용 · "일반 회원 N" · 다른 역할은 여러 파일이 그 계정을 같이 쓰거나 서버 설정을 바꿔 한 곳에서만 실행한다(MDW 는 "일회용 · 2단계 인증" 하나를 파일 10개가 쓴다).
 * 디바이스 실행의 `혼자도나` 보다 좁다 (작성-에이전트.md "웹 마지막 실행은 일반 회원 계정이 둘이면" · AHI-F2-05).
 * 케이스 글자의 `account:` 만 본다. 계정은 케이스 입력값의 계정 칸으로만 채워져(kit `fillAccounts`) 도우미도 케이스가 넘긴 계정만 쓴다. 계정 칸 스키마를 다른 파일에서 import 하면 못 본다(지금 tests 에 없다)
 */
export const 같이도나 = (글: string): boolean => [...글.matchAll(/\baccount:\s*(['"`])(.*?)\1/g)].every(([, , 역할 = '']) => 역할.trim() === 기본역할);

/**
 * 웹 마지막 실행의 두 번째 브라우저 계정. 케이스가 직접 쓰지 않은 가장 작은 "일반 회원 N" 이고, 없으면 null 이라 한 곳에서 실행한다.
 * ponytail: 보조 묶음 배정(web-accounts.json)은 안 본다. 작성 하나 안에서는 보조 묶음이 다 끝난 뒤 마지막을 실행해 같은 때 안 쓴다. 다른 작성이 같은 애플리케이션을 같은 때 쓰면 겹칠 수 있다(보조 묶음끼리도 같다). 잦으면 계정 배정을 컨테이너 전체에서 같이 본다
 */
export function 둘째곳계정(계정글: string | undefined, 주소: string, 뺄번호들: ReadonlySet<number>): { 글: string | undefined; 번호: number; 이름: string } | null {
  const 번호 = 계정번호들(계정글, 주소).find((n) => n !== 1 && !뺄번호들.has(n));
  if (번호 === undefined) return null;
  const 글 = 묶음계정글(계정글, 주소, 번호);
  return { 글, 번호, 이름: `${기본역할} ${번호} · ${아이디(글, 주소)}` };
}

/**
 * 같이 실행할 파일을 두 곳에 나눈다. 앞에서부터 어림 시간이 덜 찬 곳에 넣어 두 곳 다 목록 앞쪽부터 실행한다. 어림이 0 이어도 건수로는 나뉘게 1 은 센다.
 * `첫곳만` 파일(일반 회원 N 으로 회차가 다 Fail 한 적이 있다)은 원래 계정인 첫 곳 앞에 넣는다 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다")
 */
export function 두곳나누기(파일들: readonly string[], 어림: (파일: string) => number, 첫곳만: (파일: string) => boolean = () => false): [string[], string[]] {
  const 곳: [string[], string[]] = [[], []];
  const 합: [number, number] = [0, 0];
  for (const 파일 of [...파일들.filter(첫곳만), ...파일들.filter((f) => !첫곳만(f))]) {
    const i = 첫곳만(파일) || 합[0] <= 합[1] ? 0 : 1;
    곳[i].push(파일);
    합[i] += Math.max(1, 어림(파일));
  }
  return 곳;
}
