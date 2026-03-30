import type { PaperclipConfig } from "../config/schema.js";
import type { CheckResult } from "./index.js";

function isLoopbackHost(host: string) {
  const normalized = host.trim().toLowerCase();
  return normalized === "127.0.0.1" || normalized === "localhost" || normalized === "::1";
}

export function deploymentAuthCheck(config: PaperclipConfig): CheckResult {
  const mode = config.server.deploymentMode;
  const exposure = config.server.exposure;
  const auth = config.auth;

  if (mode === "local_trusted") {
    if (!isLoopbackHost(config.server.host)) {
      return {
        name: "배포/인증 모드",
        status: "fail",
        message: `local_trusted 모드는 루프백 호스트 바인딩이 필요합니다 (${config.server.host} 발견)`,
        canRepair: false,
        repairHint: "`paperclipai configure --section server` 를 실행하고 host 를 127.0.0.1 로 설정하세요",
      };
    }
    return {
      name: "배포/인증 모드",
      status: "pass",
      message: "local_trusted 모드가 루프백 전용 접근으로 설정되어 있습니다",
    };
  }

  const secret =
    process.env.BETTER_AUTH_SECRET?.trim() ??
    process.env.PAPERCLIP_AGENT_JWT_SECRET?.trim();
  if (!secret) {
    return {
      name: "배포/인증 모드",
      status: "fail",
      message: "authenticated 모드에서는 BETTER_AUTH_SECRET (또는 PAPERCLIP_AGENT_JWT_SECRET) 이 필요합니다",
      canRepair: false,
      repairHint: "Paperclip 시작 전에 BETTER_AUTH_SECRET 을 설정하세요",
    };
  }

  if (auth.baseUrlMode === "explicit" && !auth.publicBaseUrl) {
    return {
      name: "배포/인증 모드",
      status: "fail",
      message: "auth.baseUrlMode=explicit 인 경우 auth.publicBaseUrl 이 필요합니다",
      canRepair: false,
      repairHint: "`paperclipai configure --section server` 를 실행하고 기본 URL 을 입력하세요",
    };
  }

  if (exposure === "public") {
    if (auth.baseUrlMode !== "explicit" || !auth.publicBaseUrl) {
        return {
          name: "배포/인증 모드",
          status: "fail",
          message: "authenticated/public 모드는 명시적인 auth.publicBaseUrl 이 필요합니다",
          canRepair: false,
          repairHint: "`paperclipai configure --section server` 를 실행하고 공개 노출을 선택하세요",
        };
      }
    try {
      const url = new URL(auth.publicBaseUrl);
      if (url.protocol !== "https:") {
        return {
          name: "배포/인증 모드",
          status: "warn",
          message: "공개 노출에서는 https:// auth.publicBaseUrl 사용을 권장합니다",
          canRepair: false,
          repairHint: "운영 환경에서는 안전한 세션 쿠키를 위해 HTTPS 를 사용하세요",
        };
      }
    } catch {
      return {
        name: "배포/인증 모드",
        status: "fail",
        message: "auth.publicBaseUrl 이 올바른 URL 이 아닙니다",
        canRepair: false,
        repairHint: "`paperclipai configure --section server` 를 실행하고 올바른 URL 을 입력하세요",
      };
    }
  }

  return {
    name: "배포/인증 모드",
    status: "pass",
    message: `모드 ${mode}/${exposure}, 인증 URL 모드 ${auth.baseUrlMode}`,
  };
}
