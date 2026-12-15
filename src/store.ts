import { invoke } from "@tauri-apps/api/core";
import { defaults, schema, type Data } from "./model";

function parse(raw: string | null): Data | null {
  if (!raw) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    obj &&
    typeof obj === "object" &&
    "version" in obj &&
    typeof obj.version === "number" &&
    obj.version > 1
  )
    throw Error(
      "Dữ liệu thuộc phiên bản Lock In mới hơn. Hãy cập nhật ứng dụng.",
    );
  const result = schema.safeParse(obj);
  return result.success ? result.data : null;
}
export async function load() {
  const raw = await invoke<string | null>("read_data", { backup: false });
  const current = parse(raw);
  if (current) return { data: current, notice: "" };
  const bak = await invoke<string | null>("read_data", { backup: true });
  const recovered = parse(bak);
  if (!recovered && (raw !== null || bak !== null))
    throw Error(
      "Không đọc được dữ liệu và bản sao lưu. Các tệp trong %APPDATA%\\LockIn vẫn được giữ nguyên.",
    );
  const data = recovered ?? defaults();
  await save(data, true);
  return {
    data,
    notice: recovered ? "Đã khôi phục dữ liệu từ bản sao lưu." : "",
  };
}
// Serialize writes so a slow earlier save cannot overwrite the latest one.
let pending = Promise.resolve();
export function save(data: Data, repair = false) {
  const content = JSON.stringify(schema.parse(data), null, 2);
  pending = pending
    .catch(() => {})
    .then(() => invoke<void>("write_data", { content, repair }));
  return pending;
}
