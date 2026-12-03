/// Menu bar icon, its menu and the hide-on-close window: macOS / Windows / Linux only.
#[cfg(desktop)]
mod desktop {
  use serde::Deserialize;
  use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    AppHandle, Manager, Wry,
  };

  /// Max tasks listed in the menu bar submenu; the rest are reachable in the app.
  const MAX_TRAY_TASKS: usize = 30;

  /// One of today's tasks, as sent by the web app.
  #[derive(Deserialize)]
  pub struct TrayTask {
    id: String,
    title: String,
    done: bool,
  }

  /// What the "Today's Tasks" submenu shows.
  pub enum TodayMenu<'a> {
    /// The web app hasn't sent anything yet (just launched).
    Loading,
    SignedOut,
    Tasks(&'a [TrayTask]),
  }

  /// Bring the main window back (it is hidden, not destroyed, when closed).
  pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
      let _ = window.unminimize();
      let _ = window.show();
      let _ = window.set_focus();
    }
  }

  /// Build the menu bar icon's menu:
  /// Today's Tasks ▸ / — / New Task… / Open Daily Checks / — / Quit
  pub fn build_tray_menu(app: &AppHandle, today: TodayMenu) -> tauri::Result<Menu<Wry>> {
    let placeholder = |id: &str, text: &str| MenuItem::with_id(app, id, text, false, None::<&str>);

    let today_menu = match today {
      TodayMenu::Loading => {
        let sub = Submenu::with_id(app, "today", "Today’s Tasks", true)?;
        sub.append(&placeholder("today-loading", "Loading…")?)?;
        sub
      }
      TodayMenu::SignedOut => {
        let sub = Submenu::with_id(app, "today", "Today’s Tasks", true)?;
        sub.append(&placeholder(
          "today-signed-out",
          "Sign in to see your tasks",
        )?)?;
        sub
      }
      TodayMenu::Tasks([]) => {
        let sub = Submenu::with_id(app, "today", "Today’s Tasks", true)?;
        sub.append(&placeholder("today-empty", "Nothing scheduled today")?)?;
        sub
      }
      TodayMenu::Tasks(tasks) => {
        let done = tasks.iter().filter(|t| t.done).count();
        let title = format!("Today’s Tasks ({done}/{})", tasks.len());
        let sub = Submenu::with_id(app, "today", title, true)?;
        for task in tasks.iter().take(MAX_TRAY_TASKS) {
          let item = CheckMenuItem::with_id(
            app,
            format!("task:{}", task.id),
            &task.title,
            true,
            task.done,
            None::<&str>,
          )?;
          sub.append(&item)?;
        }
        if tasks.len() > MAX_TRAY_TASKS {
          let more = format!("{} more in the app…", tasks.len() - MAX_TRAY_TASKS);
          sub.append(&PredefinedMenuItem::separator(app)?)?;
          sub.append(&MenuItem::with_id(
            app,
            "open-more",
            more,
            true,
            None::<&str>,
          )?)?;
        }
        sub
      }
    };

    let new_task = MenuItem::with_id(app, "new-task", "New Task…", true, None::<&str>)?;
    let open = MenuItem::with_id(app, "open", "Open Daily Checks", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit Daily Checks", true, Some("CmdOrCtrl+Q"))?;
    Menu::with_items(
      app,
      &[
        &today_menu,
        &PredefinedMenuItem::separator(app)?,
        &new_task,
        &open,
        &PredefinedMenuItem::separator(app)?,
        &quit,
      ],
    )
  }

  /// Called by the web app whenever today's tasks change. `tasks: null` = signed out.
  #[tauri::command]
  pub fn set_tray_tasks(app: AppHandle, tasks: Option<Vec<TrayTask>>) -> Result<(), String> {
    let today = match &tasks {
      Some(tasks) => TodayMenu::Tasks(tasks),
      None => TodayMenu::SignedOut,
    };
    let menu = build_tray_menu(&app, today).map_err(|e| e.to_string())?;
    if let Some(tray) = app.tray_by_id("main") {
      tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    }
    Ok(())
  }
}

/// iOS / Android have no menu bar icon; accept the web app's updates and ignore them.
#[cfg(mobile)]
mod desktop {
  #[tauri::command]
  pub fn set_tray_tasks(_tasks: Option<Vec<serde_json::Value>>) {}
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    // Sign-in links: a Universal Link on iOS, the `dailychecks://` scheme on macOS (tauri.conf.json).
    // The web app reads the URL and finishes the sign-in.
    .plugin(tauri_plugin_deep_link::init())
    .invoke_handler(tauri::generate_handler![desktop::set_tray_tasks])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      #[cfg(desktop)]
      {
        use tauri::Emitter;
        use tauri_plugin_deep_link::DeepLinkExt;

        // A sign-in link was clicked: bring the (possibly hidden) window forward.
        let handle = app.handle().clone();
        app.deep_link().on_open_url(move |_event| desktop::show_main_window(&handle));

        // Menu bar icon: declared in tauri.conf.json (`app.trayIcon`, a template image
        // macOS tints for light/dark menu bars); its menu is attached here and rebuilt
        // by `set_tray_tasks` when today's tasks change.
        if let Some(tray) = app.tray_by_id("main") {
          tray.set_menu(Some(desktop::build_tray_menu(
            app.handle(),
            desktop::TodayMenu::Loading,
          )?))?;
        }
        app.on_menu_event(|app, event| match event.id().as_ref() {
          id if id.starts_with("task:") => {
            // The web app toggles the task, then sends the updated list back.
            let _ = app.emit("toggle-task", id.trim_start_matches("task:").to_string());
          }
          "new-task" => {
            // The web app listens for this and opens the task form on Today.
            desktop::show_main_window(app);
            let _ = app.emit("new-task", ());
          }
          "open" | "open-more" => desktop::show_main_window(app),
          "quit" => app.exit(0),
          _ => {}
        });
      }

      Ok(())
    })
    // Closing the window hides it; the app keeps running in the menu bar.
    .on_window_event(|_window, _event| {
      #[cfg(desktop)]
      if let tauri::WindowEvent::CloseRequested { api, .. } = _event {
        api.prevent_close();
        let _ = _window.hide();
      }
    })
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|_app, _event| {
      // Clicking the Dock icon re-opens the hidden window.
      #[cfg(target_os = "macos")]
      if let tauri::RunEvent::Reopen { .. } = _event {
        desktop::show_main_window(_app);
      }
    });
}
