// 서버 오류 문장과 리포트(증적) 단추 글자의 영어 (SPEC §8.4 · errorText.ts). 키는 한국어 원문이다
// 오류 문장을 따로 둔 이유는 하나다 — 한 화면에 속하지 않고 **어느 화면에서든 뜬다**

export const 오류영어: Record<string, string> = {
  // 배정과 세션
  '이 애플리케이션에 배정받지 않았습니다. 관리자에게 배정을 요청합니다':
    'You are not assigned to this application. Ask an admin to assign you.',
  '로그인이 풀렸습니다. 다시 로그인합니다': 'Your session ended. Please sign in again.',
  '어느 애플리케이션인지 선택하지 않았습니다. 맨 위 드롭다운에서 애플리케이션을 선택합니다':
    'No application selected. Choose one in the sidebar.',

  // 못 찾은 것들
  '그 실행을 찾지 못했습니다. 주소가 틀렸거나 삭제된 기록입니다':
    'Run not found. The link may be wrong or the record was removed.',
  '그 실행 항목을 찾지 못했습니다': 'Run item not found',
  '그 리포트를 찾지 못했습니다': 'Report not found',
  '리포트 파일이 서버에 없습니다. 다시 만듭니다':
    'The report file is missing on the server. Generate it again.',
  '그 케이스를 찾지 못했습니다. 스캔에서 빠졌을 수 있습니다':
    'Case not found. It may have dropped out of the last scan.',
  '그 입력값 묶음을 찾지 못했습니다': 'Parameter set not found',
  '그 화면 사진을 찾지 못했습니다': 'Screenshot not found',
  '그 케이스 파일을 읽지 못했습니다. 캐시가 오래되었을 수 있습니다':
    'Could not read the test file. The cache may be stale.',
  '그 항목을 찾지 못했습니다. 다른 사람이 삭제했을 수 있습니다':
    'Not found. Someone else may have removed it.',

  // 실행
  '이미 만드는 중인 리포트입니다': 'That report is already being generated',
  '아직 진행 중인 실행입니다. 완료된 뒤에 리포트를 만듭니다':
    'This run is still going. Generate the report after it finishes.',
  '한 실행에는 한 애플리케이션의 케이스만 담을 수 있습니다': 'A run holds cases from one application only',
  '이 실행으로는 Fail 다시 실행을 걸 수 없습니다': 'This run cannot start a Fail rerun',
  'UI 테스트와 기능 테스트는 따로 실행합니다. 둘 중 하나만 선택해 주세요': 'Run UI tests and functional tests separately. Pick one kind',
  '그 대상 서버가 이 애플리케이션에 없습니다. 설정에서 먼저 넣습니다':
    'That target server is not in this application. Add it in Settings first.',
  '한 번에 만들 수 있는 항목 수를 넘었습니다': 'Too many items for one run',

  // 설정
  '이 프로젝트의 애플리케이션만 대표로 지정할 수 있습니다. 다른 사람이 그 애플리케이션을 옮겼을 수 있습니다':
    'Only an application in this project can be the primary one. Someone may have moved that application',
  '그 프로젝트를 찾지 못했습니다. 다른 사람이 애플리케이션을 모두 옮겨 비었을 수 있습니다':
    'That project was not found. Someone may have moved out all its applications',
  '그 접두사는 이미 다른 애플리케이션이 쓰고 있습니다': 'Another application already uses that prefix',
  '접두사 형식이 맞지 않습니다. 대문자로 시작하는 영문 · 숫자 12자 이내여야 합니다':
    'Bad prefix. Start with a capital letter, letters and digits, 12 characters or fewer.',
  '접두사는 만든 뒤에 변경할 수 없습니다. 케이스 번호에 이미 들어가 있습니다':
    'A prefix cannot change once set. It is baked into case IDs.',
  '그 아이디는 이미 있습니다': 'That username is taken',
  '아이디는 영문 소문자 · 숫자 · 마침표(.) · 밑줄(_) · 하이픈(-)으로 2~32자입니다':
    'Usernames are 2 to 32 lowercase letters, digits, dots, underscores or hyphens',
  '비밀번호를 먼저 변경해야 합니다. 비밀번호 변경 화면에서 변경합니다':
    'You must change your password first. Use the password change screen.',
  '아직 승인 대기 중인 계정입니다. 관리자가 승인하면 로그인할 수 있습니다':
    'This account is waiting for approval. You can sign in once an admin approves it.',
  '승인 대기 계정은 수정할 수 없습니다. 먼저 승인하거나 거절합니다':
    'A pending account cannot be edited. Approve or reject it first.',
  '이미 승인된 계정입니다. 다른 관리자가 먼저 처리했습니다':
    'This account is already approved. Another admin handled it first.',
  '이미 승인된 계정이라 거절할 수 없습니다': 'This account is already approved and cannot be rejected',
  '마지막 관리자입니다. 먼저 다른 사람을 관리자로 지정합니다':
    'This is the last admin. Promote someone else first.',
  '입력한 값 중에 형식이 맞지 않는 것이 있습니다': 'Some values are not in the right shape',

  // 등급과 마지막 폴백
  '이 작업을 할 권한이 없습니다': 'You do not have permission to do this',
  '이 작업을 할 권한이 없습니다. 「{등급}」 등급이 필요합니다': 'You do not have permission to do this. It needs the {등급} role',
  '이 애플리케이션에서 케이스 읽기 권한이 없습니다': 'You do not have read access to cases in this application',
  '이 애플리케이션에서 케이스 쓰기 권한이 없습니다': 'You do not have write access to cases in this application',
  '이 애플리케이션에서 실행 읽기 권한이 없습니다': 'You do not have read access to runs in this application',
  '이 애플리케이션에서 실행 쓰기 권한이 없습니다': 'You do not have write access to runs in this application',
  '이 애플리케이션에서 작성 읽기 권한이 없습니다': 'You do not have read access to authoring in this application',
  '이 애플리케이션에서 작성 쓰기 권한이 없습니다': 'You do not have write access to authoring in this application',
  '요청이 실패했습니다 ({코드})': 'Request failed ({코드})',

  // 증적 문서(화면 글자 「리포트」) 메뉴 — 문서 **내용**은 한국어 고정이고 이건 단추 글자다
  리포트: 'Reports',
  '리포트 생성': 'Generate report',
  '리포트 생성 중': 'Generating report…',
  엑셀: 'Excel',
  '{라벨} 다시 생성': 'Regenerate {라벨}',
  '{라벨} 생성 중': 'Generating {라벨}…',
  '알 수 없는 사유로 만들지 못했습니다': 'Failed for an unknown reason',
  '실행이 완료되면 리포트를 만들 수 있습니다': 'Reports can be generated once the run finishes',
  '열기 ↗': 'Open ↗',
  다운로드: 'Download',
  '이 요청으로 이미 다른 실행이 대기 중이거나 작성 중입니다. 새로고침해 보세요':
    'Another run of this request is queued or writing. Refresh the page',
  '이 요청에 더 최근 실행이 있습니다. 새로고침한 뒤 최신 실행에서 반영하세요':
    'This request has a newer run. Refresh and merge from the latest run',
  // 남은 요구로 이어 작성 (도메인/작성 §3.6 「★ 원장」) — 영어는 follow-up. continue 는 이어서 작성(재개)에만 쓴다
  '이 요청은 아직 반영되지 않았습니다. 테스트를 반영한 뒤에 이어 작성할 수 있습니다':
    'This request is not merged yet. Merge the tests first, then start a follow-up',
  '이미 남은 요구사항을 넘겨받은 요청이 있습니다. 화면을 새로고침합니다': 'Another request already took the remaining requirements. Refresh the page',
  '이어 작성할 남은 요구사항이 없습니다': 'No requirements are left for a follow-up',
  '원본 요청이 삭제됐거나 아직 준비 중입니다. 화면을 새로고침합니다': 'The original request was deleted or is still being prepared. Refresh the page',
  // 케이스 고치기 (도메인/작성 §3.6 「★ 케이스 고치기」)
  '수정할 내용을 받을 수 없는 케이스나 칸이 있습니다': 'A case or field cannot take this change',
  '다시 쓸 수 없는 케이스가 있습니다. 이 애플리케이션의 케이스가 아니거나 스캔에서 빠졌습니다': 'Some cases cannot be rewritten. They are not in this application or were dropped by the scan',
  '같은 케이스나 같은 프로시저를 수정하는 요청이 이미 열려 있습니다. 그 요청을 반영하거나 삭제한 뒤 다시 요청합니다':
    'Another open request already changes the same case or procedure. Merge or discard it, then request again',
  // 반영 때 겹침 (도메인/작성 §3.6 「★ 반영 때 겹침 검사」)
  '중복 케이스를 아직 다 선택하지 않아 반영할 수 없습니다': 'Duplicate cases are not all decided yet, so the apply cannot start',
  '이 반영의 중복 목록에 없는 케이스입니다. 새로고침해 보세요': 'This case is not in the duplicate list of this apply. Refresh the page',
  '반영이 대기 중이거나 진행 중이라 지금은 선택할 수 없습니다': 'A merge is queued or running, so you cannot decide now',

  // Android 앱 실행
  '이 서버에는 디바이스에서 실행할 Device VISION 이 연결되어 있지 않습니다': 'This server has no Device VISION to run on phones',
  '디바이스가 다른 실행에 쓰이고 있습니다': 'The device is being used by another run',

  // 호환성 세트 (errorText.ts)
  '그 호환성 세트를 찾지 못했습니다. 삭제한 세트일 수 있습니다': 'Could not find that compatibility set. It may have been archived',
  '디바이스를 한 대 이상 선택합니다': 'Choose at least one device',
  '실행할 케이스가 없습니다. 디바이스에서 실행되는 케이스를 먼저 만듭니다': 'There are no cases to run. Create cases that run on a phone first',
  '그 칸에는 결함 의심이 없습니다. 새로고침해 보세요': 'That cell has no suspected defect. Try refreshing',
  'Device VISION 에 없는 디바이스가 있습니다. 디바이스 선택을 다시 엽니다': 'Some devices are not registered in Device VISION. Open device selection again',
  '호환성에서 실행할 수 없는 케이스가 있습니다. 삭제되었거나 디바이스에서 실행되지 않는 케이스입니다': 'Some cases cannot run in compatibility. They were removed or do not run on a phone',
  'Device VISION 이 답하지 않습니다. 잠시 뒤 다시 합니다': 'Device VISION is not responding. Try again shortly',

  // E2E 시나리오
  '그 시나리오를 찾지 못했습니다': 'We could not find that scenario',
  '삭제한 시나리오라 수정하거나 실행할 수 없습니다': 'This scenario was archived, so it cannot be edited or run',
  '지금은 실행할 수 없는 시나리오입니다': 'This scenario cannot run right now',
  '다른 사람이 먼저 저장했습니다. 새로고침하면 지금 수정한 내용이 사라집니다':
    'Someone else saved first. Reloading will discard your current edits',
  '다른 사람이 먼저 PRD 를 변경했습니다. 최신 버전을 불러왔으니 확인하고 다시 합니다':
    'Someone else changed the PRD first. The latest version is loaded. Check it and try again',
  '요구사항 번호가 999 까지 찼습니다. 더 넣으려면 관리자와 정합니다':
    'Requirement IDs are used up to 999. Talk to an admin before adding more',
  '다른 사람이 먼저 가이드를 변경했습니다. 최신 버전을 불러왔으니 확인하고 다시 합니다':
    'Someone else changed the guide first. The latest version is loaded. Check it and try again',
  '첨부 파일 수가 상한에 닿았습니다. 지금 버전은 20개, 애플리케이션 전체는 제거한 첨부까지 합쳐 200개입니다':
    'Attachment limit reached: 20 in the current version, 200 per application including removed ones',
  '글이 너무 깁니다. 구획마다 20,000자까지입니다': 'Too long. Each section takes up to 20,000 characters',
  '텍스트를 가져올 수 없는 파일입니다. 파일 이름을 눌러 다운로드합니다': 'This file has no readable text. Click the file name to download it',
  '반영하지 않은 테스트 작성 요청이 있습니다. 그 요청을 반영하거나 삭제한 뒤에 할 수 있습니다':
    'An authoring request is not merged yet. Merge or discard it first',
  '남은 Fail 케이스가 없습니다': 'No remaining Fail cases',
  '그 사이 변경된 것이 있습니다. 화면을 다시 불러온 뒤 다시 합니다': 'Something changed in the meantime. Reload the page and try again',
  '선택한 값으로 진행할 수 없습니다. 그 항목을 다시 선택합니다': 'Cannot run with that choice. Choose that item again',
  'API 애플리케이션이 아닙니다': 'Not an API application',
  '설정에 API 문서 경로와 기준 서버가 없습니다. 설정에서 먼저 넣거나 파일을 첨부합니다':
    'No API doc path or reference server in settings. Add them in settings or attach a file',
  '기준 서버에서 API 문서를 받지 못했습니다': 'Could not fetch the API doc from the reference server',
  '읽을 수 없는 API 문서입니다. OpenAPI 3 JSON 파일만 받습니다': 'Unreadable API doc. Only OpenAPI 3 JSON is accepted',
  '현재 버전이 아닙니다. 새로고침해서 최신 버전에서 다시 누릅니다': 'Not the current version. Refresh and try again with the latest version',
  'API 애플리케이션은 API 문서 버전을 선택해야 합니다': 'API applications need an API doc version',
  '애플리케이션 종류가 맞지 않습니다': 'Invalid application type',
  '종류는 만든 뒤에 변경할 수 없습니다': 'The type cannot be changed after creation',
  'API 문서 경로는 / 로 시작해야 하고, 기준 서버는 대상 서버 중 하나여야 합니다':
    'The API doc path must start with / and the reference server must be one of the target servers',
  'API 인증 칸이 맞지 않습니다. 이름은 1~20자이고 한 서버 안에서 중복되지 않아야 합니다':
    'Invalid API auth. Names are 1–20 characters and must be unique per server',
  '게임 애플리케이션에서만 쓸 수 있습니다': 'Only available for game applications',
  '게임 플랫폼은 모바일 게임 · PC 게임 중 하나만 선택할 수 있습니다': 'A game platform must be either mobile game or PC game',
  '게임 플랫폼은 만든 뒤에 변경할 수 없습니다. 다른 플랫폼은 애플리케이션을 따로 만듭니다': 'The game platform cannot be changed after creation. Create a separate application for another platform',
  '테스트 프로시저로 작성한 케이스가 있어 끌 수 없습니다': 'Cannot turn this off while test procedure cases exist',
  '테스트 프로시저는 Android 앱과 게임 애플리케이션에서만 켤 수 있습니다': 'Test procedures can only be turned on for Android app and game applications',
  '서버 테스트 실행기가 테스트 프로시저를 실행하지 못하는 버전입니다': 'This runner version cannot run test procedures',
  '지원 패드는 PC 게임에만 넣을 수 있습니다': 'Supported gamepads can only be set on PC games',
  '지원 패드는 PS5 · PS4 · Switch · Xbox 중에서 겹치지 않게 선택합니다': 'Pick supported gamepads from PS5 · PS4 · Switch · Xbox without duplicates',
  '어드민 키 칸이 맞지 않습니다. 헤더 이름은 영문 · 숫자 · - 이고 값은 12자 이상이며 공백은 가운데 한 칸만 넣을 수 있습니다': 'Admin key is invalid. The header name uses letters, digits and -, and the value needs 12+ characters with at most one space in the middle',
  '새 어드민 키 헤더에는 값을 넣어야 합니다': 'A new admin key header needs a value',
  '테스트 데이터 준비 칸이 맞지 않습니다. 주소는 http(s)여야 하고, 헤더 이름은 영문 · 숫자 · 하이픈(-)이며, 값은 12자 이상, 제한 시간은 10~600초입니다':
    'Test data setup is invalid. The URL is http(s), the header name uses letters, digits and -, the value needs 12+ characters and the time limit is 10–600 seconds',
  '준비 헤더 값을 넣어야 합니다. 신규 준비 주소이거나 준비 주소 · 헤더 이름 · 대상 서버 이름을 변경하면 다시 넣어야 합니다': 'Enter the setup header value. A new setup URL, or a changed setup URL, header name or target server name, needs it again',
  '새 API 인증에는 비밀값을 넣어야 합니다': 'A new API auth needs a client secret',
  // 리포트 생성 전 확인 창 (2026-11-26 사용자 — 서버를 바꾸는 동작은 모두 묻는다)
  '{이름} 리포트를 생성할까요?': 'Generate the {이름} report?',
  '그 실행의 리포트를 만들어 서버에 저장하고, 다 만들어지면 목록에 더해 다운로드할 수 있게 합니다. 같은 형식을 다시 생성할 수 있고 앞서 만든 문서는 그대로 남습니다':
    'Builds the evidence document for this run and stores it; once ready it joins the list for download. You can generate the same format again and earlier documents stay',
};
