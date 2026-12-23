import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
export default async function setup() {
  const child = spawn(
    process.execPath,
    [
      createRequire(process.cwd() + "/package.json").resolve(
        "next/dist/bin/next",
      ),
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3422",
    ],
    {
      stdio: "inherit",
      windowsHide: true,
      env: { ...process.env, SUNSET_TEST: "1", SUNSET_RUN: String(Date.now()) },
    },
  );
  const close = () => {
    child.kill();
  };
  try {
    for (let attempt = 0; attempt < 100; attempt++) {
      await delay(200);
      if (child.exitCode !== null)
        throw Error("Preview server failed to start");
      const ready = await fetch("http://127.0.0.1:3422").catch(() => null);
      if (ready?.ok) {
        await ready.text();
        return close;
      }
    }
    throw Error("Preview server timed out");
  } catch (error) {
    close();
    throw error;
  }
}
