#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod storage;

#[link(name = "winmm")]
extern "system" {
    fn PlaySoundW(sound: *const u8, module: usize, flags: u32) -> i32;
}
#[tauri::command]
fn chime() -> bool {
    static BELL: &[u8] = include_bytes!("../chime.wav");
    // SND_MEMORY | SND_ASYNC | SND_NODEFAULT. The embedded WAV has static lifetime.
    unsafe { PlaySoundW(BELL.as_ptr(), 0, 0x0007) != 0 }
}
use std::{
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
    time::Duration,
};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, RunEvent, WebviewWindow,
    WebviewWindowBuilder, WindowEvent, Wry,
};
use tauri_plugin_autostart::ManagerExt;

#[derive(Default)]
struct Desktop {
    quitting: AtomicBool,
    pending: Mutex<Option<String>>,
    wake: Mutex<Option<i64>>,
}
struct TrayItems {
    current: MenuItem<Wry>,
    rest: MenuItem<Wry>,
}

fn open(app: &AppHandle, mode: &str) -> tauri::Result<()> {
    let desktop = app.state::<Desktop>();
    *desktop.wake.lock().unwrap() = None;
    let mut pending = desktop.pending.lock().unwrap();
    if pending.is_some() {
        *pending = Some(mode.to_owned());
        return Ok(());
    }
    if let Some(win) = app.get_webview_window("main") {
        return win.emit("desktop", mode);
    }
    *pending = Some(mode.to_owned());
    drop(pending);
    if let Err(e) = WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?.build() {
        *desktop.pending.lock().unwrap() = None;
        return Err(e);
    }
    Ok(())
}

#[tauri::command]
async fn quit(window: WebviewWindow) {
    // Let WebView2 tear down its child windows before the native event loop exits.
    window
        .state::<Desktop>()
        .quitting
        .store(true, Ordering::SeqCst);
    if window.destroy().is_err() {
        window.app_handle().exit(0)
    }
}

#[tauri::command]
fn ready(state: tauri::State<Desktop>) -> String {
    state
        .pending
        .lock()
        .unwrap()
        .take()
        .unwrap_or_else(|| "show".into())
}

#[tauri::command]
async fn park(window: WebviewWindow, wake_at: Option<i64>) -> tauri::Result<()> {
    window.hide()?;
    *window.state::<Desktop>().wake.lock().unwrap() = wake_at;
    // Release WebView2 when idle. A single native clock wakes it at the next deadline.
    window.destroy()
}

#[tauri::command]
fn tray_state(
    items: tauri::State<TrayItems>,
    title: Option<String>,
    can_rest: bool,
) -> tauri::Result<()> {
    let text: String = title
        .unwrap_or_else(|| "Chưa có".into())
        .chars()
        .take(48)
        .collect();
    items
        .current
        .set_text(format!("Việc đang làm: {}", text.replace('&', "&&")))?;
    items.rest.set_enabled(can_rest)
}

