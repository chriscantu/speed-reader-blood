import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { BLOOD_COMMIT, assembleWorkspace, downloadUiSource } from "../../scripts/setup-blood-ui";
import { installWindow } from "../../scripts/build-blood-app";

let root: string;

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const read = (path: string): string => readFileSync(join(root, path), "utf-8");

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "blood-ui-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("assembleWorkspace", () => {
  const assemble = (): void => assembleWorkspace(join(root, "ui-source"), join(root, "app"), join(root, "workspace"));

  beforeEach(() => {
    write("ui-source/pkg/ui/package.blood", "ui package");
    write("app/package.blood", "app package");
    write("app/main.blood", "first version");
  });

  test("puts the UI library and the app side by side", () => {
    assemble();

    expect(read("workspace/pkg/ui/package.blood")).toBe("ui package");
    expect(read("workspace/apps/speedreader/main.blood")).toBe("first version");
    expect(read("workspace/workspace.blood")).toBe('Workspace { members: ["pkg/**", "apps/*"] }\n');
  });

  test("picks up changed app files and drops deleted ones", () => {
    write("app/old.blood", "old");
    assemble();
    rmSync(join(root, "app/old.blood"));
    write("app/main.blood", "second version");

    assemble();

    expect(read("workspace/apps/speedreader/main.blood")).toBe("second version");
    expect(existsSync(join(root, "workspace/apps/speedreader/old.blood"))).toBe(false);
  });
});

describe("downloadUiSource", () => {
  function gitAt(commit: string): { calls: string[]; git: (args: string[]) => string } {
    const calls: string[] = [];
    return { calls, git: (args) => { calls.push(args.includes("clone") ? "clone" : "rev-parse"); return commit; } };
  }

  test("downloads the library once, then only checks its version", () => {
    const { calls, git } = gitAt(BLOOD_COMMIT);

    downloadUiSource(join(root, "source"), git);
    write("source/README.md", "downloaded");
    downloadUiSource(join(root, "source"), git);

    expect(calls).toEqual(["clone", "rev-parse", "rev-parse"]);
  });

  test("refuses a version that isn't the pinned one, and says how to fix it", () => {
    const { git } = gitAt("another-commit");

    expect(() => downloadUiSource(join(root, "source"), git)).toThrow("Delete it and run this again");
  });
});

describe("installWindow", () => {
  beforeEach(() => write("Test.app/Contents/MacOS/SpeedReader", "swift window"));

  test("replaces the app's main program", () => {
    write("window", "blood window");

    installWindow(join(root, "Test.app"), join(root, "window"));

    expect(read("Test.app/Contents/MacOS/SpeedReader")).toBe("blood window");
  });

  test("says how to build the window when it's missing", () => {
    expect(() => installWindow(join(root, "Test.app"), join(root, "window")))
      .toThrow('Run "make build-blood-window" first');
    expect(read("Test.app/Contents/MacOS/SpeedReader")).toBe("swift window");
  });
});
