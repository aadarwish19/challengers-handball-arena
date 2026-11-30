import 'package:flutter/material.dart';
import 'screens/home_shell.dart';
import 'screens/login_screen.dart';
import 'state/app_state.dart';
import 'theme/app_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final appState = AppState();
  await appState.loadPreferences();
  runApp(ChallengersApp(appState: appState));
}

class ChallengersApp extends StatelessWidget {
  final AppState appState;

  const ChallengersApp({super.key, required this.appState});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: appState,
      builder: (context, _) {
        return MaterialApp(
          title: "Challenger's Sports Management",
          debugShowCheckedModeBanner: false,
          theme: AppTheme.darkTheme,
          home: appState.isLoggedIn
              ? HomeShell(appState: appState)
              : LoginScreen(appState: appState),
        );
      },
    );
  }
}