#[tauri::command]
fn autostart(app: AppHandle, enabled: bool) -> Result<(), String> {
    if cfg!(debug_assertions) || std::env::var_os("LOCK_IN_TEST_DIR").is_some() {
        return Ok(());
    }
    let manager = app.autolaunch();
    let active = manager.is_enabled().map_err(|e| e.to_string())?;
    if enabled && !active {
        manager.enable().map_err(|e| e.to_string())?;
    }
    if !enabled && active {
        manager.disable().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn present(
    window: WebviewWindow,
    compact: bool,
    top: bool,
    x: Option<i32>,
    y: Option<i32>,
) -> tauri::Result<()> {
    let display = window
        .primary_monitor()?
        .or(window.current_monitor()?)
        .expect("desktop monitor");
    let monitors = window.available_monitors()?;
    let (width, height) = if compact { (346., 416.) } else { (420., 560.) };
    let size_for = |screen: &tauri::Monitor| {
        let area = screen.work_area();
        let scale = screen.scale_factor();
        PhysicalSize::new(
            ((width * scale) as u32).min(area.size.width),
            ((height * scale) as u32).min(area.size.height),
        )
    };
    let mut size = size_for(&display);
    let area = display.work_area();
    let ox = (area.size.width - size.width) as i32;
    let oy = (area.size.height - size.height) as i32;
    let mut position = if compact {
        PhysicalPosition::new(
            area.position.x + (ox - 20).max(0),
            area.position.y + (oy - 20).max(0),
        )
    } else {
        PhysicalPosition::new(area.position.x + ox / 2, area.position.y + oy / 2)
    };
    if let (true, Some(x), Some(y)) = (compact, x, y) {
        for screen in &monitors {
            let rect = screen.work_area();
            let dims = size_for(screen);
            if x >= rect.position.x
                && y >= rect.position.y
                && x <= rect.position.x + (rect.size.width - dims.width) as i32
                && y <= rect.position.y + (rect.size.height - dims.height) as i32
            {
                position = PhysicalPosition::new(x, y);
                size = dims;
                break;
            }
        }
    }
    window.set_always_on_top(compact && top)?;
    window.set_position(position)?;
    window.set_size(size)?;
    window.show()?;
    window.set_focus()
}

fn main() {
    let app = tauri::Builder::default()
        .manage(Desktop::default())
        .plugin(tauri_plugin_single_instance::init(|app, args, _| {
            if !args.iter().any(|s| s == "--auto") {
                let _ = open(app, "show");
            }
        }))
        .plugin(
            tauri_plugin_autostart::Builder::new()
                .app_name("Lock In")
                .arg("--auto")
                .build(),
        )
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            ready,
            quit,
            park,
            present,
            autostart,
            tray_state,
            chime,
            storage::read_data,
            storage::write_data
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.emit("desktop", "hide");
            }
        })
        .setup(|app| {
            let item = |id, name| MenuItem::with_id(app, id, name, true, None::<&str>);
            let show = item("show", "Mở Lock In")?;
            let current = item("current", "Việc đang làm: Chưa có")?;
            current.set_enabled(false)?;
            let rest = item("rest", "Tối nay nghỉ")?;
            let settings = item("settings", "Cài đặt")?;
            let quit = item("quit", "Thoát")?;
            let line = PredefinedMenuItem::separator(app)?;
            let line2 = PredefinedMenuItem::separator(app)?;
            let menu = Menu::with_items(
                app,
                &[&show, &current, &line, &rest, &settings, &line2, &quit],
            )?;
            app.manage(TrayItems { current, rest });
            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Lock In")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "quit" => {
                        if let Some(w) = app
                            .get_webview_window("main")
                            .filter(|w| w.is_visible().unwrap_or(false))
                        {
                            if w.emit("desktop", "quit").is_err() {
                                app.exit(0)
                            }
                        } else {
                            app.exit(0)
                        }
                    }
                    id => {
                        let _ = open(app, id);
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let _ = open(tray.app_handle(), "show");
                    }
                })
                .build(app)?;
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(Duration::from_secs(1));
                let state = handle.state::<Desktop>();
                let mut wake = state.wake.lock().unwrap();
                if wake.is_some_and(|at| at <= chrono::Utc::now().timestamp_millis()) {
                    *wake = None;
                    drop(wake);
                    let h = handle.clone();
                    let _ = handle.run_on_main_thread(move || {
                        let _ = open(&h, "auto");
                    });
                }
            });
            let auto = std::env::args().any(|s| s == "--auto");
            open(app.handle(), if auto { "auto" } else { "show" })?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Lock In");
    app.run(|app, event| {
        if let RunEvent::ExitRequested {
            api, code: None, ..
        } = event
        {
            if !app.state::<Desktop>().quitting.load(Ordering::SeqCst) {
                api.prevent_exit();
            }
        }
    });
}
