#pragma once

// Copia este archivo como "secrets.h" (ignorado por Git) y completa tus datos.
// En Wokwi Community (proyectos públicos), nunca guardes contraseñas reales en el repositorio público.

#define WIFI_SSID "Wokwi-GUEST"
#define WIFI_PASSWORD ""

// URL base de tu backend propio HomeIT Care (con tu DNS y HTTPS de Caddy, o HTTP local)
// Ejemplo producción con DNS: "https://iot.tudominio.com"
// Ejemplo pruebas locales:    "http://192.168.1.50"
#define BACKEND_BASE_URL "https://iot.tudominio.com"

// Descomenta solo si usas un certificado autofirmado en pruebas (en producción con Let's Encrypt/Caddy NO hace falta):
// #define BACKEND_ALLOW_INSECURE_TLS

// Compatibilidad con main.cpp (no modificar)
#define FIREBASE_HOST BACKEND_BASE_URL
#define FIREBASE_API_KEY ""

// Credenciales del nodo sembradas en PostgreSQL (ver backend/.env.example)
// energy_node:   node-energy@homeit.local   / EnergyNode2026!
// gateway_node:  node-gateway@homeit.local  / GatewayNode2026!
#define NODE_EMAIL "node-energy@homeit.local"
#define NODE_PASSWORD "EnergyNode2026!"

// Identificador del hogar en PostgreSQL
#define HOME_ID "home_demo"
