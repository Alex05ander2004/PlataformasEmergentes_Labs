/// Base exception for HomeIT Care domain and data errors.
class AppException implements Exception {
  const AppException(this.message, {this.cause});

  final String message;
  final Object? cause;

  @override
  String toString() => message;
}

/// Thrown when incoming Firebase payload is missing required fields or has invalid types.
class DataValidationException extends AppException {
  const DataValidationException(super.message, {super.cause});
}

/// Thrown when Firebase is not configured or unreachable.
class FirebaseUnavailableException extends AppException {
  const FirebaseUnavailableException(super.message, {super.cause});
}

/// Thrown when a duplicate command is already pending for an equipment item.
class DuplicateCommandException extends AppException {
  const DuplicateCommandException(super.message);
}
