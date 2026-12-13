import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = resolve(fileURLToPath(import.meta.url), "../..");

const { values } = parseArgs({
  options: {
    host: { type: "string" },
    url: { type: "string" },
    check: { type: "boolean" },
  },
});

// An argument wins over either environment variable.
const fromArgs = values.host || values.url;
const host = fromArgs ? values.host : process.env.FLUENTCMS_HOST_DIR;
const url = fromArgs ? values.url : process.env.FLUENTCMS_URL;

if (!host && !url) {
  console.error(
    "Name the FluentCMS host: --host <project folder> (or FLUENTCMS_HOST_DIR), or --url <origin> (or FLUENTCMS_URL) with a management key in FLUENTCMS_TOKEN.",
  );
  process.exit(1);
}

// Without a host project there is no tool manifest, so run the tool of the client's version.
const { dependencies } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const tool = host
  ? ["fluentcms"]
  : ["tool", "execute", `FluentCMS.Cli@${dependencies["@fluentcms/client"]}`, "--yes", "--"];

const args = [...tool, "generate", "typescript", "--output", resolve(root, "cms")];
if (url) args.push("--url", url);
if (values.check) args.push("--check");

const result = spawnSync("dotnet", args, { cwd: host ? resolve(host) : root, stdio: "inherit" });
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
