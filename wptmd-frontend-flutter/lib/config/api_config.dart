const String _rawApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:3000',
);

class ApiConfig {
  ApiConfig._();

  static String get rawBaseUrl => _rawApiBaseUrl;

  static String get serverOrigin {
    final trimmed = _stripTrailingSlashes(_rawApiBaseUrl.trim());
    if (trimmed.isEmpty) {
      return 'http://10.0.2.2:3000';
    }
    if (trimmed.endsWith('/api/v1')) {
      return trimmed.substring(0, trimmed.length - '/api/v1'.length);
    }
    return trimmed;
  }

  static String get apiBaseUrl => '$serverOrigin/api/v1';

  static String? resolveMediaUrl(String? path) {
    if (path == null) return null;
    final trimmed = path.trim();
    if (trimmed.isEmpty) return null;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    final normalized = trimmed.startsWith('/') ? trimmed : '/$trimmed';
    return '$serverOrigin$normalized';
  }

  static String _stripTrailingSlashes(String value) {
    var result = value;
    while (result.endsWith('/')) {
      result = result.substring(0, result.length - 1);
    }
    return result;
  }
}
