import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const nextCommand = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));

for (const mode of ["main", "seller"]) {
  const result = spawnSync(process.execPath, [nextCommand, "build"], {
    stdio: "inherit",
    shell: false,
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_PUBLIC_PANEL_MODE: mode,
      CAPACITOR_BUILD: "",
    },
  });

  if (result.error) {
    console.error(`Unable to start the ${mode} build:`, result.error);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
