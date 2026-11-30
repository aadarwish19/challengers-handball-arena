# Challenger's Sports Management System (Flutter)

A Flutter recreation of the **Challenger's** web application, preserving the dark-and-gold visual identity and supporting both:

1. **Live XAMPP / MySQL Mode** via `../api.php` (`challengers_db`).
2. **Offline Demo Mode** with pre-populated clubs, tournaments, rounds, groups, standings, and matches so you can test every feature without MySQL running.

## Setup Instructions

1. Ensure the [Flutter SDK](https://docs.flutter.dev/get-started/install) is installed and on your `PATH`.
2. Inside `challengers_flutter/`, generate the platform runner folders (`android`, `ios`, `web`, `windows`, etc.) without overwriting `lib/` or `pubspec.yaml`:
   ```bash
   flutter create .
   flutter pub get
   ```
3. Run the app:
   ```bash
   flutter run
   ```

## Connecting to XAMPP (`api.php`)

Start Apache & MySQL in XAMPP, then select **Live API** on the Login screen (or in Settings):
- **Windows / Web / Desktop**: `http://localhost/challengers/api.php`
- **Android Emulator**: `http://10.0.2.2/challengers/api.php`
- **Physical Device (same Wi-Fi)**: `http://<YOUR_PC_LAN_IP>/challengers/api.php`

## Features Included

- **Login**: Challenger's emblem, username/password, remember me, and Live API vs Offline Demo mode switcher.
- **Dashboard**: Overview metrics (Clubs, Tournaments, Matches Today) with responsive Sidebar / Bottom Navigation.
- **Clubs Directory**: Register, edit, delete clubs, assign gender divisions and multiple age generations (`1st team`, `2008`, `2010`, `2012`, `2014`), and upload club logos.
- **Club Profile & Standings**: Filter by division (`Boys` / `Girls`) and generation, inspect group standings table and match history.
- **Tournaments Manager**: Boys & Girls tabs, search bar, create/edit/delete tournament categories.
- **Tournament Details**:
  - **Rounds & Standings**: Create rounds with `N` auto-lettered groups (`Group A`, `Group B`, ...), edit/delete rounds and groups, add eligible clubs to groups, view full group standings modal, **Generate Home & Away Fixtures**, and **Resync Standings** (`Win = 3`, `Draw = 2`, `Loss = 1`).
  - **All Matches**: Schedule, edit, delete (with standings rollback), and update live/finished scores (with automatic standings recalculation).
- **Fixtures of the Day**: Daily match schedule, live scores, and statuses.
