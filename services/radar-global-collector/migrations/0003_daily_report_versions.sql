ALTER TABLE daily_reports ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS daily_report_versions(
 report_date TEXT NOT NULL,
 version INTEGER NOT NULL,
 generated_at TEXT NOT NULL,
 overall_status TEXT NOT NULL CHECK(overall_status IN('current','delayed','unavailable')),
 report_json TEXT NOT NULL,
 PRIMARY KEY(report_date,version)
);
CREATE INDEX IF NOT EXISTS idx_daily_report_versions_generated
 ON daily_report_versions(report_date,generated_at DESC);
CREATE TRIGGER IF NOT EXISTS daily_reports_version_on_insert
AFTER INSERT ON daily_reports
BEGIN
 INSERT INTO daily_report_versions(report_date,version,generated_at,overall_status,report_json)
 VALUES(NEW.report_date,NEW.version,NEW.generated_at,NEW.overall_status,NEW.report_json);
END;
CREATE TRIGGER IF NOT EXISTS daily_reports_version_on_revision
AFTER UPDATE ON daily_reports
WHEN OLD.report_json<>NEW.report_json
BEGIN
 INSERT INTO daily_report_versions(report_date,version,generated_at,overall_status,report_json)
 VALUES(NEW.report_date,NEW.version,NEW.generated_at,NEW.overall_status,NEW.report_json);
END;
