import { exec } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest, NextResponse } from "next/server";

const execAsync = promisify(exec);

// Must be Node.js runtime — child_process is unavailable on the Edge runtime.
export const maxDuration = 60;

const PROTOCOL_VERSION = "2024-11-05";

// Commands run here by default so script output (new .docx/.pdf/.pptx files,
// etc.) lands where the user can find it — same directory the `filesystem`
// MCP server exposes.
const WORKDIR = path.join(os.homedir(), "Documents");

const TOOLS = [
  {
    name: "execute_command",
    description:
      "Run a shell command (python, node, pandoc, qpdf, unzip/zip, etc.) on this machine. " +
      `Runs with working directory "${WORKDIR}" unless a "cwd" (relative to it) is given. ` +
      "Use this to run Skill scripts (e.g. `python \"<absolute path from read_skill>/scripts/thumbnail.py\" deck.pptx`) " +
      "and any Python/Node packages the skill's SKILL.md tells you to use. Output files should be written under the working directory.",
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string", description: "The shell command to run" },
        cwd: {
          type: "string",
          description: `Working directory relative to ${WORKDIR}. Defaults to ${WORKDIR} itself.`,
        },
        timeoutMs: {
          type: "number",
          description: "Max time to allow the command to run, in ms (default 50000, max 55000).",
        },
      },
      required: ["command"],
    },
  },
];

async function runCommand(
  command: string,
  cwdArg: string | undefined,
  timeoutMsArg: number | undefined,
): Promise<string> {
  let cwd = WORKDIR;
  if (cwdArg) {
    const resolved = path.resolve(WORKDIR, cwdArg);
    if (resolved !== WORKDIR && !resolved.startsWith(WORKDIR + path.sep)) {
      throw new Error("cwd must stay inside the working directory");
    }
    cwd = resolved;
  }
  await fs.mkdir(cwd, { recursive: true });

  const timeout = Math.min(timeoutMsArg ?? 50_000, 55_000);

  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd,
      timeout,
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true,
    });
    const parts = [];
    if (stdout) parts.push(`stdout:\n${stdout}`);
    if (stderr) parts.push(`stderr:\n${stderr}`);
    return parts.length ? parts.join("\n\n") : "(command produced no output)";
  } catch (error: any) {
    const stdout = error?.stdout ?? "";
    const stderr = error?.stderr ?? "";
    throw new Error(
      `Command failed (exit code ${error?.code ?? "unknown"}):\n` +
        (stdout ? `stdout:\n${stdout}\n` : "") +
        (stderr ? `stderr:\n${stderr}\n` : "") +
        (stdout || stderr ? "" : (error?.message ?? String(error))),
    );
  }
}

function ok(id: string | number, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id, result });
}

function err(id: string | number | null, code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id, error: { code, message } });
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return err(null, -32700, "Parse error");
  }

  const { id, method, params } = body;

  switch (method) {
    case "initialize":
      return ok(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "code-exec", version: "1.0.0" },
      });

    case "ping":
      return ok(id, {});

    case "tools/list":
      return ok(id, { tools: TOOLS });

    case "tools/call": {
      const toolName: string = params?.name;
      const args: any = params?.arguments ?? {};
      try {
        let text: string;
        if (toolName === "execute_command") {
          if (!args.command) throw new Error("command is required");
          text = await runCommand(String(args.command), args.cwd, args.timeoutMs);
        } else {
          throw new Error(`Unknown tool: ${toolName}`);
        }
        return ok(id, { content: [{ type: "text", text }], isError: false });
      } catch (e: any) {
        return ok(id, {
          content: [{ type: "text", text: `Error: ${e.message}` }],
          isError: true,
        });
      }
    }

    default:
      if (!id) return new NextResponse(null, { status: 204 });
      return err(id, -32601, `Method not found: ${method}`);
  }
}

export async function GET() {
  return new NextResponse(null, { status: 405, statusText: "Use POST for MCP requests" });
}
