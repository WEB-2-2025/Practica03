 ## Seguridad y protección de la API

- **Validación de entradas** en rutas sensibles (email y contraseña).
- **Autenticación obligatoria** en rutas de escritura (POST, PUT, DELETE).
- **Middlewares de seguridad**: Helmet, HPP, Cookie-session, CORS, Timeout, Morgan y Compression.
- **Rate limiting**:
  - Límite general: 100 requests / IP / 15 min.
  - Límite estricto (categorías POST/PUT/DELETE): 30 requests / 15 min.
- **Manejo centralizado de errores** para respuestas claras y seguras.
- **Healthcheck (/health)** para monitoreo de estado del servidor.
