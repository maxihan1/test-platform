// 웹 보조 AI(묶음)마다 "일반 회원 N" 계정을 나눠 준다. 결과 폴더 web-accounts.json 에 묶음 → 계정 번호를 적는다 (작성-에이전트 "브라우저 번호표" · 2026-12-06 사용자)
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
 * 이 묶음이 쓸 계정 글과 출력 한 줄. 나눌 계정이 없거나("일반 회원 N" 없음) main 이면 null 이고 원래 계정 그대로다.
 * "heal-<묶음>" 은 같은 묶음이다. 계정은 2 · 3 … 다음 원래 계정(1) 차례로 주고, 모자라면 앞 묶음과 같은 계정을 쓴다. 원래 계정은 main 도 쓴다
 */
export function 웹묶음계정(결과폴더: string, 묶음: string, 계정글: string | undefined, 주소: string, 뺄번호들: ReadonlySet<number> = new Set()): { 글: string | undefined; 말: string } | null {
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
    말:
      `[돌려 보기] 묶음 ${키} 계정: ${이름}(${아이디(글, 주소)}). 케이스의 일반 회원 칸이 이 계정으로 실행된다. 화면 탐침(playwright-cli)으로 로그인할 때도 이 아이디로 한다(크롤이 저장한 로그인 상태는 원래 계정이다)` +
      (같이.length > 0 ? `. 계정이 모자라 ${같이.join(' · ')} 와 같은 계정을 쓴다` : ''),
  };
}
