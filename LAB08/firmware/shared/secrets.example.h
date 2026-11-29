#pragma once

// Copia este archivo como "secrets.h" (ignorado por Git) y completa las credenciales.
// En Wokwi Community (proyectos públicos), pega tus credenciales solo en memoria de sesión
// y NUNCA guardes contraseñas ni API keys en el proyecto público.

#define WIFI_SSID "Wokwi-GUEST"
#define WIFI_PASSWORD ""

// Host de Firebase Realtime Database SIN "https://" ni barra final
// Ejemplo: "homeit-care-demo-default-rtdb.firebaseio.com"
#define FIREBASE_HOST "REPLACE_WITH_FIREBASE_HOST"

// Web API Key del proyecto Firebase (para Identity Toolkit signInWithPassword)
#define FIREBASE_API_KEY "REPLACE_WITH_FIREBASE_WEB_API_KEY"

// Cuenta dedicada del nodo creada en Firebase Authentication (Email/Password)
// energy_node:   node-energy@homeit.local
// gateway_node:  node-gateway@homeit.local
#define NODE_EMAIL "REPLACE_WITH_NODE_EMAIL"
#define NODE_PASSWORD "REPLACE_WITH_NODE_PASSWORD"

// Identificador del hogar en RTDB
#define HOME_ID "home_demo"
