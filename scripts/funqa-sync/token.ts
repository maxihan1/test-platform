// fun QA 싱크 측정용 Device VISION 토큰 — 환경값 TOKEN_ACCOUNT 계정의 대신 PAT 를 한 번 받아 표준 출력으로만 넘긴다(파일에 안 남긴다 · 2026-12-10 사용자 승인)
import { 계정대신PAT } from '../../apps/admin/src/execution/farmToken.js';

const 계정 = process.env.TOKEN_ACCOUNT;
if (!계정) {
  console.error('TOKEN_ACCOUNT 가 없습니다');
  process.exit(2);
}
const t = await 계정대신PAT(계정);
if (!t) {
  console.error('토큰 없음');
  process.exit(2);
}
process.stdout.write(t);
process.exit(0);
