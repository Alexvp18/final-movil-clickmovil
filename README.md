# ClickMóvil · Gestión de pedidos offline-first

Aplicación móvil en **React Native + Expo** para que los vendedores de una tienda de celulares registren y gestionen pedidos de clientes **desde cualquier lugar, incluso sin internet**, y los sincronicen con la nube al recuperar la conexión.

## Integrantes

- Vasquez Perez, Gabriel Alexander
- Casanova Ito, Diego Andre
- Puelles Centurion, Anthony Jesús

---

## Problema y solución

| Problema (gestión manual por WhatsApp y Excel) | Solución ClickMóvil |
| --- | --- |
| Errores y pérdida de información de pedidos | Registro estructurado y validado (cliente, productos, cantidad, precio, estado) |
| Sin seguimiento del estado de la venta | Estados *Pendiente → En proceso → Enviado → Entregado / Cancelado* con filtros |
| No se puede trabajar sin internet | Persistencia local en **SQLite**; la app funciona 100 % offline |
| Información dispersa entre vendedores | Sincronización automática con **Firebase Firestore** por usuario |
| Sin evidencias de pago | Foto de comprobante (cámara/galería) subida a **Firebase Storage** |
| Cualquiera puede ver los datos | **Firebase Authentication** + rutas protegidas + reglas de seguridad |

## Funcionalidades

- **Autenticación**: registro, inicio y cierre de sesión con Firebase Auth, recuperación de contraseña y sesión persistente. Las pantallas privadas usan `Stack.Protected`, así que sin sesión no se puede entrar a ellas.
- **Catálogo (API REST)**: los productos (smartphones, tablets y accesorios, con sus imágenes) se obtienen con `GET` de [DummyJSON](https://dummyjson.com). La app muestra estados de carga y de error con botón *Reintentar*, y guarda el catálogo en SQLite para usarlo sin conexión.
- **Pedidos (CRUD)**: crear, consultar, editar, cambiar de estado y eliminar. El historial es de cada usuario y se puede buscar y filtrar por estado.
- **Offline first**: todo cambio se guarda primero en SQLite con `sync_status = 'pendiente'`.
- **Sincronización automática**: NetInfo detecta cuando vuelve la conexión y la app sube los pendientes a Firestore, sube el comprobante a Storage y registra el pedido en la API REST (`POST /carts/add`).
- **Sin duplicados**: el ID del documento en Firestore es el UUID local del pedido, así que `setDoc` es idempotente y reintentar nunca crea pedidos duplicados.
- **Feedback visual**: toasts, loaders, pull-to-refresh, banner de conexión, contador de pendientes en la pestaña y confirmaciones antes de eliminar o cerrar sesión.

## Arquitectura

```
┌─────────────── Presentación (src/app, src/components) ───────────────┐
│  Expo Router: Login · Registro · Catálogo · Pedidos · Detalle ·       │
│  Crear/Editar · Perfil      Componentes reutilizables (ui/*)          │
│  Contextos + hooks: Auth · Sync · Productos · Toast · usePedidos       │
└───────────────┬───────────────────────────────┬──────────────────────┘
                │                               │
┌───────────────▼──────────────┐   ┌────────────▼─────────────────────┐
│ Datos locales (src/data)     │   │ Servicios (src/services)         │
│ SQLite: pedidos,             │◄──┤ authService  → Firebase Auth      │
│ productos_cache,             │   │ syncService  → Firestore + REST   │
│ usuarios_locales             │   │ storageService → Firebase Storage │
│ API REST (fetch + timeout)   │   └──────────────────────────────────┘
└──────────────────────────────┘
```

```
src/
├── app/                      # Pantallas (Expo Router)
│   ├── _layout.tsx           # Proveedores + rutas protegidas
│   ├── login.tsx · registro.tsx
│   └── (app)/
│       ├── (tabs)/           # index (Catálogo) · pedidos · perfil
│       └── pedido/           # nuevo · [id] (detalle) · editar/[id]
├── components/               # PedidoForm, ProductCard, PedidoCard, ui/*
├── config/                   # firebase.ts, theme.ts (sistema de diseño)
├── data/                     # db/database.ts, api/*, repositories/*
├── domain/entities/          # Pedido, Producto, Usuario
├── presentation/             # context/*, hooks/*, utils/*
└── services/                 # authService, syncService, storageService
```

---

## Configuración del entorno

**Requisitos:** Node.js 20 o superior, npm, la app **Expo Go** (SDK 57) en el celular o un emulador Android, y una cuenta de Expo para generar el APK.

```bash
git clone <url-del-repositorio>
cd preliminar-parcial-movil-main
npm install
```

### Credenciales de Firebase (variables de entorno)

1. En [console.firebase.google.com](https://console.firebase.google.com) crea un proyecto.
2. **Authentication** → *Sign-in method* → habilita **Correo electrónico/contraseña**.
3. **Firestore Database** → crea la base y pega las reglas de [`firestore.rules`](firestore.rules).
4. **Storage** → activa el bucket y pega las reglas de [`storage.rules`](storage.rules).
5. *Configuración del proyecto* → *Tus apps* → agrega una **app Web** y copia la configuración.
6. Copia `.env.example` como `.env` y completa los valores:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu-proyecto
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu-proyecto.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_API_URL=https://dummyjson.com
```

> `.env` está en `.gitignore`, así que las credenciales no se suben a GitHub. Sí se incluye en el build de EAS gracias a `.easignore`.
>
> **Modo local:** si no existe `.env`, la app funciona igual con login y pedidos solo en SQLite. Usuario de prueba: `admin@edu.pe` / `admin123`.

## Ejecutar la app

```bash
npx expo start          # muestra el QR para Expo Go
npx expo start --android  # abre el emulador Android
npx expo start --web      # versión web (para pruebas)
```

Para verificar la calidad del código:

```bash
npx tsc --noEmit
npx expo lint
```

## Generar el APK (instalable)

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview      # APK para instalar
npx eas-cli@latest build -p android --profile production   # AAB para Play Store
```

Al terminar, EAS entrega un enlace y un QR para descargar el `.apk` e instalarlo en el celular (activa *Instalar apps desconocidas*). EAS genera y guarda el keystore de firma automáticamente, así que el APK sale firmado.

---

## Tecnologías

React Native 0.86 · Expo SDK 57 · Expo Router · TypeScript · expo-sqlite · Firebase JS SDK (Auth, Firestore, Storage) · @react-native-community/netinfo · expo-image-picker · expo-image · expo-linear-gradient · EAS Build
