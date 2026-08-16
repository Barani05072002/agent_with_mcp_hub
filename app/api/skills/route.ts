import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

const PROTOCOL_VERSION = "2024-11-05";

// Skills live in the project's `skills/` folder (same SKILL.md format Claude
// itself uses). Extend this list as more skill folders are installed.
const ENABLED_SKILLS = ["docx", "pdf", "pptx"];

const SKILLS_ROOT = path.join(process.cwd(), "skills");
const MAX_FILE_BYTES = 200_000;

const TOOLS = [
  {
    name: "list_skills",
    description:
      "List available Skills — expert, step-by-step guides for specific file-format tasks (Word docs, PDFs, slide decks). " +
      "Call this first, then call read_skill for any skill whose description matches what the user asked for.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "read_skill",
    description:
      "Read a file from a Skill's folder. Defaults to the skill's SKILL.md instructions. " +
      "Pass `file` (e.g. \"reference.md\", \"scripts\", \"scripts/thumbnail.py\") to read a specific doc, list a subfolder, or view a script before running it with execute_command.",
    inputSchema: {
      type: "object",
      properties: {
        skill: { type: "string", description: "Skill name, e.g. \"pdf\"" },
        file: {
          type: "string",
          description: "Path relative to the skill's folder. Defaults to SKILL.md.",
        },
      },
      required: ["skill"],
    },
  },
];

function parseFrontmatter(raw: string): { name?: string; description?: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const result: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    }
    result[m[1]] = value;
  }
  return result;
}

async function listSkills(): Promise<string> {
  const entries = [];
  for (const name of ENABLED_SKILLS) {
    const skillMdPath = path.join(SKILLS_ROOT, name, "SKILL.md");
    try {
      const raw = await fs.readFile(skillMdPath, "utf8");
      const { description } = parseFrontmatter(raw);
      entries.push(
        `- **${name}** (path: ${path.join(SKILLS_ROOT, name)}): ${description ?? "(no description)"}`,
      );
    } catch {
      // Skill folder missing/misconfigured — skip it rather than failing the whole list.
    }
  }
  if (entries.length === 0) return "No skills are currently installed.";
  return entries.join("\n\n");
}

async function readSkill(skill: string, file: string): Promise<string> {
  if (!ENABLED_SKILLS.includes(skill)) {
    throw new Error(
      `Unknown skill "${skill}". Available: ${ENABLED_SKILLS.join(", ")}`,
    );
  }
  const skillDir = path.join(SKILLS_ROOT, skill);
  const target = path.resolve(skillDir, file);
  if (target !== skillDir && !target.startsWith(skillDir + path.sep)) {
    throw new Error("file must stay inside the skill's folder");
  }

  const stat = await fs.stat(target).catch(() => null);
  if (!stat) throw new Error(`Not found: ${file}`);

  if (stat.isDirectory()) {
    const items = await fs.readdir(target, { withFileTypes: true });
    return items
      .map((i) => `${i.isDirectory() ? "[dir] " : "      "}${i.name}`)
      .join("\n");
  }

  if (stat.size > MAX_FILE_BYTES) {
    throw new Error(
      `${file} is ${stat.size} bytes, over the ${MAX_FILE_BYTES}-byte read limit. Use execute_command to process it instead of reading it whole.`,
    );
  }

  return `Path: ${target}\n\n${await fs.readFile(target, "utf8")}`;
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
        serverInfo: { name: "skills", version: "1.0.0" },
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
        if (toolName === "list_skills") {
          text = await listSkills();
        } else if (toolName === "read_skill") {
          if (!args.skill) throw new Error("skill is required");
          text = await readSkill(String(args.skill), String(args.file ?? "SKILL.md"));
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
