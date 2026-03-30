import {
  ensureAgentJwtSecret,
  readAgentJwtSecretFromEnv,
  readAgentJwtSecretFromEnvFile,
  resolveAgentJwtEnvFile,
} from "../config/env.js";
import type { CheckResult } from "./index.js";

export function agentJwtSecretCheck(configPath?: string): CheckResult {
  if (readAgentJwtSecretFromEnv(configPath)) {
    return {
      name: "에이전트 JWT 시크릿",
      status: "pass",
      message: "PAPERCLIP_AGENT_JWT_SECRET 이 환경 변수에 설정되어 있습니다",
    };
  }

  const envPath = resolveAgentJwtEnvFile(configPath);
  const fileSecret = readAgentJwtSecretFromEnvFile(envPath);

  if (fileSecret) {
    return {
      name: "에이전트 JWT 시크릿",
      status: "warn",
      message: `PAPERCLIP_AGENT_JWT_SECRET 이 ${envPath} 에는 있지만 환경 변수로 로드되지 않았습니다`,
      repairHint: `Paperclip 서버를 시작하기 전에 셸에서 ${envPath} 의 값을 불러오세요`,
    };
  }

  return {
    name: "에이전트 JWT 시크릿",
    status: "fail",
    message: `환경 변수와 ${envPath} 모두에 PAPERCLIP_AGENT_JWT_SECRET 이 없습니다`,
    canRepair: true,
    repair: () => {
      ensureAgentJwtSecret(configPath);
    },
    repairHint: `--repair 와 함께 실행해 ${envPath} 에 PAPERCLIP_AGENT_JWT_SECRET 을 생성하세요`,
  };
}
