import fs from "node:fs";
import type { PaperclipConfig } from "../config/schema.js";
import type { CheckResult } from "./index.js";
import { resolveRuntimeLikePath } from "./path-resolver.js";

export function storageCheck(config: PaperclipConfig, configPath?: string): CheckResult {
  if (config.storage.provider === "local_disk") {
    const baseDir = resolveRuntimeLikePath(config.storage.localDisk.baseDir, configPath);
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }

    try {
      fs.accessSync(baseDir, fs.constants.W_OK);
      return {
        name: "스토리지",
        status: "pass",
        message: `로컬 디스크 스토리지에 쓰기 가능합니다: ${baseDir}`,
      };
    } catch {
      return {
        name: "스토리지",
        status: "fail",
        message: `로컬 스토리지 디렉터리에 쓸 수 없습니다: ${baseDir}`,
        canRepair: false,
        repairHint: "storage.localDisk.baseDir 의 파일 권한을 확인하세요",
      };
    }
  }

  const bucket = config.storage.s3.bucket.trim();
  const region = config.storage.s3.region.trim();
  if (!bucket || !region) {
    return {
      name: "스토리지",
      status: "fail",
      message: "S3 스토리지는 비어 있지 않은 bucket 과 region 이 필요합니다",
      canRepair: false,
      repairHint: "`paperclipai configure --section storage` 를 실행하세요",
    };
  }

  return {
    name: "스토리지",
    status: "warn",
    message: `S3 스토리지가 설정되었습니다 (bucket=${bucket}, region=${region}). doctor 에서는 연결 가능성 검사를 건너뜁니다.`,
    canRepair: false,
    repairHint: "배포 환경에서 자격 증명과 엔드포인트를 확인하세요",
  };
}
