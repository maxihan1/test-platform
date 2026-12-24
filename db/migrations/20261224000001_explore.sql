-- 탐색적 테스트 — 목표 목록 · 탐색의 목표마다 기록 · 결함 의심 표와, 작성 요청 · 성능 AI 일 · 이슈 보내기의 종류 (공통/4-데이터모델 "탐색적 테스트 표" · EXP-F2-01)
-- grafana_ro 에 아무것도 주지 않는다. 어느 패널도 읽지 않는다

-- migrate:up

-- 목표 목록. AI 가 뽑은 후보와 사람이 추가한 목표. 실행을 마친 목표는 삭제하고 그때 글은 explore_run_goal 에 남는다
CREATE TABLE explore_goal (
  id           BIGSERIAL   PRIMARY KEY,
  service_id   BIGINT      NOT NULL REFERENCES service(id) ON DELETE CASCADE,
  source       TEXT        NOT NULL CHECK (source IN ('AI', 'PERSON')),
  angle        TEXT        NOT NULL CHECK (angle IN ('TIMING', 'RULE', 'COOP', 'SPEED', 'RARE', 'UI', 'CARRY', 'MAP', 'MINE')),
  map_key      TEXT,                   -- 맵 점검만. game_element 의 STAGE 줄 키(stage:Winter)
  text         TEXT,                   -- 사람이 적은 글 그대로. AI 후보는 NULL
  title        TEXT        NOT NULL,   -- 검토가 완료되기 전에는 사람이 적은 글과 같다
  how          TEXT        NOT NULL DEFAULT '',   -- 탐색 방법
  watch        TEXT        NOT NULL DEFAULT '',   -- 볼 것
  why          TEXT        NOT NULL DEFAULT '',   -- AI 후보는 추천한 이유, 사람이 추가한 목표는 겹치는 케이스
  question     TEXT,                   -- 검토 AI 가 되묻는 글
  state        TEXT        NOT NULL CHECK (state IN ('REVIEWING', 'REVIEWED', 'READY')),
  rank         INTEGER     NOT NULL DEFAULT 0,    -- AI 가 추천한 순서
  job_id       BIGINT      REFERENCES perf_ai_job(id) ON DELETE SET NULL,   -- 제안하거나 검토한 AI 일. 검토 결과는 이 번호의 일일 때만 적는다
  created_by   TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_by TEXT,                   -- 추가한 목표를 [확정]한 사람
  confirmed_at TIMESTAMPTZ,
  CHECK ((angle = 'MAP') = (map_key IS NOT NULL)),
  CHECK ((source = 'PERSON') = (text IS NOT NULL)),
  -- 사람이 추가한 목표는 [확정]한 사람이 있어야 실행할 수 있다(결정 2). 서버 코드가 놓쳐도 여기서 막는다
  CHECK ((source = 'AI' AND state = 'READY') OR (source = 'PERSON' AND (state = 'READY') = (confirmed_by IS NOT NULL)))
);
CREATE INDEX ON explore_goal (service_id, rank);

