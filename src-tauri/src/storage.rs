use std::{
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};

fn folder() -> Result<PathBuf, String> {
    if let Some(path) = std::env::var_os("LOCK_IN_TEST_DIR") {
        return Ok(path.into());
    }
    let root = std::env::var_os("APPDATA").ok_or("Không tìm thấy thư mục dữ liệu.")?;
    Ok(PathBuf::from(root).join(if cfg!(debug_assertions) {
        "LockIn-dev"
    } else {
        "LockIn"
    }))
}

fn read(file: &Path) -> Result<Option<String>, String> {
    match fs::read(file) {
        Ok(data) => Ok(Some(String::from_utf8_lossy(&data).into_owned())),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub fn read_data(backup: bool) -> Result<Option<String>, String> {
    read(&folder()?.join(if backup { "data.json.bak" } else { "data.json" }))
}

fn replace(path: &Path, data: &[u8]) -> io::Result<()> {
    let tmp = path.with_file_name(format!(
        "{}.tmp",
        path.file_name().unwrap().to_string_lossy()
    ));
    let mut file = fs::File::create(&tmp)?;
    file.write_all(data)?;
    file.sync_all()?;
    drop(file);
    fs::rename(tmp, path)
}

fn commit(dir: &Path, content: &str, repair: bool) -> io::Result<()> {
    fs::create_dir_all(dir)?;
    let file = dir.join("data.json");
    let backup = dir.join("data.json.bak");
    if file.try_exists()? {
        let old = fs::read(&file)?;
        if !repair && old == content.as_bytes() && backup.try_exists()? {
            return Ok(());
        }
        if repair {
            replace(
                &dir.join(format!(
                    "data.{}.corrupt",
                    chrono::Utc::now().timestamp_millis()
                )),
                &old,
            )?;
        } else {
            replace(&backup, &old)?;
        }
    } else if !backup.try_exists()? {
        replace(&backup, content.as_bytes())?;
    }
    replace(&file, content.as_bytes())
}

#[tauri::command]
pub fn write_data(content: String, repair: bool) -> Result<(), String> {
    serde_json::from_str::<serde_json::Value>(&content).map_err(|e| e.to_string())?;
    commit(&folder()?, &content, repair).map_err(|e| e.to_string())
}
