// 원장 명령 — 사람 세션과 자식이 부른다. 판단은 authoring-ledger · authoring-ledger-check 의 순수 함수에 있다
//   npm run ledger -- <글자본…>                                   원장 JSON 을 찍는다
//   npm run check:ledger -- <ledger.json> <표.md> [--tests <폴더>] [--agent]   빠짐 · 형식 오류 · 칸 번호 어긋남 · 다시 쓸 케이스 남음(이어 작성)(--agent 면 설계 칸 빠짐 · 설계 형식 오류 · 커버리지도, --tests 까지 주면 기법 어긋남도)이 있으면 종료 코드 1. 설계 거절은 줄로만 알린다
//   npm run ledger:number -- <ledger.json> <표.md>                 칸마다 tcId 를, 프로시저 절의 빈 칸에 프로시저 번호를 매겨 표를 고쳐 쓴다. 칸 재료가 없으면 종료 코드 2
//   npm run ledger:design -- <ledger.json>                         설계 목록(요구마다 경계 · 예외 칸)과 요약을 찍는다
//   npm run ledger:design -- 얼리기 <원장 사본> <AI 설계 JSON> <접두사>   AI 설계를 검사 · 정리해 docs/cases/<접두사>.design.json 에 얼린다. 오류가 있으면 종료 코드 1
//   npm run prd:ledger -- <자료 폴더>                              작성 자식 — 표준 기획서 현재 버전 + 결과 파일로 원장 사본(ledger.json)을 다시 만든다

import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import type { PrdItem } from '@platform/kit/types';

import type { 읽을자료 } from './authoring-assets.js';
import { 기준재료이름, 원본원장사본이름, 원장사본이름, 표준원장사본 } from './authoring-ledger-io.js';
import { 옮긴것읽기 } from './authoring-prd.js';
import { 제목밖묶음 } from './authoring-prd-feature.js';
import { 항목문장경고 } from './authoring-learn-prd-row.js';
import { API원장읽기, 공개API401줄들 } from './authoring-api.js';
import { 옮긴직후대조 } from './authoring-prd-check.js';
import { 빈칸목록읽기, 빈칸안내줄들 } from './authoring-prd-blanks.js';
import { type 원장, 원장만들기 } from './authoring-ledger.js';
import { 설계글 } from './authoring-design.js';
import { 설계관문 } from './authoring-design-gate.js';
import { 얼리기, 얼린파일경로, 얼린파일읽기 } from './authoring-design-ai-io.js';
import { type 영역줄, 재료에영역싣기 } from './authoring-areas.js';
import { type 넘긴케이스, 다시쓸남음 } from './authoring-continue.js';
import { 얼린설계읽기 } from './authoring-design-ai.js';
import { tcId들, 셈글, 요구줄들, 원장대조, 표번호채우기 } from './authoring-ledger-check.js';
import { tcId별글 } from './authoring-ledger-verdict.js';
import { type 칸재료, 칸번호 } from './authoring-slots.js';
import { 프로시저번호채우기 } from './authoring-proc-table.js';

const [명령, ...인자] = process.argv.slice(2);