-- 탐색 한 번의 목표마다 한 줄. 목표 글은 시작할 때 옮겨 적는다
CREATE TABLE explore_run_goal (
  id          BIGSERIAL   PRIMARY KEY,
  request_id  BIGINT      NOT NULL REFERENCES authoring_request(id) ON DELETE CASCADE,
  seq         INTEGER     NOT NULL,    -- 실행 순서. 1부터
  goal_id     BIGINT,                  -- explore_goal 번호. 목표를 삭제해도 남게 외래 키를 걸지 않는다
  angle       TEXT        NOT NULL,
  map_key     TEXT,
  title       TEXT        NOT NULL,
  how         TEXT        NOT NULL,
  watch       TEXT        NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING', 'EXPLORING', 'CHECKING', 'DONE', 'SKIPPED')),
  end_reason  TEXT        CHECK (end_reason IN ('AI', 'NO_PROGRESS', 'TIME', 'STOPPED', 'LIMIT', 'NO_PC', 'ERROR')),
  device      TEXT,                    -- 이 목표에 쓴 PC(pc-pc1). 이슈 본문과 결과 화면이 쓴다
  device_held BOOLEAN     NOT NULL DEFAULT false,   -- 지금 할당한 채인가. 실시간 화면은 참일 때만 연다
  started_at  TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  tried       JSONB       NOT NULL DEFAULT '[]',   -- 해 본 것 [{ text, count }]
  not_tried   JSONB       NOT NULL DEFAULT '[]',   -- 못 해 본 것 [{ text, why }]
  questions   JSONB       NOT NULL DEFAULT '[]',   -- 기획 질문 [글]
  map         JSONB,                   -- 맵 점검만 { origin, size, cell, cells } (도메인/탐색적테스트 §7). 이어서 걸으면 이전에 걸은 칸도 든다
  UNIQUE (request_id, seq)
);

-- 결함 의심 하나. 그림은 작성 요청의 스크린샷 폴더에 explore-<목표 순번>-<의심 순번>.png · …-r.png 로 있다
CREATE TABLE explore_finding (
  id           BIGSERIAL   PRIMARY KEY,
  run_goal_id  BIGINT      NOT NULL REFERENCES explore_run_goal(id) ON DELETE CASCADE,
  seq          INTEGER     NOT NULL,   -- 목표 안에서 1부터
  title        TEXT        NOT NULL,
  steps        JSONB       NOT NULL,   -- 재현 절차 [글]
  look         TEXT        NOT NULL,   -- 재현 확인 AI 에게 주는 볼 것
  expected     TEXT        NOT NULL,
  actual       TEXT        NOT NULL,
  basis        TEXT        NOT NULL CHECK (basis IN ('PRD', 'ERROR', 'INCONSISTENT')),
  basis_text   TEXT        NOT NULL,
  tries        INTEGER     NOT NULL,   -- 탐색 중에 해 본 횟수
  hits         INTEGER     NOT NULL,   -- 그 가운데 나온 횟수
  detail       JSONB       NOT NULL DEFAULT '{}',   -- { values, errors, pos, video: { session, at } }
  repro        TEXT        NOT NULL DEFAULT 'WAITING' CHECK (repro IN ('WAITING', 'REPRODUCED', 'NOT_REPRODUCED', 'NOT_CHECKED')),
  repro_detail JSONB       NOT NULL DEFAULT '{}',   -- { seen: [{ text, same }], why, video }
  verdict      TEXT        CHECK (verdict IN ('CONFIRMED', 'NOT_DEFECT', 'ASK')),
  judged_by    TEXT,
  judged_at    TIMESTAMPTZ,
  issue_key    TEXT,                   -- Issue Bunker 이슈 번호. bts_outbox EXPLORE_CREATE 를 보낸 뒤 채운다
  UNIQUE (run_goal_id, seq),
  CHECK (verdict IS NULL OR repro = 'REPRODUCED'),
  CHECK ((verdict IS NULL) = (judged_by IS NULL))
);

-- 작성 요청에 종류 하나. 원본이 없는 맨 처음 요청이다
ALTER TABLE authoring_request DROP CONSTRAINT authoring_request_kind_check;
ALTER TABLE authoring_request ADD CONSTRAINT authoring_request_kind_check CHECK (kind IN ('AUTHOR', 'RERUN', 'MERGE', 'EDIT', 'NOTE', 'PRD_DRAFT', 'BUGFIX', 'EXPLORE'));
ALTER TABLE authoring_request DROP CONSTRAINT authoring_request_source_pair_check;
ALTER TABLE authoring_request ADD CONSTRAINT authoring_request_source_pair_check CHECK ((kind IN ('AUTHOR', 'EDIT', 'NOTE', 'PRD_DRAFT', 'BUGFIX', 'EXPLORE')) = (source_id IS NULL));
-- 대기 중이거나 실행 중인 탐색은 애플리케이션마다 하나다. 두 사람이 같이 눌러도 둘이 생기지 않는다
CREATE UNIQUE INDEX authoring_request_explore_open ON authoring_request (service_id) WHERE kind = 'EXPLORE' AND status IN ('PENDING', 'RUNNING');

