-- fun QA 를 게임 빌드의 QA 리포트 · Grafana 에 넣는 칸 (docs/spec/공통/4-데이터모델.md 「fun QA 를 리포트에 넣는 칸」 · 도메인/리포팅 §3.17 결정 20 · 도메인/게임 결정 43)

-- migrate:up

-- fun QA 가 잰 게임 빌드와 그 빌드가 올라간 대상 서버 줄. 서버가 그 작성에 게임 빌드를 처음 내줄 때 같이 적는다
ALTER TABLE authoring_request ADD COLUMN build_no  TEXT;
ALTER TABLE authoring_request ADD COLUMN build_env TEXT;
ALTER TABLE authoring_request ADD CONSTRAINT authoring_request_build_check CHECK ((build_no IS NULL) = (build_env IS NULL));
-- Grafana 가 fun QA 를 가르는 칸. params 는 대시보드 계정에 안 연다(비밀값). 키가 없는 행도 false 다
ALTER TABLE authoring_request ADD COLUMN fun_qa BOOLEAN NOT NULL GENERATED ALWAYS AS (COALESCE(params->>'funQa' = 'true', false)) STORED;
-- 이 버전이 담은 fun QA 작성 번호(끝난 차례)
ALTER TABLE qa_report ADD COLUMN funqa_ids BIGINT[] NOT NULL DEFAULT '{}';
GRANT SELECT (fun_qa) ON authoring_request TO grafana_ro;

-- migrate:down

REVOKE SELECT (fun_qa) ON authoring_request FROM grafana_ro;
ALTER TABLE qa_report DROP COLUMN IF EXISTS funqa_ids;
ALTER TABLE authoring_request DROP COLUMN IF EXISTS fun_qa;
ALTER TABLE authoring_request DROP CONSTRAINT IF EXISTS authoring_request_build_check;
ALTER TABLE authoring_request DROP COLUMN IF EXISTS build_env;
ALTER TABLE authoring_request DROP COLUMN IF EXISTS build_no;
