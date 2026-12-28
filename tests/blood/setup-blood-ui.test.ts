import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { assembleWorkspace } from "../../scripts/setup-blood-ui";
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