-- 성능 AI 일에 종류 둘(목표 후보 제안 · 목표 검토)
ALTER TABLE perf_ai_job DROP CONSTRAINT perf_ai_job_kind_check;
ALTER TABLE perf_ai_job ADD CONSTRAINT perf_ai_job_kind_check
  CHECK (kind IN ('DRAFT_RECORD', 'DRAFT_SWAGGER', 'DRAFT_FILE', 'SUGGEST_LOAD', 'SUGGEST_TARGETS', 'SUGGEST_PAGES', 'SUGGEST_DEVICES', 'ANALYZE_RUN', 'SUGGEST_FLOWS', 'STAB_SUMMARY', 'REPORT_RISK', 'EXPLORE_GOALS', 'EXPLORE_REVIEW'));

-- 보내기 줄에 종류 하나. payload 에 explore_finding 번호(exploreFindingId)를 싣고, 보낸 뒤 그 줄의 issue_key 를 채운다
ALTER TABLE bts_outbox DROP CONSTRAINT bts_outbox_kind_check;
ALTER TABLE bts_outbox ADD CONSTRAINT bts_outbox_kind_check CHECK (kind IN ('CREATE', 'COMMENT', 'TRANSITION', 'ASSIGN', 'FIELD', 'STAB_CREATE', 'EXPLORE_CREATE'));

-- migrate:down

DELETE FROM bts_outbox WHERE kind = 'EXPLORE_CREATE';
ALTER TABLE bts_outbox DROP CONSTRAINT bts_outbox_kind_check;
ALTER TABLE bts_outbox ADD CONSTRAINT bts_outbox_kind_check CHECK (kind IN ('CREATE', 'COMMENT', 'TRANSITION', 'ASSIGN', 'FIELD', 'STAB_CREATE'));

DROP TABLE IF EXISTS explore_finding;
DROP TABLE IF EXISTS explore_run_goal;
DROP TABLE IF EXISTS explore_goal;

DELETE FROM perf_ai_job WHERE kind IN ('EXPLORE_GOALS', 'EXPLORE_REVIEW');
ALTER TABLE perf_ai_job DROP CONSTRAINT perf_ai_job_kind_check;
ALTER TABLE perf_ai_job ADD CONSTRAINT perf_ai_job_kind_check
  CHECK (kind IN ('DRAFT_RECORD', 'DRAFT_SWAGGER', 'DRAFT_FILE', 'SUGGEST_LOAD', 'SUGGEST_TARGETS', 'SUGGEST_PAGES', 'SUGGEST_DEVICES', 'ANALYZE_RUN', 'SUGGEST_FLOWS', 'STAB_SUMMARY', 'REPORT_RISK'));

DELETE FROM authoring_request WHERE kind = 'EXPLORE';
DROP INDEX IF EXISTS authoring_request_explore_open;
ALTER TABLE authoring_request DROP CONSTRAINT authoring_request_source_pair_check;
ALTER TABLE authoring_request ADD CONSTRAINT authoring_request_source_pair_check
  CHECK ((kind IN ('AUTHOR', 'EDIT', 'NOTE', 'PRD_DRAFT', 'BUGFIX')) = (source_id IS NULL));
ALTER TABLE authoring_request DROP CONSTRAINT authoring_request_kind_check;
ALTER TABLE authoring_request ADD CONSTRAINT authoring_request_kind_check
  CHECK (kind IN ('AUTHOR', 'RERUN', 'MERGE', 'EDIT', 'NOTE', 'PRD_DRAFT', 'BUGFIX'));
