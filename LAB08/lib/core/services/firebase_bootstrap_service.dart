import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';

class FirebaseBootstrapState {
  const FirebaseBootstrapState({
    required this.isConfigured,
    required this.statusLabel,
    this.uid,
    this.errorDetail,
  });

  final bool isConfigured;
  final String statusLabel;
  final String? uid;
  final String? errorDetail;
}

/// Safely initializes Firebase and anonymous auth without crashing if
/// `google-services.json` / `firebase_options.dart` is not yet configured.
class FirebaseBootstrapService {
  static Future<FirebaseBootstrapState> initialize() async {
    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp();
      }
      final auth = FirebaseAuth.instance;
      User? user = auth.currentUser;
      if (user == null) {
        final cred = await auth.signInAnonymously();
        user = cred.user;
      }
      return FirebaseBootstrapState(
        isConfigured: true,
        statusLabel: 'Conectado a Firebase',
        uid: user?.uid,
      );
    } catch (e) {
      return FirebaseBootstrapState(
        isConfigured: false,
        statusLabel: 'Firebase sin configurar',
        errorDetail: e.toString(),
      );
    }
  }
}