/** 영역 번호 애플리케이션이면 이번 트리의 얼린 설계에서 요구 영역을 싣는다 — 번호 명령과 대조가 같은 재료로 칸 번호를 비교하게 */
function 영역싣기(재료: 칸재료 | null | undefined): 칸재료 | null {
  if (재료 == null || 재료.영역번호 !== true) return 재료 ?? null;
  try {
    return 재료에영역싣기(재료, 얼린파일읽기(얼린파일경로(재료.접두사)));
  } catch (e) {
    console.error(`얼린 설계를 못 읽어 영역을 모른다: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}

function 값(이름: string): string | undefined {
  const i = 인자.indexOf(이름);
  return i < 0 ? undefined : 인자[i + 1];
}

if (명령 === '뽑기') {
  if (인자.length === 0) {
    console.error('쓰는 법: npm run ledger -- <글자본 경로…>');
    process.exit(2);
  }
  const 계획: 읽을자료[] = 인자.map((경로, i) => ({ kind: 'FILE', id: i + 1, name: basename(경로), 받을자리: 경로, 변환: null, 읽을자리: 경로 }));
  const r = 원장만들기(계획, (경로) => readFileSync(경로, 'utf8'));
  console.log(JSON.stringify(r, null, 2));
  process.exit('원장' in r ? 0 : 1);
} else if (명령 === '대조') {
  const [원장파일, 표파일] = 인자.filter((a, i) => !a.startsWith('--') && !인자[i - 1]?.startsWith('--'));
  if (원장파일 === undefined || 표파일 === undefined) {
    console.error('쓰는 법: npm run check:ledger -- <ledger.json> <표.md> [--tests <폴더>] [--agent]');
    process.exit(2);
  }
  // 사람이뺌 — 에이전트가 기준(main) 표에서 뽑아 사본에 실은 것. --agent 여도 이 번호의 「사람이 뺌」 줄은 인정한다 (2026-09-30 게이트 1)
  // 다음요청 · 칸재료 — 같은 자리에서 에이전트가 실었다 (2026-10-04 게이트 1 · 작성 §3.6 「칸과 번호」)
  const 읽은 = JSON.parse(readFileSync(원장파일, 'utf8')) as { 원장?: 원장; 사람이뺌?: string[]; 다음요청?: string[]; 제거함?: string[]; 칸재료?: 칸재료 | null; 기준설계?: unknown; 다시쓸?: 넘긴케이스[] };
  if (읽은.원장 === undefined) {
    console.log('원장 없음 — 대조를 건너뛴다');
    process.exit(0);
  }
  const 폴더 = 값('--tests');
  const 글들 =
    폴더 === undefined
      ? undefined
      : readdirSync(폴더, { recursive: true, encoding: 'utf8' })
          .filter((f) => f.endsWith('.spec.ts'))
          .map((f) => readFileSync(join(폴더, f), 'utf8'));
  const 있는케이스 = 글들 === undefined ? undefined : tcId들(글들);
  const 표글 = readFileSync(표파일, 'utf8');
  const 에이전트 = 인자.includes('--agent');
  const 결과 = 원장대조(읽은.원장.항목, 표글, {
    있는케이스,
    에이전트,
    사람이뺌: new Set(읽은.사람이뺌 ?? []),
    다음요청: new Set(읽은.다음요청 ?? []),
    제거함: new Set(읽은.제거함 ?? []),
    칸재료: 영역싣기(읽은.칸재료),
  });
  console.log(셈글(결과.셈, 읽은.원장.가족));
  for (const m of 결과.칸알림) console.log(m);
  for (const m of 결과.형식오류) console.log(`형식 오류: ${m}`);
  for (const m of 결과.칸어긋남) console.log(`칸 번호 어긋남: ${m}`);
  for (const m of 결과.경고) console.log(`경고: ${m}`);
  if (결과.빠짐.length > 0) console.log(`빠짐: ${결과.빠짐.join(' · ')}`);
  // 이어 작성이 맡은 넘긴 케이스 가운데 아직 다시 쓰지 않은 것. 업로드도 같은 함수로 거절한다 (references/continue.md · D6)
  const 넘긴남음 = 다시쓸남음(표글, 읽은.다시쓸 ?? [], new Set(읽은.칸재료?.쓰인 ?? []), 있는케이스);
  if (넘긴남음.length > 0) console.log(`다시 쓸 케이스 남음: ${넘긴남음.map((k) => `${k.tcId}(${k.번호들.join(', ')})`).join(' · ')} (표의 "제거함(tcId)" 줄을 새 번호의 케이스 줄로 다시 쓴다. 줄을 지웠으면 괄호 안 번호로 새 케이스 줄을 더한다. 새 줄 하나는 넘긴 케이스 하나로만 센다)`);
  // 설계 칸 · 커버리지 · 기법은 작성 에이전트만 본다 — 사람 세션은 R18 로 판단한다 (작성 §3.6 「설계 기법」). 기법은 케이스 파일을 읽어야 본다 — --tests 와 함께 부른다
  let 설계막힘 = false;
  // 기준 표를 못 읽어 칸 재료가 없으면 설계 대조를 건너뛴다 — 건너뛴 것을 말해 둔다(올리기 판정의 PR 머리와 같은 말)
  if (에이전트 && 읽은.칸재료 == null) console.log('칸 번호 · 설계 칸 · 기법 — 기준 표를 못 읽어 안 봤다');
  if (에이전트 && 읽은.칸재료 != null) {
    const 설계경로 = 얼린파일경로(읽은.칸재료.접두사);
    const 관문 = 설계관문({ 원장: 읽은.원장.항목, 표글, 제외번호: new Set(결과.제외번호.keys()), 기준줄: 읽은.칸재료.기준줄, 설계글: existsSync(설계경로) ? readFileSync(설계경로, 'utf8') : null, 기준설계: 읽은.기준설계, 케이스글: 글들 === undefined ? undefined : tcId별글(글들) });
    for (const m of 관문.줄) console.log(m);
    설계막힘 = 관문.막힘;
  }
  process.exit(결과.빠짐.length === 0 && 결과.형식오류.length === 0 && 결과.칸어긋남.length === 0 && !설계막힘 && 넘긴남음.length === 0 ? 0 : 1);
} else if (명령 === '번호') {
  const [원장파일, 표파일] = 인자;
  if (원장파일 === undefined || 표파일 === undefined) {
    console.error('쓰는 법: npm run ledger:number -- <ledger.json> <표.md>');
    process.exit(2);
  }
  const 읽은 = JSON.parse(readFileSync(원장파일, 'utf8')) as { 원장?: 원장; 칸재료?: 칸재료 | null; 쓰인프로시저?: string[] };
  // 재료가 없으면 쓰인 번호를 모른다 — 매기면 트리에 있는 다른 요구의 케이스 파일을 덮어쓴다 (작성 §3.6 「칸과 번호」 「사본」)
  if (읽은.원장 === undefined || 읽은.칸재료 == null) {
    console.log('칸 재료가 없다(원장 없음 · 기준 표를 못 읽음 · 사람 세션 사본) — 번호를 안 매긴다. 지금처럼 종류별로 가장 큰 번호 다음부터 매긴다. 프로시저 절의 빈 칸도 절과 tests 폴더에 쓰인 가장 큰 프로시저 번호 다음부터 적는다');
    process.exit(2);
  }
  const 표글 = readFileSync(표파일, 'utf8');
  const 앞줄 = 요구줄들(표글);
  const 칸 = 칸번호(읽은.원장.항목, 앞줄, 영역싣기(읽은.칸재료) ?? 읽은.칸재료);
  // 프로시저 절의 빈 프로시저 칸도 같이 채운다 — 절이 없으면 할 일이 없다 (작성 §3.6 「프로시저 절 · 프로시저 번호」)
  const 프 = 프로시저번호채우기(표번호채우기(표글, 칸.기대), 읽은.칸재료.접두사, 읽은.쓰인프로시저 ?? []);
  const 새글 = 프.글;
  if (새글 !== 표글) writeFileSync(표파일, 새글);
  const 바뀜 = 앞줄.filter((줄) => 칸.기대.has(줄.차례) && 칸.기대.get(줄.차례) !== 줄.tcId).length;
  console.log(`번호를 매겼다 — 요구 줄 ${String(앞줄.length)} · 매긴 줄 ${String(칸.기대.size)} · 바꾼 줄 ${String(바뀜)} · 케이스 ${String(new Set(칸.기대.values()).size)}`);
  for (const m of 칸.알림) console.log(m);
  for (const m of 칸.어긋남) console.log(`칸 번호 어긋남: ${m}`);
  if (프.매김.length > 0) console.log(`프로시저 번호를 매겼다 — ${프.매김.join(' · ')}`);
  for (const m of 프.어긋남) console.log(`프로시저 번호 어긋남: ${m}`);
  process.exit(칸.어긋남.length === 0 && 프.어긋남.length === 0 ? 0 : 1);
} else if (명령 === '설계' && 인자[0] === '얼리기') {
  const { 코드, 줄 } = 얼리기(인자.slice(1));
  for (const m of 줄) console.log(m);
  process.exit(코드);
} else if (명령 === '설계') {
  const [원장파일] = 인자;
  if (원장파일 === undefined) {
    console.error('쓰는 법: npm run ledger:design -- <ledger.json>');
    process.exit(2);
  }
  const 읽은 = JSON.parse(readFileSync(원장파일, 'utf8')) as { 원장?: 원장 };
  console.log(읽은.원장 === undefined ? '원장 없음 — 설계 목록이 없다' : 설계글(읽은.원장.항목));
  process.exit(0);
} else if (명령 === '표준') {
  // 작성 자식이 표준 기획서 결과 파일을 쓰거나 고친 뒤 원장 사본을 다시 만든다 — 에이전트가 띄우기 전에 쓴 것과 같은 함수다 (작성 §3.6 「작성은 표준 기획서만 읽는다」)
  const [폴더] = 인자;
  if (폴더 === undefined) {
    console.error('쓰는 법: npm run prd:ledger -- <자료 폴더>');
    process.exit(2);
  }
  const 지금 = JSON.parse(readFileSync(join(폴더, 'prd-current.json'), 'utf8')) as { items: PrdItem[] };
  const 재료 = JSON.parse(readFileSync(join(폴더, 기준재료이름), 'utf8')) as { 접두사: string; 기준표: { 표글: string; 있는케이스: string[]; 있는프로시저?: string[]; 다시쓸케이스?: string[]; 영역목록?: 영역줄[]; 기준설계?: unknown } | null; 게임?: boolean };
  const 결과자리 = join(폴더, 'out', 'prd.json');
  let 옮긴몸: unknown;
  try {
    옮긴몸 = existsSync(결과자리) ? JSON.parse(readFileSync(결과자리, 'utf8')) : undefined;
  } catch (e) {
    console.log(`결과 파일 JSON 이 깨졌다 — 고친 뒤 다시 돌려라: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
  const 옮긴 = 옮긴몸 === undefined ? null : 옮긴것읽기(옮긴몸, 재료.접두사);
  if (옮긴 !== null && '사유' in 옮긴) console.log(`결과 파일을 못 읽었다 — ${옮긴.사유}. 현재 버전만으로 만든다`);
  if (옮긴 !== null && !('사유' in 옮긴) && 옮긴.버림.length > 0) console.log(`버린 항목(모양 · 상한 · 겹친 번호): ${옮긴.버림.join(' · ')}`);
  // 번호 없이 온 새 항목의 임시 번호를 파일에 적어 굳힌다 — 그대로 두면 파일을 고칠 때마다 차례가 밀려 표가 엉뚱한 요구를 가리킨다
  const 자동 = 옮긴 !== null && !('사유' in 옮긴) ? (옮긴.자동 ?? []) : [];
  if (자동.length > 0) {
    const 항목들 = (옮긴몸 as { items: Record<string, unknown>[] }).items;
    for (const [자리, 번호] of 자동) 항목들[자리]!.reqId = 번호;
    writeFileSync(결과자리, `${JSON.stringify(옮긴몸, null, 2)}\n`);
    console.log(`번호 없던 새 항목 ${String(자동.length)}개에 임시 번호를 적었다: ${자동.map(([, n]) => n).join(' · ')}`);
  }
  // 기준 설계 · 영역 목록도 처음 만들 때와 같아야 한다 — 영역 번호 여부와 다시 설계된 요구가 칸 번호를 정한다
  const 기준설계 = 재료.기준표?.기준설계 == null ? { 설계: null, 오류: [] } : 얼린설계읽기(재료.기준표.기준설계);
  if (기준설계.오류.length > 0) {
    console.log(`기준 설계 형식 오류: ${기준설계.오류.join(' · ')}`);
    process.exit(1);
  }
  const 기준 = 재료.기준표 === null ? null : { 표글: 재료.기준표.표글, 있는케이스: new Set(재료.기준표.있는케이스), 있는프로시저: new Set(재료.기준표.있는프로시저 ?? []), 다시쓸케이스: new Set(재료.기준표.다시쓸케이스 ?? []), 영역목록: 재료.기준표.영역목록, ...(기준설계.설계 === null ? {} : { 기준설계: 기준설계.설계 }) };
  // API 애플리케이션이면 자료 폴더의 판 파일로 API 줄을 붙인다 — 에이전트가 띄우기 전에 만든 원장과 같게 (도메인/API §3.8 「작성」)
  let api: ReturnType<typeof API원장읽기>;
  try {
    api = API원장읽기(폴더);
  } catch (e) {
    console.log(`${e instanceof Error ? e.message : String(e)} — 지우거나 고친 뒤 다시 돌려라`);
    process.exit(1);
  }
  const r = 표준원장사본(지금.items, 옮긴몸, 재료.접두사, 기준, api, 재료.게임 === true);
  // 에이전트가 쓴 사본은 root 파일일 수 있다 — 폴더가 자식 것이라 지우고 새로 쓴다
  rmSync(join(폴더, 원장사본이름), { force: true });
  writeFileSync(join(폴더, 원장사본이름), r.글);
  if ('없음' in r.원장) console.log(`원장 없음 — ${r.원장.없음}`);
  else {
    const 임시 = r.원장.항목.filter((h) => h.번호.includes('-NEW-')).map((h) => h.번호);
    console.log(`원장을 다시 만들었다 — 요구 ${String(r.원장.항목.length)} · 확인 필요 ${String(r.원장.항목.filter((h) => h.확인필요).length)} · 임시 번호 ${String(임시.length)}${임시.length > 0 ? `(${임시.slice(0, 10).join(' · ')})` : ''}`);
  }
  // 항목 문장이 표 둘이나 대상 셋 이상을 묶었나 — 막지 않고 알린다(종료 코드에 안 넣는다). 지침은 tpx-cases references/requirement-granularity.md
  const 묶음 = 옮긴 !== null && !('사유' in 옮긴) ? 항목문장경고(옮긴.items) : [];
  if (묶음.length > 0) console.log([`⚠️ 항목 문장 묶음 의심 ${String(묶음.length)}건(막지 않는다) — 대상(행) 하나 = 요구사항 하나인지 본다`, ...묶음.slice(0, 10).map((s) => `  ${s}`), ...(묶음.length > 10 ? [`  …외 ${String(묶음.length - 10)}건`] : [])].join('\n'));
  // 기획서가 토큰 없이 부른다고 적은 API 의 401 줄 — 막지 않고 알린다. 만들 수 없는 응답이라 케이스를 쓰면 Fail 한다 (도메인/API §3.8 "작성" · tpx-cases api.md)
  const 공개 = '없음' in r.원장 ? [] : 공개API401줄들(r.원장.항목);
  if (공개.length > 0) console.log([`⚠️ 기획서가 토큰 없이 부를 수 있다고 적은 API 의 401 줄 ${String(공개.length)}건(막지 않는다) — 케이스를 쓰지 말고 "제외" 표에 만들 수 없는 응답으로 적고 사유에 괄호 안 기획서 번호를 적는다`, ...공개.slice(0, 10).map((s) => `  ${s}`), ...(공개.length > 10 ? [`  …외 ${String(공개.length - 10)}건`] : [])].join('\n'));
  // 기능 묶음은 원본 기획서 제목에서만 고른다 — 원장 사본은 만들어 두고 고칠 때까지 1 로 막는다 (작성 §3.6 「항목 — 칸 다섯」 기능 묶음 · PRD-F16-02)
  // 원본 원장 사본은 자식 폴더라 깨졌을 수 있다 — 그때는 안 비교한다. 올리기는 메모리의 원장으로 다시 본다(authoring-prd-io)
  const 원본사본 = join(폴더, 원본원장사본이름);
  let 원본: 원장 | undefined;
  try {
    원본 = existsSync(원본사본) ? (JSON.parse(readFileSync(원본사본, 'utf8')) as { 원장?: 원장 }).원장 : undefined;
  } catch {
    console.log(`원본 원장 사본(${원본원장사본이름})을 못 읽어 기능 묶음 · 옮기기 대조를 안 했다`);
  }
  const 읽은 = 옮긴 !== null && !('사유' in 옮긴) ? 옮긴 : null;
  // 옮긴 직후 대조 — 업로드와 같은 판정을 결과 파일을 고칠 때마다 한다. 설계 잃음은 업로드가 거절하니 1 로 막는다 (도메인/작성-요구사항 "옮긴 직후 대조")
  let 막힘 = false;
  if (읽은 !== null) {
    try {
      const 대조 = 옮긴직후대조(원본, 읽은, 재료.게임 === true);
      막힘 = 대조.막힘;
      if (대조.줄.length > 0) console.log(대조.줄.join('\n'));
    } catch (e) {
      console.log(`원본 원장 사본 모양이 틀려 옮기기 대조를 안 했다: ${e instanceof Error ? e.message : String(e)}`);
    }
    const 빈칸 = 빈칸안내줄들(빈칸목록읽기(폴더), 읽은.items);
    if (빈칸.length > 0) console.log(빈칸.join('\n'));
  }
  const 제목 = 원본?.제목;
  const 밖 = 읽은 === null ? [] : 제목밖묶음(읽은.items, 제목);
  if (밖.length > 0) {
    const 고를것 = [...new Set(Object.values(제목 ?? {}).flat())].map((t) => `「${t}」`).join(' · ');
    console.log(`기능 묶음이 기획서 제목에 없다 — ${밖.join(' · ')}. 결과 파일의 feature 를 아래 제목 가운데 그 요구가 든 장 · 절 이름으로 고치고 다시 돌려라(맞는 제목이 목록에 없으면 그대로 두고 결과 요약에 적는다): ${고를것}`);
  }
  process.exit(밖.length > 0 || 막힘 ? 1 : 0);
} else {
  console.error('쓰는 법: tsx scripts/ledger.ts 뽑기|대조|번호|설계|표준 …');
  process.exit(2);
}
