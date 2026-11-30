// 테스트 작성 화면 글자의 영어 (SPEC §8 · 도메인/작성 §3.6). 키는 한국어 원문이다
// 여기에 넣은 키는 화면 어딘가가 실제로 써야 한다 — messages.test.ts 가 양방향으로 센다

export const 작성말: Record<string, string> = {
  // 목록 표 칸 (2026-11-10 사용자 시안)
  구분: 'Type',
  대상: 'Target',
  '케이스 수': 'Cases',
  작성일: 'Created',
  '수정§작성 구분': 'Update',
  '추가§작성 구분': 'Additional',
  '{시}시간': '{시}h',
  '{시}시간 {분}분': '{시}h {분}m',
  // 줄의 종류와 상태
  '자료 업로드 중': 'Uploading files',
  '대기 중': 'Queued',
  '작성 중': 'Writing',
  // 서버가 주는 상태가 아니다. 신호가 오래 끊긴 것을 화면이 판정했다 — 까닭은 모르니 끊긴 사실만 말한다
  '응답 없음': 'No response',
  종료: 'Ended',
  '기록 없음': 'No record',
  실패: 'Failed',

  // 빈 목록
  '아직 작성을 요청한 기록이 없습니다': 'No authoring requests yet',
  '기획서를 넣으면 여기에 줄이 생깁니다': 'Add a spec and a row appears here',
  '작성 요청이 들어오면 여기에 줄이 생깁니다': 'A row appears here when authoring is requested',
  '이 페이지에는 요청이 없습니다': 'No requests on this page',

  // 새 요청 폼 — 파일과 피그마 주소를 한 세트로 (도메인/작성 §7 「자료」)
  '새 작성': 'New request',
  // 새 작성 마법사 — 단계 · 머리 · 막는 까닭 (2026-11-11 사용자 시안 WizardB)
  가이드: 'Guide',
  '작성 방식': 'Method',
  확인: 'Review',
  '애플리케이션 정보 입력': 'Tell us about the application',
  '가이드 확인': 'This guide is read along',
  'AI 가 케이스를 작성할 때 참고하는 정보입니다. 기대 결과의 근거로는 쓰지 않습니다':
    'AI reads it while writing cases. Expected results come only from the requirements',
  '건너뛰기': 'Write later',
  '저장 후 다음': 'Save and next',
  '작성 방식 선택': 'What should the cases be written from?',
  '기대 결과는 PRD 요구사항 기준입니다. 화면에서 가져온 값은 미확정으로 표시됩니다':
    'Expected results come only from the requirements. Values read from the screen are marked unconfirmed',
  'PRD 기준': 'PRD based',
  'PRD · 피그마의 요구사항별로 케이스를 작성합니다': 'Reads the PRD files and Figma and writes cases per requirement',
  '화면 대조': 'Screen compare',
  'PRD 없이 실제 화면을 탐색해 미검증 화면의 케이스를 작성합니다':
    'Scans the live screens without a spec and writes cases for unverified screens',
  'PRD + 화면 대조': 'PRD + screen compare',
  'PRD 에 있는 화면을 먼저 작성한 뒤 미검증 화면을 이어서 작성합니다':
    'Writes the spec screens first and, once applied, continues with unverified screens',
  'API 문서 · 자료 선택': 'What should the cases be written from?',
  'PRD · 디자인 첨부': 'Add the spec and designs',
  '여러 파일을 함께 첨부할 수 있습니다': 'Several files can go in as one set',
  'PRD 파일': 'PRD files',
  '파일을 끌어다 놓거나': 'Drop files here or',
  'PDF · 워드 · 엑셀 · md · txt · csv · 파일당 최대 20MB': 'PDF · Word · Excel · md · txt · csv · up to 20MB each',
  '대상 서버 선택': 'Which server should the screens be compared on?',
  '이 서버의 화면을 탐색합니다': 'Screens on this server are explored',
  '이 서버의 화면과 PRD 를 대조합니다': 'Screens on this server are read and compared with the spec',
  '비워 두면 대상 서버 주소에서 시작합니다': 'Leave empty to start from the target server URL',
  '디바이스에서 앱을 실행한 첫 화면부터 시작합니다': 'Starts from the first screen after the app launches on the device',
  '작성 내용 확인': 'Here is the plan',
  '가이드 없음': 'Written without a guide',
  '{가이드} 버전 {버전} 참고': 'Reads {가이드} version {버전} too',
  '피그마 {수}건': '{수} Figma links',
  '엔드포인트별로 케이스를 작성해 검토용 PR 로 등록합니다': 'Writes cases per API endpoint and opens a review PR',
  '미검증 화면의 케이스를 작성합니다': 'Writes cases for unverified screens',
  '요구사항별로 케이스를 작성해 검토용 PR 로 등록합니다': 'Writes cases per requirement and opens a review PR',
  '시작 후 창을 닫아도 작성은 계속 진행됩니다': 'Writing continues even if you close this window after starting',
  '수정 중인 가이드를 저장하거나 취소하세요': 'Save or cancel the guide section you edited',
  '작성 방식을 선택하세요': 'Choose a method',
  '첨부한 자료를 확인하세요': 'Check the materials you added',
  'API 문서 버전과 대상 서버를 선택하세요': 'Choose the API doc version and target server',
  'PRD 파일 또는 피그마 주소를 1건 이상 입력하세요': 'Add at least one spec file or Figma link',
  '대상 서버를 선택하세요': 'Choose a target server',
  '피그마 주소': 'Figma links',
  '한 줄에 하나씩': 'One per line',
  '테스트 작성 시작': 'Start writing tests',
  '시작하는 중': 'Starting…',
  'API 문서 버전 {버전}': 'API doc version {버전}',
  // API 애플리케이션의 새 요청 폼 (도메인/작성 §7 「AUTHOR API 문서 버전」)
  '버전 {버전} (현재 버전)': 'Version {버전} (current)',
  '버전 {버전}': 'Version {버전}',
  'API 문서가 없습니다. API 문서 화면에서 먼저 가져오세요': 'There is no API doc yet. Fetch one on the API docs screen first',
  'API 문서 화면으로 이동': 'Go to the API docs screen',
  '지원하지 않는 파일입니다. PDF · 워드 · 엑셀 · md · txt · csv 만 업로드할 수 있습니다': 'File type not accepted. Only PDF · Word · Excel · md · txt · csv',
  '지원하지 않는 파일입니다. PDF · 워드 · md · txt 만 업로드할 수 있습니다': 'File type not accepted. Only PDF · Word · md · txt',
  '요청을 접수하지 못했습니다. 다시 요청하세요': 'This request was not queued. Submit a new request',
  '이 요청은 대기열에 들어가지 못했습니다. 삭제하고 새 요청으로 다시 넣으세요': 'This request was not queued. Delete it and submit a new request',
  '20MB 를 넘는 파일은 업로드할 수 없습니다': 'The file is larger than the per-file limit',
  '빈 파일은 업로드할 수 없습니다': 'Empty files cannot be uploaded',
  '피그마 주소 형식이 맞지 않습니다. 피그마 디자인 파일 링크를 입력하세요 (FigJam 은 지원하지 않습니다)':
    'Not a Figma link we accept. Paste a Figma design file link (FigJam is not accepted)',
  '파일 이름에 사용할 수 없는 문자(따옴표 · 슬래시 · ..)가 있습니다': 'The file name has characters that are not allowed (quotes · slashes · ..)',
  '한 요청에 첨부할 수 있는 자료 수를 넘었습니다': 'Too many attachments for one request',
  '첨부한 자료가 없습니다. 파일 또는 피그마 주소를 입력하세요': 'No attachments. Add a file or a Figma link',
  '요청한 사람만 자료를 업로드할 수 있습니다': 'Only the requester can upload attachments',
  // 피그마를 미리 열어 보기 (도메인/작성 §7 「자료」 「미리 열어 보기」)
  '피그마 토큰이 등록되지 않아 피그마 주소를 사용할 수 없습니다.': 'This application has no Figma token, so Figma links cannot be accepted.',
  '설정 › 애플리케이션에서 피그마 토큰을 등록하세요': 'Add a Figma token in Settings › Applications',
  '관리자에게 피그마 토큰 등록을 요청하세요': 'Ask an admin to add a Figma token',
  '피그마 토큰 인증에 실패했습니다. 토큰이 잘못됐거나 만료됐거나 읽기 권한이 없습니다.': 'Figma does not accept this application’s token. It is wrong, has expired, or lacks read permission.',
  '설정 › 애플리케이션에서 피그마 토큰을 다시 등록하세요': 'Add a new Figma token in Settings › Applications',
  '관리자에게 피그마 토큰 재등록을 요청하세요': 'Ask an admin to add a new Figma token',
  '피그마 파일을 열지 못했습니다. 파일이 없거나 토큰에 열람 권한이 없습니다 ({주소})':
    'Could not open the Figma file. It does not exist or this token cannot view it ({주소})',

  // 상세
  '지금 하는 일': 'Now doing',
  '요청한 사람': 'Requested by',
  '요청한 시각': 'Requested at',
  번호: 'No.',
  '요청 정보': 'Request',
  '대조할 화면': 'Screen to compare',
  '넣은 자료': 'Inputs given',
  '{수}건': '{수}',

  // 시작 모달 (DESIGN.md 「모달」 ①)
  '테스트 작성을 시작했습니다': 'Test writing started',
  '상세 보기': 'Open details',
  '#{번호} 요청이 접수됐습니다.': 'Request #{번호} was accepted.',
  '창을 닫아도 작성은 계속 진행됩니다. 테스트 작성 목록에서 #{번호}를 누르면 다시 볼 수 있습니다.':
    'Writing continues after you close this. Click the #{번호} row in the test writing list to see it again any time.',

  // Status 카드 (DESIGN.md 「작성 상태」)
  '반영 중': 'Merging',
  '기획서 {수}': 'Specs {수}',
  '피그마 {수}': 'Figma {수}',
  단계: 'Steps',
  준비: 'Prepare',
  '자료 · PRD 읽기': 'Read inputs · PRD',
  '케이스 작성': 'Write cases',
  '저장 · PR 생성': 'Save · create PR',
  '작성 순서를 기다리는 중': 'Waiting for its authoring turn',
  '자료 업로드가 완료되지 않았습니다': 'File upload did not finish',
  시간: 'Time',
  '{시간} 걸림 (시작 {시작})': 'took {시간} (started {시작})',
  '{지난} 지남 / 한도 {한도}': '{지난} elapsed / limit {한도}',
  '{지난} 지남': '{지난} elapsed',
  '평소보다 {넘은} 더 걸리고 있습니다': 'Taking {넘은} longer than usual',
  '약 {시간} 남음 · {시각} 종료 예상 · 최근 {수}건 기준': 'About {시간} left · expected to end {시각} · based on the last {수}',
  '시작 {시각}': 'started {시각}',
  '늦어도 {시각} 완료': 'done by {시각} at the latest',
  '작성한 케이스 파일': 'Case files written',
  '탐색한 화면': 'Screens explored',
  // 에이전트가 올리는 단계 글을 화면에 보일 글로 옮긴 것 (authoringStatus.ts 의 화면글). 에이전트 글의 정본은 scripts/authoring-*.ts 의 손.단계('…')
  '작업 폴더를 만드는 중': 'Preparing the work folder',
  '자료 · PRD 를 읽는 중': 'Reading inputs · PRD',
  '케이스를 만드는 중': 'Writing cases',
  '저장하고 PR 을 만드는 중': 'Saving and creating the PR',
  '대조 결과를 저장하는 중': 'Saving comparison results',
  '겹치는 케이스를 보는 중': 'Reviewing overlapping cases',
  '입력값을 채운 케이스를 3회 실행 중': 'Running the filled cases 3 times',
  '보관한 작업 폴더가 없어 처음부터 하는 중': 'No saved work folder, starting from scratch',
  '원본에 차이를 표시하는 중': 'Marking differences on the original',

  // 다음 단계 (2026-09-28 「해야 할 일」에서 바꿨다 — 고르는 상황에 시키는 말투가 안 맞았다)
  '다음 단계': 'Next steps',
  '작성 응답이 끊겼습니다. 작성 중단을 누른 뒤 이어서 작성하세요':
    'Authoring stopped responding. Press Stop writing, then continue writing',
  '지금은 없습니다. 작성이 완료되면 여기에 검토할 것이 생깁니다. 이 페이지를 닫아도 됩니다.':
    'Nothing for now. Things to review appear here when writing ends. You can close this page.',
  '아직 시작 전이라 누르면 바로 취소됩니다.': 'It has not started, so it is cancelled right away.',
  '30초 안에 중단됩니다. 만든 것은 남겨 두어 이어서 작성할 수 있습니다.':
    'Stopping takes up to 30 seconds. What was made is kept so you can continue writing.',
  '테스트가 반영됐습니다. 케이스 목록에서 새 케이스를 볼 수 있습니다.': 'The tests were merged. The new cases are in the case list.',
  '등록한 PR 이 없습니다. 아래 만든 것을 확인하세요.': 'No PR was opened. Check the outputs below.',
  '만든 케이스 검토': 'Review the new cases',
  '검토용 PR 로 등록했습니다. 읽어 보고 이상하면 PR 에 댓글을 남기세요.':
    'It was opened as a draft PR. Read it and leave a comment on the PR if something looks wrong.',
  '만든 케이스 보기 (PR)': 'View the new cases (PR)',
  '기획서와 다른 곳 {수}건 확인': 'Check {수} differences from the spec',
  '표시한 기획서 다운로드': 'Download the marked spec',
  '테스트 반영하기': 'Merge the tests',
  '검토가 완료되면 PR 을 반영해 케이스 목록에 등록합니다.': 'After review, apply the PR to add the cases to the list.',
  '반영하는 중': 'Merging…',
  '반영할 권한이 없습니다. 관리자에게 요청하세요.': 'You do not have permission to apply this. Ask an admin.',
  '같은 자료로 다시 작성': 'Write again with the same inputs',
  '원인을 먼저 수정한 뒤 누르세요. 넣었던 자료 그대로 같은 요청에서 처음부터 다시 실행합니다.':
    'Fix the cause first. This runs the same request again from the start with the same inputs.',
  '대상 서버와 시작 주소도 원본 그대로 씁니다.': 'It uses the same target server and start URL as the original.',
  '넣었던 자료 그대로 같은 요청에서 처음부터 다시 실행합니다. 지금까지의 실행은 실행 기록에 남습니다.':
    'This runs the same request again from the start with the same inputs. Earlier runs stay in the run history.',

  // 이어하기 (도메인/작성 §7 「이어하기」)
  '이어서 작성': 'Continue writing',
  '이 요청은 이어서 작성할 수 없습니다. 이미 이어받았거나 보관 기간이 지났습니다. 새로고침해 보세요':
    'This request cannot be continued. It was already continued or its keep period is over. Refresh the page',
  '중단 전까지 만든 테스트 {수}개를 이어받아 남은 작업을 계속합니다.':
    'Takes over the {수} tests made before the stop and continues the rest.',
  '중단된 자리부터 남은 작업을 계속합니다.': 'Continues the rest from where it stopped.',
  '{날}까지 이어갈 수 있습니다.': 'You can continue until {날}.',
  '이미 이어서 작성했습니다. 아래 실행 기록을 보세요.': 'Already continued. See the run history below.',
  '보관 기간이 지나 작성 결과를 삭제했습니다. 처음부터 다시 작성하세요.':
    'The keep period is over and what was made was deleted. Write again from the start.',
  '목록에서 사라집니다. 보관한 작업물도 삭제합니다. 통계와 토큰 기록은 남습니다.':
    'It disappears from the list and the kept work is deleted. Stats and token records stay.',

  // 진척 · 중단 · 폐기 (도메인/작성 §7 「중단 · 폐기 · 진척」). 상태 라벨 「중단」은 실행과 같은 키(runs)를 쓴다
  진척: 'Progress',
  '{수}장': '{수}',
  '{수}개': '{수}',
  시스템: 'System',
  '사용자가 중단': 'Stopped by user',
  '제한 시간 초과': 'Timed out',
  '구독 한도': 'Subscription limit',
  '작성 재시작': 'Authoring restarted',
  '작성 응답 없음': 'Authoring not responding',
  '작성 중 끊김': 'Cut off while writing',
  '업로드 거절': 'Upload rejected',
  '작성 중단': 'Stop writing',
  '삭제하는 중': 'Deleting…',
  삭제됨: 'Deleted',
  '저장하고 PR 을 만드는 중 — 중단할 수 없습니다': 'Saving and opening the PR — cannot be stopped',
  '작성을 중단할까요?': 'Stop writing?',
  '이 요청을 삭제할까요?': 'Delete this request?',
  '{분}분 동안 만든 것은 남겨 두어 나중에 이어서 작성할 수 있습니다.':
    'What was made in {분} min is kept so you can continue writing later.',
  '아직 시작 전이라 바로 취소됩니다.': 'It has not started yet, so it is cancelled right away.',
  '목록에서 사라집니다. 통계와 토큰 기록은 남습니다.': 'It disappears from the list. Stats and token records stay.',
  // 역방향 — 기획서와 실제 화면을 대조한다 (도메인/작성 §3.6 「★ 역방향」)
  '실제 화면과 대조': 'Compare with the live screen',
  '화면과 대조': 'Screen compare',
  '시작 주소': 'Start URL',
  '등록된 대상 서버가 없습니다. 설정 › 애플리케이션에서 먼저 등록하세요':
    'This application has no target servers. Add one in Settings › Applications first',
  '대상 서버에 테스트 계정이 없거나 실서비스 서버로 지정되어 있습니다. 설정 › 애플리케이션에서 확인하세요':
    'This target server has no test account or is marked as production. Check Settings › Applications',
  '대상 서버에 디바이스에서 실행할 앱(앱 파일 경로 또는 업로드한 빌드)이 없거나 실서비스 서버로 지정되어 있습니다. 설정 › 애플리케이션에서 확인하세요':
    'This target server has no app to launch on the phone (app file path or uploaded build) or is marked as production. Check Settings › Applications',
  '대상 서버에 디바이스에서 실행할 앱(앱 파일 경로 또는 업로드한 빌드)이 없거나 실서비스 서버로 지정되어 있습니다. 관리자에게 확인을 요청하세요':
    'This target server has no app to launch on the phone (app file path or uploaded build) or is marked as production. Ask an admin to check',
  '시작 주소는 선택한 대상 서버와 같은 주소(도메인 · 포트)여야 합니다':
    'The start URL must be on the same address (domain · port) as the chosen target server',
  '대상 서버 주소에서 시작': 'Starts from the target server address',
  '앱 첫 화면에서 시작': "Starts from the app's first screen",
  '게임 첫 화면에서 시작': "Starts from the game's first screen",
  '화면만 — 기획서 없이 미검증 화면만 작성합니다': 'Screen only — without a spec, writes only unverified screens',
  '원본 요청 #{번호}의 입력을 그대로 씁니다': 'Uses the inputs of the original request #{번호} as they are',
  '원본 요청 #{번호}의 자료': 'Input of the original request #{번호}',
  '입력 자료': 'Inputs',
  산출물: 'Outputs',
  '기획서와 화면의 차이': 'Differences between spec and screen',
  종류: 'Kind',
  자리: 'Where',
  기획서: 'Spec',
  화면: 'Screen',
  케이스: 'Case',
  '기획서와 다름': 'Differs from spec',
  '화면에만 있음': 'Only on screen',
  '문서에만 있음': 'Only in spec',
  '알 수 없는 종류': 'Unknown kind',
  // 실행 기록 (도메인/작성 §7 「실행 기록」) — 번호는 하나, 실행은 차로 쌓인다
  '{차}차': 'Run {차}',
  차: 'Run',
  방식: 'How',
  처음: 'First',
  처음부터: 'From scratch',
  이어서: 'Continued',
  시작: 'Started',
  결과: 'Result',
  테스트: 'Tests',
  // 보류 케이스 (도메인/작성 §3.6 「★ 보류 케이스」 · 시안 A)
  접기: 'Collapse',
  '넣을 값': 'Input',
  '기대 결과': 'Expected result',
  숫자: 'Number',
  글자: 'Text',
  '숫자를 넣으세요': 'Enter a number',
  저장했습니다: 'Saved',
  '칸을 벗어나면 바로 저장됩니다': 'Saved as soon as you leave the field',
  '반영하면 넣은 값을 케이스에 적고, 값을 채운 케이스를 3번 실행해 모두 통과해야 반영합니다.':
    'Applying writes your values into the cases, runs each filled case 3 times, and applies only if all pass.',
  '반영이 대기 중이거나 진행 중이라 지금은 값을 변경할 수 없습니다': 'A merge is queued or running, so values cannot be changed now',
  '넣은 값이 이 케이스의 칸과 맞지 않습니다': 'The values do not match this case’s fields',
  '테스트 계정을 넣은 대상 서버가 없습니다. 설정 › 애플리케이션에서 넣으세요.':
    'No target server has a test account. Add one in Settings › Applications.',
  // PRD 요구사항 집계 (도메인/작성 §3.6 「★ 원장」) — Status 카드 한 줄
  'PRD 요구사항': 'PRD requirements',
  '제외 {수} (다음 작성 {다음})': 'excluded {수} (next authoring {다음})',
  '제외 {수}': 'excluded {수}',
  'PRD 밖 자료 {수}': 'files outside the PRD {수}',
  '집계 없음 — {까닭}': 'no tally — {까닭}',
  // 계정이 없어 보류된 요구 (도메인/작성 §3.6 「★ 역할별 계정」 「작성 결과 카드」)
  // 남은 요구로 이어 작성 (도메인/작성 §3.6 「★ 원장」) — 영어는 follow-up. continue 는 이어서 작성(재개)에만 쓴다
  '남은 요구사항으로 이어 작성': 'Follow up on remaining requirements',
  '남은 요구사항은 #{번호} 요청이 맡았습니다.': 'Request #{번호} took the remaining requirements.',
  '#{번호} 요청 보기': 'View request #{번호}',
  '중단한 다시 작성 앞의 #{번호} 실행은 PR 이 그대로라 반영할 수 있습니다': 'Run #{번호} before the cancelled rewrite still has its PR and can be merged',
  '#{번호} 실행을 보고 있습니다': 'Viewing run #{번호}',
  '그 실행 보기': 'View that run',
  '최신 실행 보기': 'View latest run',
  '#{번호}의 남은 요구사항': 'Follow-up of #{번호}',
  '#{번호} 다음 · 미검증 화면': 'After #{번호} · unverified screens',
  '반영한 실행 기준으로 다음 요청 {다음}개 · 누락 {빠짐}개가 남았습니다.':
    'As of the merged run, {다음} left for the next request · {빠짐} missing.',
  '이것을 새 요청으로 작성하고 새 번호로 넘어갑니다. 남은 요구사항은 작성을 시작할 때 다시 집계합니다.':
    'They are written as a new request, and you move to its new number. The remaining requirements are counted again when writing starts.',
  '이어 작성할 권한이 없습니다. 관리자에게 작성 쓰기 권한을 요청하세요.': 'You do not have permission to continue writing. Ask an admin for authoring write access.',
  'GitHub 에서 이미 반영했어도 여기서 반영을 눌러야 남은 요구사항을 이어 작성할 수 있습니다.':
    'Even if the PR was applied on GitHub, apply here to follow up on the remaining requirements.',
  // 반영 때 겹침 (도메인/작성 §3.6 「★ 반영 때 겹침 검사」)
  '번호가 중복되어 반영할 때 새 번호를 받습니다': 'The ID overlaps, so it gets a new ID when merged',
  '반영하지 못했습니다': 'The merge did not go through',
  '같은 자료로 다시 작성하면 지금까지 반영된 케이스를 기준으로 처음부터 다시 만듭니다. 지금까지의 실행은 실행 기록에 남습니다.':
    'Writing again from the same material rebuilds on the cases applied so far. Earlier runs stay in the run history.',
  '반영 실패 까닭이 기록되지 않았습니다': 'No reason was recorded for the failed merge',

  // 새 요청 — Android 앱 애플리케이션 (도메인/러너 §5.2 종류 표)
  '앱 화면 읽기': 'Reading app screens',
  '대상 서버에 앱 파일 경로가 있으면 Device VISION 에서 유휴 디바이스를 할당받아 앱을 설치합니다. 첫 화면부터 화면을 눌러 요소 주소를 읽고, 완료되면 디바이스를 반납합니다':
    'If the target server has an app file path, takes a free phone from Device VISION, installs the app, and taps through from the first screen to read element locators. The phone is released when done',
  '작성 중에는 앱 케이스를 디바이스에서 실행하지 않습니다. 반영 후 「테스트 실행」 메뉴에서 실행해 확인하세요':
    'App cases are not run on a phone during the final check. Run them from “Test runs” after the merge',
  '게임 화면 읽기': 'Reading game screens',
  'Device VISION 에서 유휴 디바이스를 할당받아 게임을 설치합니다. 로그인 창부터 창을 하나씩 열어 오브젝트 목록을 읽고, 완료되면 디바이스를 반납합니다':
    'Takes a free phone from Device VISION, installs the game, and opens each window from the login window on to read its object list. The phone is released when done',
  // 새 작성 첫 단계의 PC 게임 칸 (AuthoringNewPads · GAME-F4-06)
  '지원 패드': 'Supported gamepads',
  '체크한 패드마다 「버튼 그림이 화면에 뜨나」 케이스를 한 번씩 실행합니다. 2P 참가 · 패드 버튼 케이스는 체크한 패드 하나로, 나머지 케이스는 키보드로 한 번 실행합니다':
    'The “button prompts appear” case runs once per checked gamepad. 2P join and gamepad button cases run once on one checked gamepad, and other cases once with the keyboard',
  'Windows 빌드가 없어 작성을 시작할 수 없습니다': 'No Windows build yet, so authoring cannot start',
  'CI 가 Windows 빌드(zip)를 업로드하면 작성할 수 있습니다': 'You can author once CI uploads a Windows build (zip)',
  '작성 AI 가 Windows PC 에 빌드 {빌드} 를 설치해 화면을 읽습니다': 'The authoring AI installs build {빌드} on a Windows PC and reads its screens',
  '없음 — 키보드만': 'None — keyboard only',
  // 잠긴 단추 · 칸 아래 사유 (WEB-F10-03)
  '적은 내용이 있어 건너뛸 수 없습니다. 저장하거나 칸을 비워 주세요': 'You have typed something, so you cannot skip. Save it or clear everything',
  '적은 내용이 없어 저장할 수 없습니다. 건너뛸 수 있습니다': 'Nothing typed, so there is nothing to save. You can skip this step',
};
