//! Plays a skwd-paper style transition over the whole screen when a wallpaper is applied.
//!
//! Windows gives no hook into the desktop's own drawing, so the screen is captured before and
//! after the change. A topmost, click-through overlay holds the old frame while the wallpaper
//! changes underneath it, then the shader morphs to the captured new frame. The overlay starts
//! and ends fully transparent, so the switch in and out of it is invisible.

use crate::capture::{self, Frame};
use crate::logger::{app_info, app_warn};
use crate::{wallpaper, wallpaper_engine};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Listener, Manager, WebviewWindow};

pub const OVERLAY_LABEL: &str = "transition";

const FRAME_MAX_WIDTH: i32 = 3840;
const FRAME_QUALITY: u8 = 92;
const PROBE_WIDTH: i32 = 96;
/// Mean luma change (0-255) that counts as the new wallpaper having landed
const CHANGE_THRESHOLD: f32 = 1.5;
const HIDE_SETTLE: Duration = Duration::from_millis(180);
const READY_TIMEOUT: Duration = Duration::from_millis(2500);
const PROBE_INTERVAL: Duration = Duration::from_millis(90);
const IMAGE_WAIT: Duration = Duration::from_millis(1500);
const IMAGE_SETTLE: Duration = Duration::from_millis(150);
/// Wallpaper Engine loads, then fades its scene in
const ENGINE_WAIT: Duration = Duration::from_millis(7000);
const ENGINE_SETTLE: Duration = Duration::from_millis(600);
const FINISH_GRACE: Duration = Duration::from_millis(4000);

static RUNNING: AtomicBool = AtomicBool::new(false);

pub enum Target {
    Image { path: String, engine: Option<PathBuf> },
    Engine { install: PathBuf, project: String },
}

impl Target {
    pub fn apply(&self) -> Result<(), String> {
        match self {
            Target::Image { path, engine } => {
                wallpaper::set_wallpaper(path)?;
                if let Some(install) = engine {
                    wallpaper_engine::close_wallpapers(install);
                }
                Ok(())
            }
            Target::Engine { install, project } => wallpaper_engine::apply(install, project),
        }
    }

    fn is_engine(&self) -> bool {
        matches!(self, Target::Engine { .. })
    }
}

pub struct Options {
    pub effect: String,
    pub duration_ms: u32,
    /// Library thumbnails for the mosaic-tumble transition
    pub thumbs: Vec<String>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PreparePayload {
    old: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PlayPayload {
    new: String,
    effect: String,
    duration_ms: u32,
    thumbs: Vec<String>,
}

struct Monitor {
    x: i32,
    y: i32,
    width: i32,
    height: i32,
}

/// Applies `target` behind a transition. Falls back to a plain apply while one is already running.
pub fn play(app: &AppHandle, target: Target, options: Options, cache_dir: PathBuf) -> Result<(), String> {
    if RUNNING.swap(true, Ordering::SeqCst) {
        return target.apply();
    }

    let app = app.clone();
    std::thread::spawn(move || {
        let mut applied = false;
        if let Err(e) = run(&app, &target, &options, &cache_dir, &mut applied) {
            app_warn!("[Transition] {}", e);
            if !applied {
                if let Err(e) = target.apply() {
                    app_warn!("[Transition] Fallback apply failed: {}", e);
                }
            }
        }
        if let Some(overlay) = app.get_webview_window(OVERLAY_LABEL) {
            let _ = overlay.hide();
        }
        RUNNING.store(false, Ordering::SeqCst);
    });
    Ok(())
}

fn primary_monitor(app: &AppHandle) -> Result<Monitor, String> {
    let monitor = app
        .primary_monitor()
        .map_err(|e| e.to_string())?
        .ok_or("No primary monitor")?;
    let position = monitor.position();
    let size = monitor.size();
    Ok(Monitor {
        x: position.x,
        y: position.y,
        width: size.width as i32,
        height: size.height as i32,
    })
}

fn capture(monitor: &Monitor, max_width: i32) -> Result<Frame, String> {
    capture::capture_rgb(monitor.x, monitor.y, monitor.width, monitor.height, max_width)
        .ok_or_else(|| "Screen capture failed".to_string())
}

fn save_frame(app: &AppHandle, frame: &Frame, path: &Path) -> Result<String, String> {
    frame
        .save_jpeg(path, FRAME_QUALITY)
        .ok_or_else(|| format!("Failed to write {}", path.display()))?;
    let _ = app.asset_protocol_scope().allow_file(path);
    Ok(path.to_string_lossy().into_owned())
}

/// Blocks until the frontend emits `event`, registering the listener before `trigger` runs.
fn wait_for_event(
    app: &AppHandle,
    event: &str,
    timeout: Duration,
    trigger: impl FnOnce() -> Result<(), String>,
) -> Result<(), String> {
    let (tx, rx) = mpsc::channel();
    let id = app.once_any(event, move |_| {
        let _ = tx.send(());
    });
    if let Err(e) = trigger() {
        app.unlisten(id);
        return Err(e);
    }
    let result = rx.recv_timeout(timeout);
    app.unlisten(id);
    result.map_err(|_| format!("Timed out waiting for {}", event))
}

/// Keeps the overlay out of screen captures, so probing sees the desktop underneath it.
#[cfg(target_os = "windows")]
fn exclude_from_capture(window: &WebviewWindow) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{SetWindowDisplayAffinity, WDA_EXCLUDEFROMCAPTURE};
    if let Ok(hwnd) = window.hwnd() {
        let ok = unsafe { SetWindowDisplayAffinity(hwnd.0 as _, WDA_EXCLUDEFROMCAPTURE) };
        if ok == 0 {
            app_warn!("[Transition] SetWindowDisplayAffinity failed: {}", std::io::Error::last_os_error());
        }
    }
}

/// Shows the overlay over `monitor`, above everything, without taking focus.
#[cfg(target_os = "windows")]
fn show_overlay(window: &WebviewWindow, monitor: &Monitor) -> Result<(), String> {
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE, SWP_SHOWWINDOW,
    };
    let hwnd = window.hwnd().map_err(|e| e.to_string())?;
    let ok = unsafe {
        SetWindowPos(
            hwnd.0 as _,
            HWND_TOPMOST,
            monitor.x,
            monitor.y,
            monitor.width,
            monitor.height,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        )
    };
    if ok == 0 {
        return Err(format!("SetWindowPos failed: {}", std::io::Error::last_os_error()));
    }
    Ok(())
}

