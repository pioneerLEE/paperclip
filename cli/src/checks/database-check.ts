import fs from "node:fs";
import type { PaperclipConfig } from "../config/schema.js";
import type { CheckResult } from "./index.js";
import { resolveRuntimeLikePath } from "./path-resolver.js";

export async function databaseCheck(config: PaperclipConfig, configPath?: string): Promise<CheckResult> {
  if (config.database.mode === "postgres") {
    if (!config.database.connectionString) {
      return {
        name: "데이터베이스",
        status: "fail",
        message: "PostgreSQL 모드가 선택되었지만 연결 문자열이 설정되지 않았습니다",
        canRepair: false,
        repairHint: "`paperclipai configure --section database` 를 실행하세요",
      };
    }

    try {
      const { createDb } = await import("@paperclipai/db");
      const db = createDb(config.database.connectionString);
      await db.execute("SELECT 1");
      return {
        name: "데이터베이스",
        status: "pass",
        message: "PostgreSQL 연결에 성공했습니다",
      };
    } catch (err) {
      return {
        name: "데이터베이스",
        status: "fail",
        message: `PostgreSQL 에 연결할 수 없습니다: ${err instanceof Error ? err.message : String(err)}`,
        canRepair: false,
        repairHint: "연결 문자열을 확인하고 PostgreSQL 이 실행 중인지 점검하세요",
      };
    }
  }

  if (config.database.mode === "embedded-postgres") {
    const dataDir = resolveRuntimeLikePath(config.database.embeddedPostgresDataDir, configPath);
    const reportedPath = dataDir;
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(reportedPath, { recursive: true });
    }

    return {
      name: "데이터베이스",
      status: "pass",
      message: `내장 PostgreSQL 이 ${dataDir} 에 설정되어 있습니다 (포트 ${config.database.embeddedPostgresPort})`,
    };
  }

  return {
    name: "데이터베이스",
    status: "fail",
    message: `알 수 없는 데이터베이스 모드입니다: ${String(config.database.mode)}`,
    canRepair: false,
    repairHint: "`paperclipai configure --section database` 를 실행하세요",
  };
}
