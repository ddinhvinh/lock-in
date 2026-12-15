// Let npm use the portable Windows toolchain here or the system toolchain elsewhere.
import { existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";

const home = resolve("../.build");
const env = process.env;
const cargo = join(home, "cargo");
const vc = join(home, "VS/Contents/VC/Tools/MSVC/14.44.35207");
const sdk = join(home, "SDK/c");
const kit = "10.0.26100.0";
if (
  process.platform === "win32" &&
  existsSync(join(cargo, "bin/cargo.exe")) &&
  existsSync(join(vc, "lib/x64/msvcrt.lib"))
) {
  env.CARGO_HOME = cargo;
  env.RUSTUP_HOME = join(home, "rust");
  env.TMP = env.TEMP = join(home, "tmp");
  env.LIB = [
    join(vc, "lib/x64"),
    join(sdk, "um/x64"),
    join(sdk, "ucrt/x64"),
  ].join(";");
  env.INCLUDE = [
    join(vc, "include"),
    ...["shared", "um", "ucrt", "winrt"].map((dir) =>
      join(sdk, "Include", kit, dir),
    ),
  ].join(";");
  env.PATH = [
    join(vc, "bin/Hostx64/x64"),
    join(sdk, "bin", kit, "x64"),
    join(cargo, "bin"),
    env.PATH,
  ].join(";");
  env.VSCMD_ARG_TGT_ARCH = "x64";
  env.VCINSTALLDIR = join(home, "VS/Contents/VC/");
}
const result = spawnSync(
  process.execPath,
  [resolve("node_modules/@tauri-apps/cli/tauri.js"), ...process.argv.slice(2)],
  { stdio: "inherit", env },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
