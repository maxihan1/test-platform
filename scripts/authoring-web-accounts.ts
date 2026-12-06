// 웹 보조 AI(묶음)마다 "일반 회원 N" 계정을 나눠 준다 — 결과 폴더 web-accounts.json 에 묶음 → 계정 번호를 적는다 (작성-에이전트 "브라우저 번호표" · 2026-12-06 사용자)
// 브라우저 자리가 2개가 되면서 보조 둘이 같은 계정으로 상태를 바꾸는 케이스를 동시에 돌 수 있다. 나누는 규칙은 디바이스 실행과 같다(authoring-phone-split `계정번호들` · `묶음계정글`)

import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 기본역할, 출처 } from '@platform/kit/accounts';

import { 계정번호들, 묶음계정글 } from './authoring-phone-split.js';

const 표파일 = (결과폴더: string) => join(결과폴더, 'web-accounts.json');

function 표읽기(결과폴더: string): Record<string, number> {
  try {
    const 몸: unknown = JSON.parse(readFileSync(표파일(결과폴더), 'utf8'));
    return typeof 몸 === 'object' && 몸 !== null ? Object.fromEntries(Object.entries(몸).filter(([, v]) => typeof v === 'number')) : {};
  } catch {
    return {}; // 없거나 깨진 표는 빈 표다 — 묶음 차례대로 다시 정할 뿐이다
  }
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
 * 이 묶음이 쓸 계정 글과 출력 한 줄. 나눌 계정이 없거나("일반 회원 N" 없음) main 이면 null — 원래 계정 그대로다.
 * "heal-<묶음>" 은 같은 묶음이다. 계정은 2 · 3 … 다음 원래 계정(1) 차례로 주고, 모자라면 앞 묶음과 같은 계정을 쓴다.
 * ponytail: 보조 둘이 같은 때 처음 부르면 같은 번호를 받을 수 있다(표는 읽고 쓰는 사이를 잠그지 않는다). 잦으면 authoring-slot 처럼 링크로 잡는다
 */
export function 웹묶음계정(결과폴더: string, 묶음: string, 계정글: string | undefined, 주소: string): { 글: string | undefined; 말: string } | null {
  const 키 = 묶음.replace(/^heal-/, '');
  const 번호들 = 계정번호들(계정글, 주소);
  if (키 === 'main' || 번호들.length <= 1) return null;
  const 차례 = [...번호들.filter((n) => n !== 1), 1];
  const 표 = 표읽기(결과폴더);
  let 번호 = 표[키];
  if (번호 === undefined || !번호들.includes(번호)) {
    번호 = 차례[Object.keys(표).length % 차례.length]!;
    const 임시 = `${표파일(결과폴더)}.${process.pid}`;
    writeFileSync(임시, JSON.stringify({ ...표, [키]: 번호 }));
    renameSync(임시, 표파일(결과폴더));
  }
  const 글 = 묶음계정글(계정글, 주소, 번호);
  const 같이 = Object.entries(표).filter(([k, n]) => k !== 키 && n === 번호).map(([k]) => k);
  const 이름 = 번호 === 1 ? 기본역할 : `${기본역할} ${번호}`;
  return {
    글,
    말: `[돌려 보기] 묶음 ${키} 계정: ${이름}(${아이디(글, 주소)}) — 케이스의 일반 회원 칸이 이 계정으로 돈다. 화면 탐침(playwright-cli)도 이 계정으로 로그인한다${같이.length > 0 ? `. 계정이 모자라 묶음 ${같이.join(' · ')} 와 같은 계정을 쓴다` : ''}`,
  };
}
