# Emporio (nombre provisional)
Simulador empresarial en español para PC y móvil. TypeScript + React + Canvas; Android con Capacitor.

- `src/motor/datos.ts`: productos, costos, ciudades. Aquí se ajusta el equilibrio.
- `src/motor/motor.ts`: simulación pura, sin interfaz (una llamada a `dia()` = un día).
- `src/motor/rh.ts`: organigrama, sueldos y clima laboral.
- `src/retratos/`: los cinco retratos.
- `src/ui/`: mapa isométrico y paneles.
- `tests/`: contabilidad, cadena de suministro y mercado.

## Desarrollo
    npm install
    npm run dev      # abre la dirección que muestra, también desde el móvil en la misma red
    npm test
    npm run build    # dist/index.html, un solo archivo que funciona sin conexión

## Android
Requiere Android Studio.

    npm run android:sync
    npm run android:open

En Android Studio: Run para probar; Build > Generate Signed App Bundle para el `.aab` de Google Play.
Guarda la clave de firma fuera del repositorio y con copia de seguridad.
El `appId` está en `capacitor.config.ts` y en `android/`; no se puede cambiar después de publicar.