/// Waits until the screen stops matching `before`, then lets the change settle.
fn wait_for_change(monitor: &Monitor, before: &[u8], engine: bool) -> bool {
    let (limit, settle) = if engine {
        (ENGINE_WAIT, ENGINE_SETTLE)
    } else {
        (IMAGE_WAIT, IMAGE_SETTLE)
    };
    let started = Instant::now();
    let mut changed_at: Option<Instant> = None;
    while started.elapsed() < limit {
        std::thread::sleep(PROBE_INTERVAL);
        if let Some(at) = changed_at {
            if at.elapsed() >= settle {
                return true;
            }
            continue;
        }
        let Ok(probe) = capture(monitor, PROBE_WIDTH) else {
            continue;
        };
        if capture::luma_difference(&probe.luma(), before) > CHANGE_THRESHOLD {
            changed_at = Some(Instant::now());
        }
    }
    changed_at.is_some()
}

fn run(
    app: &AppHandle,
    target: &Target,
    options: &Options,
    cache_dir: &Path,
    applied: &mut bool,
) -> Result<(), String> {
    let started = Instant::now();
    let overlay = app
        .get_webview_window(OVERLAY_LABEL)
        .ok_or("Transition overlay window not found")?;
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.hide();
    }
    std::thread::sleep(HIDE_SETTLE);

    let monitor = primary_monitor(app)?;
    let old_frame = capture(&monitor, FRAME_MAX_WIDTH)?;
    let before = capture(&monitor, PROBE_WIDTH)?.luma();
    let old = save_frame(app, &old_frame, &cache_dir.join("transition-old.jpg"))?;

    #[cfg(target_os = "windows")]
    exclude_from_capture(&overlay);
    #[cfg(target_os = "windows")]
    show_overlay(&overlay, &monitor)?;

    // The page draws the old frame, which hides the wallpaper change underneath it
    wait_for_event(app, "transition-ready", READY_TIMEOUT, || {
        app.emit("transition-prepare", PreparePayload { old })
            .map_err(|e| e.to_string())
    })?;

    target.apply()?;
    *applied = true;

    let landed = wait_for_change(&monitor, &before, target.is_engine());
    let new_frame = capture(&monitor, FRAME_MAX_WIDTH)?;
    let new = save_frame(app, &new_frame, &cache_dir.join("transition-new.jpg"))?;
    app_info!(
        "[Transition] Frames ready after {:?} (landed={}), playing '{}'",
        started.elapsed(),
        landed,
        options.effect
    );

    // Studio presets run longer than the setting, so the page reports its own end
    let timeout = Duration::from_millis(options.duration_ms as u64) + FINISH_GRACE + Duration::from_secs(4);
    wait_for_event(app, "transition-finished", timeout, || {
        app.emit(
            "transition-play",
            PlayPayload {
                new,
                effect: options.effect.clone(),
                duration_ms: options.duration_ms,
                thumbs: options.thumbs.clone(),
            },
        )
        .map_err(|e| e.to_string())
    })?;
    app_info!("[Transition] Finished after {:?}", started.elapsed());
    Ok(())
}
