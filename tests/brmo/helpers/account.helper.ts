export type 역할 = '일반 회원' | '두 번째 플레이어' | '세 번째 플레이어' | '네 번째 플레이어' | '새 계정';

export function 계정(역할: 역할): { 아이디: string; 비밀번호: string } {
  const 들 = JSON.parse(process.env['PLATFORM_ACCOUNTS'] ?? '[]') as { role?: string; loginId?: string; loginPassword?: string }[];
  const 하나 = 들.find((a) => a.role === 역할);
  if (하나?.loginId === undefined || 하나.loginPassword === undefined) throw new Error(`계정 목록에 ${역할} 이 없다`);
  return { 아이디: 하나.loginId, 비밀번호: 하나.loginPassword };
}

export function 가리기(글: string): string {
  const 들 = JSON.parse(process.env['PLATFORM_ACCOUNTS'] ?? '[]') as { loginPassword?: string }[];
  return 들.reduce((acc, a) => (a.loginPassword ? acc.split(a.loginPassword).join('•••') : acc), 글).slice(0, 300);
}
