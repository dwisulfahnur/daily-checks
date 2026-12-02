use tauri::{
  menu::{Menu, MenuItem, PredefinedMenuItem},
  AppHandle, Emitter, Manager, WindowEvent,
};

/// Bring the main window back (it is hidden, not destroyed, when closed).
fn show_main_window(app: &AppHandle) {
  if let Some(window) = app.get_webview_window("main") {
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      // Menu bar icon: declared in tauri.conf.json (`app.trayIcon`, a template image
      // macOS tints for light/dark menu bars); its menu is attached here.
      let new_task = MenuItem::with_id(app, "new-task", "New Task…", true, None::<&str>)?;
      let open = MenuItem::with_id(app, "open", "Open Daily Checks", true, None::<&str>)?;
      let quit = MenuItem::with_id(app, "quit", "Quit Daily Checks", true, Some("CmdOrCtrl+Q"))?;
      let menu = Menu::with_items(
        app,
        &[&new_task, &open, &PredefinedMenuItem::separator(app)?, &quit],
      )?;

      if let Some(tray) = app.tray_by_id("main") {
        tray.set_menu(Some(menu))?;
      }
      app.on_menu_event(|app, event| match event.id().as_ref() {
        "new-task" => {
          // The web app listens for this and opens the task form on Today.
          show_main_window(app);
          let _ = app.emit("new-task", ());
        }
        "open" => show_main_window(app),
        "quit" => app.exit(0),
        _ => {}
      });

      Ok(())
    })
    // Closing the window hides it; the app keeps running in the menu bar.
    .on_window_event(|window, event| {
      if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let _ = window.hide();
      }
    })
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|_app, _event| {
      // Clicking the Dock icon re-opens the hidden window.
      #[cfg(target_os = "macos")]
      if let tauri::RunEvent::Reopen { .. } = _event {
        show_main_window(_app);
      }
    });
}
