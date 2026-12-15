import { it, expect, vi, beforeEach } from "vitest";
import { load, save } from "../src/store";
import { defaults } from "../src/model";

const files = vi.hoisted(() => ({
  current: null as string | null,
  backup: null as string | null,
  writes: 0,
}));
vi.mock("@tauri-apps/api/core", () => ({
  invoke: async (
    command: string,
    args: { backup: boolean; repair: boolean; content: string },
  ) => {
    if (command === "read_data")
      return args.backup ? files.backup : files.current;
    if (command === "write_data") {
      files.writes++;
      if (!args.repair) files.backup = files.current;
      files.current = args.content;
    }
  },
}));
beforeEach(() => {
  files.current = null;
  files.backup = null;
  files.writes = 0;
});
it("creates defaults when there are no files", async () => {
  const { data } = await load();
  expect(data).toEqual(defaults());
  expect(files.writes).toBe(1);
});
it.each(["{broken", "{}", null])(
  "repairs from a good backup if current is %s",
  async (current) => {
    files.current = current;
    files.backup = JSON.stringify(defaults());
    const previous = files.backup;
    const { data, notice } = await load();
    expect(data).toEqual(defaults());
    expect(notice).toContain("khôi phục");
    expect(files.backup).toBe(previous);
    expect(files.writes).toBe(1);
  },
);
it("protects both corrupted files and unsupported future formats", async () => {
  files.current = "bad";
  files.backup = "also bad";
  await expect(load()).rejects.toThrow();
  files.current = '{"version":99}';
  files.backup = JSON.stringify(defaults());
  await expect(load()).rejects.toThrow();
  expect(files.writes).toBe(0);
});
it("saves immutable snapshots in order", async () => {
  const d = defaults();
  const a = save(d);
  d.settings.autostart = false;
  const b = save(d);
  await Promise.all([a, b]);
  expect(JSON.parse(files.current!).settings.autostart).toBe(false);
  expect(JSON.parse(files.backup!).settings.autostart).toBe(true);
});
