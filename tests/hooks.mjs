import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

// Node runs TypeScript but resolves neither "@/" of tsconfig.json nor an import without its extension, as the bundler does.
const root = pathToFileURL(`${process.cwd()}/`);

function toFile(specifier, parentURL) {
  if (specifier.startsWith("@/") || specifier.startsWith(".")) {
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : new URL(specifier, parentURL);
    return existsSync(new URL(`${url.href}.ts`)) ? `${url.href}.ts` : specifier;
  }
  // next has no exports map, so its entry points are files.
  return /^next\/\w+$/.test(specifier) ? `${specifier}.js` : specifier;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const resolved = nextResolve(toFile(specifier, context.parentURL), context);
    // Said here, since package.json has no "type" and Node would warn that it had to guess.
    return resolved.url.endsWith(".ts") ? { ...resolved, format: "module-typescript" } : resolved;
  },
});
