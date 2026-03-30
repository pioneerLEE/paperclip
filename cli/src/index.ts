import { Command } from "commander";
import { onboard } from "./commands/onboard.js";
import { doctor } from "./commands/doctor.js";
import { envCommand } from "./commands/env.js";
import { configure } from "./commands/configure.js";
import { addAllowedHostname } from "./commands/allowed-hostname.js";
import { heartbeatRun } from "./commands/heartbeat-run.js";
import { runCommand } from "./commands/run.js";
import { bootstrapCeoInvite } from "./commands/auth-bootstrap-ceo.js";
import { dbBackupCommand } from "./commands/db-backup.js";
import { registerContextCommands } from "./commands/client/context.js";
import { registerCompanyCommands } from "./commands/client/company.js";
import { registerIssueCommands } from "./commands/client/issue.js";
import { registerAgentCommands } from "./commands/client/agent.js";
import { registerApprovalCommands } from "./commands/client/approval.js";
import { registerActivityCommands } from "./commands/client/activity.js";
import { registerDashboardCommands } from "./commands/client/dashboard.js";
import { applyDataDirOverride, type DataDirOptionLike } from "./config/data-dir.js";
import { loadPaperclipEnvFile } from "./config/env.js";
import { registerWorktreeCommands } from "./commands/worktree.js";
import { registerPluginCommands } from "./commands/client/plugin.js";
import { registerClientAuthCommands } from "./commands/client/auth.js";

const program = new Command();
const DATA_DIR_OPTION_HELP =
  "Paperclip 데이터 디렉터리 루트 (~/.paperclip 상태와 분리)";

program
  .name("paperclipai")
  .description("Paperclip CLI — 인스턴스 설정, 진단, 구성을 관리합니다")
  .version("0.2.7");

program.hook("preAction", (_thisCommand, actionCommand) => {
  const options = actionCommand.optsWithGlobals() as DataDirOptionLike;
  const optionNames = new Set(actionCommand.options.map((option) => option.attributeName()));
  applyDataDirOverride(options, {
    hasConfigOption: optionNames.has("config"),
    hasContextOption: optionNames.has("context"),
  });
  loadPaperclipEnvFile(options.config);
});

program
  .command("onboard")
  .description("대화형 최초 설정 마법사")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("-y, --yes", "기본값을 수락합니다 (빠른 시작 + 즉시 실행)", false)
  .option("--run", "설정 저장 후 즉시 Paperclip을 시작합니다", false)
  .action(onboard);

program
  .command("doctor")
  .description("Paperclip 설정 진단 검사를 실행합니다")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("--repair", "문제를 자동으로 복구합니다")
  .alias("--fix")
  .option("-y, --yes", "복구 확인 프롬프트를 건너뜁니다")
  .action(async (opts) => {
    await doctor(opts);
  });

program
  .command("env")
  .description("배포용 환경 변수를 출력합니다")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .action(envCommand);

program
  .command("configure")
  .description("구성 섹션을 업데이트합니다")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("-s, --section <section>", "설정할 섹션 (llm, database, logging, server, storage, secrets)")
  .action(configure);

program
  .command("db:backup")
  .description("현재 설정 기준으로 일회성 데이터베이스 백업을 생성합니다")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("--dir <path>", "백업 출력 디렉터리 (config보다 우선)")
  .option("--retention-days <days>", "정리 시 사용할 보관 기간", (value) => Number(value))
  .option("--filename-prefix <prefix>", "백업 파일명 접두사", "paperclip")
  .option("--json", "백업 메타데이터를 JSON으로 출력")
  .action(async (opts) => {
    await dbBackupCommand(opts);
  });

program
  .command("allowed-hostname")
  .description("인증/private 모드에서 허용할 호스트명을 추가합니다")
  .argument("<host>", "허용할 호스트명 (예: dotta-macbook-pro)")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .action(addAllowedHostname);

program
  .command("run")
  .description("로컬 설정을 부트스트랩(onboard + doctor)하고 Paperclip을 실행합니다")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("-i, --instance <id>", "로컬 인스턴스 ID (기본값: default)")
  .option("--repair", "doctor 실행 중 자동 복구를 시도합니다", true)
  .option("--no-repair", "doctor 자동 복구를 비활성화합니다")
  .action(runCommand);

const heartbeat = program.command("heartbeat").description("하트비트 유틸리티");

heartbeat
  .command("run")
  .description("에이전트 하트비트 1회를 실행하고 라이브 로그를 스트리밍합니다")
  .requiredOption("-a, --agent-id <agentId>", "실행할 에이전트 ID")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("--context <path>", "CLI 컨텍스트 파일 경로")
  .option("--profile <name>", "CLI 컨텍스트 프로필 이름")
  .option("--api-base <url>", "Paperclip 서버 API 기본 URL")
  .option("--api-key <token>", "에이전트 인증 호출용 Bearer 토큰")
  .option(
    "--source <source>",
    "호출 출처 (timer | assignment | on_demand | automation)",
    "on_demand",
  )
  .option("--trigger <trigger>", "트리거 세부 유형 (manual | ping | callback | system)", "manual")
  .option("--timeout-ms <ms>", "포기하기 전까지 기다릴 최대 시간", "0")
  .option("--json", "가능한 경우 원본 JSON을 출력")
  .option("--debug", "어댑터 stdout/stderr JSON 청크를 그대로 표시")
  .action(heartbeatRun);

registerContextCommands(program);
registerCompanyCommands(program);
registerIssueCommands(program);
registerAgentCommands(program);
registerApprovalCommands(program);
registerActivityCommands(program);
registerDashboardCommands(program);
registerWorktreeCommands(program);
registerPluginCommands(program);

const auth = program.command("auth").description("인증 및 부트스트랩 유틸리티");

auth
  .command("bootstrap-ceo")
  .description("첫 인스턴스 관리자용 1회성 부트스트랩 초대 URL을 생성합니다")
  .option("-c, --config <path>", "설정 파일 경로")
  .option("-d, --data-dir <path>", DATA_DIR_OPTION_HELP)
  .option("--force", "이미 관리자가 있어도 새 초대를 생성합니다", false)
  .option("--expires-hours <hours>", "초대 만료 시간(시간 단위)", (value) => Number(value))
  .option("--base-url <url>", "초대 링크 출력에 사용할 공개 기본 URL")
  .action(bootstrapCeoInvite);

registerClientAuthCommands(auth);

program.parseAsync().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
