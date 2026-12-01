// 올린 뒤 요구사항 표 · 얼린 설계의 임시 번호를 받은 번호로 바꿔 적는 껍데기 — authoring-ledger-io.ts 가 300줄을 넘지 않게 뺐다

import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 번호바꾸기, 번호찾기 } from './authoring-ledger.js';
import { 임시꼴 } from './authoring-prd.js';

/**
 * `docs` · `docs/cases` 가 링크 아닌 진짜 폴더이고 실제 경로가 트리 안인가. 트리는 자식 uid 폴더라
 * 자식이 그 자리를 트리 밖 폴더 링크로 바꿔 둘 수 있다. 마지막 이름만 지키면 root 가 트리 밖에 쓰고 지운다 (2026-10-04 계획 검토).
 * 아니면 까닭 글을 돌려준다
 */
function 폴더막힘(트리: string): string | null {
  try {
    for (const 마디 of [['docs'], ['docs', 'cases']]) {
      const 정보 = lstatSync(join(트리, ...마디), { throwIfNoEntry: false });
      if (정보 === undefined || !정보.isDirectory()) return `${마디.join('/')} 가 트리 안의 진짜 폴더가 아니다`;
    }
    return realpathSync(join(트리, 'docs', 'cases')) === join(realpathSync(트리), 'docs', 'cases') ? null : 'docs/cases 가 트리 밖을 가리킨다';
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/**
 * 올린 뒤 요구사항 표 출처 칸 · 얼린 설계(design.json) 요구 번호의 임시 번호를 서버가 준 번호로 바꿔 적는다 — 바뀐 파일 목록을 읽기 **전에** 불러야 커밋에 든다.
 * 파일이 없으면 할 일이 없다(null). 못 쓰면 까닭 — 임시 번호가 남은 표는 올리지 않는다 (§3.6 「작성은 표준 기획서만 읽는다」).
 * 설계도 같이 바꾼다 — 설계만 임시 번호로 남으면 올리기 판정이 받은 번호의 요구마다 「설계가 없다」로 막는다(AFX D1).
 * 제자리에 쓴다 — 지우고 새로 만들면 root 파일이 돼 이어받은 자식이 표를 못 고친다. 그래서 링크 · 하드링크 · 트리 밖을 먼저 거른다(가리기와 같은 관례)
 */
export function 표번호바꾸기(트리: string, 서비스: string, 맞춤: ReadonlyMap<string, string>, 남김금지 = false): string | null {
  return 파일번호바꾸기(트리, `${서비스}.md`, '요구사항 표', 서비스, 맞춤, 남김금지, '결과 파일에 그 항목을 더하거나 표에서 고쳐라')
    ?? 파일번호바꾸기(트리, `${서비스}.design.json`, '설계(design.json)', 서비스, 맞춤, 남김금지, '결과 파일에 그 항목을 더하거나 설계를 다시 얼려라');
}

function 파일번호바꾸기(트리: string, 이름: string, 무엇: string, 서비스: string, 맞춤: ReadonlyMap<string, string>, 남김금지: boolean, 고칠것: string): string | null {
  const 자리 = join(트리, 'docs', 'cases', 이름);
  const 정보 = lstatSync(자리, { throwIfNoEntry: false });
  if ((맞춤.size === 0 && !남김금지) || 정보 === undefined) return null;
  const 막힘 = 폴더막힘(트리) ?? (정보.isFile() && 정보.nlink === 1 ? null : `${무엇}가 일반 파일이 아니다`);
  if (막힘 !== null) return `${무엇}의 임시 번호를 못 바꿨다 — ${막힘}`;
  const 글 = readFileSync(자리, 'utf8');
  const 새글 = 번호바꾸기(글, 맞춤);
  if (새글 !== 글) writeFileSync(자리, 새글);
  // 올린 뒤에도 남은 임시 번호 — 결과 파일에 없는 번호를 적었다. main 에 들어가면 다음 실행의 바꿔 적기가 그 글자를 엉뚱한 요구로 바꾼다 (2026-10-10 spec-review)
  const 남은 = 남김금지 ? [...new Set(번호찾기(새글).번호들.filter((n) => 임시꼴(서비스).test(n)))] : [];
  return 남은.length === 0 ? null : `${무엇}에 받은 번호가 없는 임시 번호가 남았다 — ${남은.slice(0, 10).join(' · ')}. ${고칠것}`;
}
