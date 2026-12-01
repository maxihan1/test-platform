// 형식 검사 K23 의 계정 칸 — 멀티 디바이스 케이스(devices: 2)는 서로 다른 역할의 계정 칸이 둘 이상이다 (공통/2 K23)

import type { JsonSchema } from '@platform/kit';
import { 계정칸, type 칸꼬리표 } from '@platform/kit/accounts';

// K23 의 값 · 플랫폼 · 프로시저 안 케이스는 defineCase · defineProcedure 가 던져 K8 로 찍힌다 — 여기는 계정 칸만 본다
export const K23_WHY = '두 대를 할당했는데 한 계정으로 두 디바이스에 접속하면 게임이 막는다';

// 실행 때 빈 계정 칸을 채우는 판정 함수로 센다 — 검사와 채우기가 다른 규칙을 쓰면 검사를 지난 케이스가 두 디바이스에 한 계정으로 들어간다.
// 아이디 · 비밀번호 두 칸은 한 역할이다 (공통/2 §4.1 「계정 칸에는 역할 이름을 단다」)
function 계정역할들(schema: JsonSchema): string[] {
  const properties = schema.properties;
  if (typeof properties !== 'object' || properties === null) return [];
  return Object.entries(properties as Record<string, 칸꼬리표 | undefined>).flatMap(([이름, 꼬리표]) => {
    const 자리 = 계정칸(이름, typeof 꼬리표 === 'object' && 꼬리표 !== null ? 꼬리표 : undefined);
    return 자리 === null ? [] : [자리.role];
  });
}

/** 위반이면 그 글, 아니면 null. 프로시저는 안 케이스들의 입력값을 합쳐 준다 — 로그인 칸은 첫 케이스에 둔다 */
export function 두대계정위반(schemas: readonly JsonSchema[]): string | null {
  const 역할 = [...new Set(schemas.flatMap(계정역할들))];
  if (역할.length >= 2) return null;
  return `devices: 2 인데 계정 칸의 역할이 ${역할.length === 0 ? '없다' : `${역할[0]!} 하나다`}. 계정 칸 둘에 서로 다른 역할(.meta({ secret: true, account: '…' }))을 단다`;
}
