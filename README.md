# SwingCalc

Calculadora de riesgo para swing trading con siete módulos: Posición, Plan, Stop ATR, ICV, Esperanza, Vigilancia y Radar. Los cálculos y los datos introducidos se quedan en el navegador. La PWA puede funcionar sin conexión una vez guardados los recursos en caché.

## ICV intradía

ICV = 100 × mayor rango M15 / rango de sesión (máximo menos mínimo).
Usa una misma sesión ordinaria cerrada, sin premarket ni aftermarket.
Umbrales experimentales: menos del 20 % (baja), desde 20 hasta menos de 35 % (moderada), desde 35 hasta menos de 50 % (elevada), desde 50 hasta 100 % (muy elevada).
No es una señal de compra o venta ni una estimación de probabilidad de éxito.

## Pruebas

Ejecuta `node --test`.

## Cloudflare

La configuración de Wrangler está en `wrangler.jsonc` y sirve los archivos estáticos de `public/`. Desde la raíz del repositorio, ejecuta `npx wrangler dev` para previsualizar o `npx wrangler deploy` para desplegar como Worker.

Para importar el repositorio en Cloudflare Pages, selecciona la rama `main`, ningún framework, `exit 0` como comando de compilación y `public` como directorio de salida.

## Instalar en iPhone

Abre la URL HTTPS de SwingCalc en Safari, pulsa Compartir → Añadir a pantalla de inicio y activa Abrir como app web si aparece esa opción. Abre SwingCalc desde el icono mientras tengas conexión y espera a ver «Disponible sin conexión». A partir de ahí puedes abrirla en modo avión.

Los valores se guardan en el dispositivo. Si cambias de dominio, tendrás que volver a introducirlos.

## Radar experimental (uso personal)

Pestaña Radar: 30 acciones europeas y 30 estadounidenses, escaneo manual o repetición horaria mientras la pestaña esté visible. Sin órdenes ni notificaciones en segundo plano. Los datos no se guardan en el repositorio ni se publican sin autenticación. Yahoo Finance utiliza un endpoint no oficial: no garantiza cobertura, tiempo real ni estabilidad; revisa sus condiciones de uso antes de utilizarlo. No se contrata ningún servicio de pago.

### Activación

En el proyecto existente de Cloudflare Workers & Pages, Settings → Variables and Secrets (Variables and Secrets / Environment variables según tipo de proyecto), crea un **secret** llamado RADAR_TOKEN con una clave aleatoria de al menos 20 caracteres (no ponerla en GitHub ni compartirla). En Pages aplica a producción y, si quieres probar allí, también a Preview. Despliega de nuevo. Para Worker con Wrangler: `npx wrangler secret put RADAR_TOKEN` y `npx wrangler deploy`. En local, usa `.dev.vars` fuera del control de versiones; para Pages `npx wrangler pages dev public`.

En Safari abre Radar, introduce la misma clave y pulsa Escanear. La clave se conserva solo en sessionStorage; la calculadora funciona sin conexión como antes. Si ves HTTP 401 revisa la clave; 503 indica secreto ausente; 429 significa que el proveedor limita solicitudes. Si el proveedor falla, no se inventan datos. No hay suscripción obligatoria, pero se aplican los límites del plan de Cloudflare y del proveedor. No uses el endpoint para redistribuir datos.

El radar utiliza D1 de sesiones anteriores, H1 cerradas y H4 aproximada agrupando cuatro H1 completas desde apertura sin cruzar sesiones (omite el bloque corto final). El precio mostrado es el cierre H1, no el precio ejecutable. ATR14/RSI14 con suavizado Wilder, EMA20, SMA50, CHOP14, ancho Bollinger20/2 y volumen relativo H1 contra la misma hora de hasta 20 sesiones. Umbral ATR 2–5 %, volumen negociado diario medio >=5 M EUR/USD, señal y datos con antigüedad <=2 h. El score es una heurística, no probabilidad. No hay filtro real de spread, capitalización, disponibilidad en XTB, noticias ni backtest. El botón Plan transfiere precio, ATR y divisa, limpia soportes/resistencias previos y no crea órdenes. Contrasta los datos y niveles con XTB.
