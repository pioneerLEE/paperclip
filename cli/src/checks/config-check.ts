import { readConfig, configExists, resolveConfigPath } from "../config/store.js";
import type { CheckResult } from "./index.js";

export function configCheck(configPath?: string): CheckResult {
  const filePath = resolveConfigPath(configPath);

  if (!configExists(configPath)) {
    return {
      name: "설정 파일",
      status: "fail",
      message: `${filePath} 에 설정 파일이 없습니다`,
      canRepair: false,
      repairHint: "`paperclipai onboard` 를 실행해 생성하세요",
    };
  }

  try {
    readConfig(configPath);
    return {
      name: "설정 파일",
      status: "pass",
      message: `${filePath} 의 설정이 유효합니다`,
    };
  } catch (err) {
    return {
      name: "설정 파일",
      status: "fail",
      message: `설정이 올바르지 않습니다: ${err instanceof Error ? err.message : String(err)}`,
      canRepair: false,
      repairHint: "`paperclipai configure --section database` 를 실행하거나 `paperclipai onboard` 로 다시 생성하세요",
    };
  }
}
