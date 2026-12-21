#!/usr/bin/env node
// 비밀값 이름 목록이 여러 곳(아래 볼파일들)에서 갈라지지 않는지 본다. 다르면 종료 코드 1.
//
// 왜 여러 벌인가 — 정본은 catalog/rules.ts 의 SECRET_NAMES 이고 K9 검사기가 그것으로
// .meta({ secret: true }) 를 강제한다. 그런데 그 파일은 typescript 를 통째로 import 해서
// 화면 번들(web/mask.ts)에 넣을 수 없고, reporting 은 컨텍스트가 달라 import 하지 않는다.
// 복사가 불가피하므로 갈라지는 것을 기계가 본다.
//
// 왜 필요한가 — 2026-09-19 에 증적은 가렸는데 화면은 안 가리는 구멍이 실제로 났다.
// 여러 곳 중 하나만 고치면 「어디서는 가리고 어디서는 안 가린다」가 다시 난다 (LEARNINGS).
//
// 왜 파싱하지 않는가 — 한 줄짜리 배열 리터럴이고 모두 같은 모양이다.
// TypeScript 파서를 끌어오면 이 검사기가 무거워질 뿐 잡는 것은 같다.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../../', import.meta.url);

/** 정본이 맨 앞이다. 어긋났을 때 무엇에 맞춰야 하는지가 순서로 보인다 */
export const 볼파일들 = [
  'apps/admin/src/catalog/rules.ts',
  'apps/admin/src/reporting/collectFields.ts',
  'apps/admin/src/web/mask.ts',
  // 케이스 고치기가 비밀값 칸을 기대값으로 못 받게 거른다 (2026-10-01 · 도메인/작성 §3.6 「★ 케이스 고치기」)
  'apps/admin/src/authoring/edit.ts',
  // kit 이 API 케이스 절차 기록을 남기기 전에 가린다 (2026-10-20 · 도메인/API §3.8 「API 인증」)
  'packages/kit/src/runtime/http.ts',
];

/** 파일 본문에서 SECRET_NAMES 배열 리터럴을 뽑는다. 못 찾으면 null */
export function 목록뽑기(source) {
  const found = /const SECRET_NAMES\s*=\s*\[([^\]]*)\]/.exec(source);
  if (found === null) return null;
  return found[1]
    .split(',')
    .map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
    .filter((word) => word !== '');
}

/** 어긋난 파일만 돌려준다. 정본과 같으면 빈 배열 */
export function 어긋난것(목록들) {
  const [정본, ...나머지] = 목록들;
  if (정본.words === null) return [{ file: 정본.file, why: 'SECRET_NAMES 를 찾지 못했다' }];

  const 기준 = 정본.words.join(',');
  return 나머지.flatMap(({ file, words }) => {
    if (words === null) return [{ file, why: 'SECRET_NAMES 를 찾지 못했다' }];
    if (words.join(',') === 기준) return [];
    return [{ file, why: `정본과 다르다: ${words.join(' · ')}` }];
  });
}

function main() {
  const 목록들 = 볼파일들.map((file) => ({
    file,
    words: 목록뽑기(readFileSync(new URL(file, ROOT), 'utf8')),
  }));

  const 문제 = 어긋난것(목록들);
  if (문제.length === 0) {
    console.log(`[check:secret-names] ${목록들.length}곳이 같다 — ${목록들[0].words.join(' · ')}`);
    return;
  }

  console.error(`[check:secret-names] 정본은 ${볼파일들[0]} 다.`);
  for (const { file, why } of 문제) console.error(`  ${file} — ${why}`);
  console.error('\n한 곳만 고치면 어디서는 가리고 어디서는 안 가린다 (SPEC §4.1).');
  process.exit(1);
}

// 문자열로 비교하면 경로에 공백이나 한글이 있을 때 import.meta.url 만 퍼센트 인코딩되어
// 안 맞는다 — main() 이 안 돌고 조용히 0 으로 끝나 CI 가 아무것도 안 보고 Pass 를 낸다.
// 이 저장소에는 이미 `docs/archive/plans/2026-09-19-ws-e-뼈대.md` 같은 이름이 있다
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) main();
