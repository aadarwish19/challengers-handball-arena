import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/challengers_repository.dart';

class AppState extends ChangeNotifier {
  static const String defaultApiUrl = 'https://challengers-arena.rf.gd/api.php';

  String _username = 'Ahmad Darwish';
  bool _isLoggedIn = false;
  bool _isDemoMode = true;
  String _apiBaseUrl = defaultApiUrl;

  final DemoChallengersRepository _demoRepo = DemoChallengersRepository();
  late ApiChallengersRepository _apiRepo =
      ApiChallengersRepository(apiBaseUrl: _apiBaseUrl);

  String get username => _username;
  bool get isLoggedIn => _isLoggedIn;
  bool get isDemoMode => _isDemoMode;
  String get apiBaseUrl => _apiBaseUrl;

  ChallengersRepository get repository => _isDemoMode ? _demoRepo : _apiRepo;

  Future<void> loadPreferences() async {
    final prefs = await SharedPreferences.getInstance();
    _isDemoMode = prefs.getBool('is_demo_mode') ?? true;
    _apiBaseUrl = prefs.getString('api_base_url') ?? defaultApiUrl;
    final savedUser = prefs.getString('saved_username');
    if (savedUser != null && savedUser.isNotEmpty) {
      _username = savedUser;
    }
    _apiRepo = ApiChallengersRepository(apiBaseUrl: _apiBaseUrl);
    notifyListeners();
  }

  Future<void> login({
    required String username,
    required bool rememberMe,
    required bool demoMode,
    required String apiBaseUrl,
  }) async {
    _username = username.trim().isEmpty ? 'Ahmad Darwish' : username.trim();
    _isDemoMode = demoMode;
    _apiBaseUrl =
        apiBaseUrl.trim().isEmpty ? defaultApiUrl : apiBaseUrl.trim();
    _apiRepo = ApiChallengersRepository(apiBaseUrl: _apiBaseUrl);
    _isLoggedIn = true;

    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('is_demo_mode', _isDemoMode);
    await prefs.setString('api_base_url', _apiBaseUrl);
    if (rememberMe) {
      await prefs.setString('saved_username', _username);
    } else {
      await prefs.remove('saved_username');
    }
    notifyListeners();
  }

  Future<void> setConnectionMode({
    required bool demoMode,
    String? apiBaseUrl,
  }) async {
    _isDemoMode = demoMode;
    if (apiBaseUrl != null && apiBaseUrl.trim().isNotEmpty) {
      _apiBaseUrl = apiBaseUrl.trim();
      _apiRepo = ApiChallengersRepository(apiBaseUrl: _apiBaseUrl);
    }
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('is_demo_mode', _isDemoMode);
    await prefs.setString('api_base_url', _apiBaseUrl);
    notifyListeners();
  }

  void logout() {
    _isLoggedIn = false;
    notifyListeners();
  }
}
