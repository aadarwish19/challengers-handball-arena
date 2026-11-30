import 'package:flutter_test/flutter_test.dart';
import 'package:challengers_flutter/main.dart';
import 'package:challengers_flutter/state/app_state.dart';

void main() {
  testWidgets('Renders Challenger login screen', (WidgetTester tester) async {
    final appState = AppState();
    await tester.pumpWidget(ChallengersApp(appState: appState));

    expect(find.text("CHALLENGER'S"), findsOneWidget);
    expect(find.text('SPORTS MANAGEMENT SYSTEM'), findsOneWidget);
    expect(find.text('ACCESS DASHBOARD'), findsOneWidget);
  });
}
