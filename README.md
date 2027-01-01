# Emporio (nombre provisional)
Simulador empresarial en español para PC y móvil. TypeScript + React + Canvas; Android con Capacitor.

- `src/motor/datos.ts`: productos, costos, ciudades. Aquí se ajusta el equilibrio.
- `src/motor/motor.ts`: simulación pura, sin interfaz (una llamada a `dia()` = un día).
- `src/motor/rh.ts`: organigrama, sueldos y clima laboral.
- `src/motor/socios.ts`: requisitos, ofertas y reparto con el socio.
- `tests/bot.ts`: administrador simulado que vigila el ritmo (10 tiendas en 5 a 7.5 años sin deuda, 3.5 a 5 con crédito o socio).
- `src/retratos/`: los cinco retratos.
- `src/ui/`: mapa isométrico y paneles.
- `tests/`: contabilidad, cadena de suministro y mercado.

## Desarrollo
    npm install
    npm run dev      # abre la dirección que muestra, también desde el móvil en la misma red
    npm test
    npm run build    # dist/: la página y la carpeta dibujos/

## Android
Requiere Android Studio.

    npm run android:sync
    npm run android:open

En Android Studio: Run para probar; Build > Generate Signed App Bundle para el `.aab` de Google Play.
Guarda la clave de firma fuera del repositorio y con copia de seguridad.
El `appId` está en `capacitor.config.ts` y en `android/`; no se puede cambiar después de publicar.

## Calibración
Cada plaza tiene su dificultad, temporadas, riesgo y capital (`CIUDADES` en `datos.ts`). Meta sin deuda para 10 tiendas: Cancún 4 a 5 años, Mérida 6 a 7, Villahermosa 6.5 a 7.5, Campeche 8 a 9.5.

La primera tienda en Mérida sigue una guía de abarrotes: ventas de 240 a 380 mil al mes, margen de 16 a 22 %, renta de unos 6,500 e inventario de unos 135 mil, con 15,000 para el dueño. Lo vigilan las pruebas.

Cada tienda debe dejar de 12 a 20 mil libres al mes. Los talleres (empacadora, botanas, panadería) pierden si surten a una sola tienda y ganan con abarrotes vecinos o con tres tiendas propias.

## Varias ciudades

Una partida incluye las cuatro ciudades. `Estado.ciudad` es la que está en uso y `plazas` guarda las demás; `ir` cambia de ciudad y `en` hace algo en otra y regresa. La caja, el crédito, la marca y el equipo son de toda la compañía. Requisitos y costo de abrir una plaza: `PLAZA`, en `datos.ts`; distancias: `KM`.

## Problemas del día a día

`src/motor/conflictos.ts` reparte los casos (personal, proveedores, equipo y clientes) entre el dueño y sus gerentes; `src/motor/perfil.ts` arma el expediente de cada persona, `src/motor/romances.ts` define las relaciones entre empleados (con renuncia se paga el finiquito y pueden demandar; con liquidación completa, no) y `src/motor/incidentes.ts` los que no son del personal, sus efectos temporales y sus opciones. Las cifras son estimaciones adaptadas al juego.

## Contraloría

`src/motor/control.ts` separa la pérdida en merma visible y faltante oculto (`CONTROL.oculto`), que solo aparece al contar. El último domingo del mes se cuentan tiendas, talleres y fábricas; los supermercados hacen un conteo rápido de los productos de más valor (ABC) y uno total cada cuatro meses. Ayuda la mitad del personal si son hasta 4 personas y el 20 % si son más, con tiempo extra doble. Lo que rebasa la tolerancia se cobra: del faltante, 30 % a quien supervisa; de la merma, 50 %; el resto entre los demás, con tope de un mes de sueldo. Cada tres meses hay arqueo de caja chica. Lo hacen Contraloría y Auditoría o, si no existen, el dueño. Un mal clima empeora todo. Las tolerancias son estimaciones.

## Estrés y jerarquía

`src/motor/amor.ts` lleva las relaciones del dueño con cualquier empleado o directivo (`dueno` en la persona; `registro` arma el listado con las activas, los rechazos y las terminadas, aunque la persona ya no esté): 80 % de que acepte y golpe al clima de toda la empresa. `pesoDe` da el daño según qué tan cerca trabaja la persona, y `pesoAmor` lo agrava con cada relación simultánea. `insistir` da un aumento o ascenso tras un no: 5 % más, favoritismo por un año y demanda segura si la persona se va. Mientras `pesoDueno` no sea cero, solo la política salarial sube el clima.

`src/motor/cambios.ts` mueve a alguien de puesto o departamento sin ascenderlo (`destinos`). `opinion` dice antes de confirmar si quiere, si aceptaría de mala gana o si no quiere, con el riesgo de renuncia y de demanda; `cambiar` lo aplica y mueve el clima.

`src/motor/estres.ts` calcula el estrés del dueño, la dirección, las gerencias, las jefaturas y los supervisores: de dónde viene, qué provoca arriba de 85 % y de 95 %, y qué salidas hay. Los puestos de apoyo son `ger:<departamento>` y `jef:<departamento>`; Marketing y TI no tienen jefatura (`sinJef`); Auditoría (de Contraloría) y Mantenimiento (de Finanzas) solo son gerencias (`debajo`). `con` abre una dirección al tener cierto edificio, y las `opcional` no penalizan si están vacantes (`pendientes`). Cada tipo de negocio reporta a las áreas de `areas`. `dg` es la Dirección General, que se abre al llegar a la presidencia (10 tiendas o 3 fábricas).

`src/motor/planes.ts`: cuando un problema afecta a toda la compañía (dinero, clima, ventas, merma, margen, producción), la dirección del área presenta diagnóstico y medidas, y el dueño autoriza. No usa el azar y reporta el resultado a los 90 días.

`delegar` en `src/motor/conflictos.ts` le pasa un problema a alguien. Lo operativo solo va a quien supervisa el local o a una jefatura; las gerencias y direcciones ven lo estratégico (`estrategico`: demandas, equipo caro y relaciones con un directivo). En el corporativo (`corporativo`) el caso va directo a la gerencia o dirección a la que reporta la persona y sube por `arribaDe`; al dueño solo le llegan los pleitos entre direcciones (`directores`). `acierto` da la probabilidad de que salga bien según habilidad, estrés y tipo de asunto. Al dueño le llega como mucho un asunto delegable por semana; los demás los toma esa persona sola, igual que cuando él elige no ser consultado (`rh.delega` para todos, `solo` por persona) o deja vencer el plazo.

## Instalar y jugar sin conexión

`dist` es para la web propia. Los dibujos del mapa y de los interiores van en `dist/dibujos`, con su huella en el nombre: `src/sw.js` guarda cada uno una sola vez y, en una versión nueva, baja solo los que cambiaron.

En una web propia (Netlify, por ejemplo) el juego se instala desde el navegador y abre sin internet. `src/sw.js` guarda los archivos, `src/ui/Instalar.tsx` pone el botón y `vite.config.ts` cambia la versión en cada compilación. Hay que subir **toda** la carpeta `dist`. En el visor de Claude y en la app de Android se desactiva solo. Íconos: `arte/icono.py`.

## Publicar

Fin de año, reinversiones y deseos personales: `src/motor/posada.ts`, `src/motor/reinversion.ts` y `src/motor/gustos.ts`; sus pantallas están en `src/ui/Invertir.tsx`.

Antes de publicar, actualiza `src/novedades.json` (cambia `id` para que se muestre una vez a cada persona y deja en `lista` solo los cambios de esta publicación, sin los anteriores). `./publicar.sh` compila y sube `dist` a la rama `gh-pages`. GitHub Pages la muestra en https://lemursoft75.github.io/emporio/.

## Fábrica y centro por dentro

`src/ui/Planta.tsx` reparte al personal y mueve la banda según `marcha` (produce, avería o parada). Los planos están en `src/ui/lugares.ts`; las seis fábricas comparten cuarto y solo cambian las máquinas. Lo que ya no se ofrece (zapatos, bolsos) usa la base. Los dibujos salen de `arte/interior.py`.

El supermercado (`SUPERMERCADO` en `lugares.ts`, `reparteSuper` y `compradores` en `Interior.tsx`) tiene cuatro cajas; solo se paga en las que tienen quien cobre.

Los seis talleres comparten cuarto (`TALLER`; `MESA` recorta lo que cambia) y la granja usa `GRANJA`. En el taller solo aparecen clientes si les vende a los vecinos.

## Primer negocio

En el juego libre se empieza con tienda o con taller (`empezarTaller` pone `g.inicio`). El dueño cuenta como una persona en el taller donde trabaja. `zona` en `TALLER` ajusta cuánto compran los negocios vecinos: está calibrado para que los seis talleres sobrevivan tres años fuera de Cancún con la mitad prestada.

## De taller a fábrica

Una fábrica nace de un taller del mismo giro (`giroDe`). `requisitosFabrica` pide en la ciudad un taller con 12 meses, 70 % de su tope vendido y ganancia en los últimos 6; `cotizarFabrica` calcula valor, préstamo (máximo la mitad) y lo necesario para arrancar; `abrirFabrica` pasa gente y mercancía y cierra el taller. Con el giro ya dominado, la siguiente fábrica no pide otro taller. Los números están en `MUDANZA`. El rival conserva la regla de 10 tiendas y 10 millones.

## Supermercado y giros

Un supermercado es una `tienda` con `sup`: pasillos que compran y venden solos, y cuenta como `SUPER.tiendas` en `cuantas` y `sanas`. `abrirSuper` recibe cinco tiendas de la ciudad, pasa gente y mercancía y crea el crédito de obra (`g.obras`). `estimarSuper` calcula lo que dejaría y lo que les quita a las demás tiendas. Si existe `src/arte/super.webp` el mapa lo usa; si no, dibuja una nave sencilla. Qué se ofrece en cada negocio está en `EN_TIENDA`, `EN_SUPER`, `EN_FABRICA`, `EN_TALLER` y `EN_GRANJA`.

## Bolsa

La oficina tiene dos tamaños (`D.OFICINA_CHICA`, `corporativo.ts`): la pequeña (`Empresa.chica`) sirve con hasta 2 gerencias y 4 auxiliares y sin direcciones, da 40 % de la ayuda y se amplía en el mismo lugar.

`tamano` (en `motor.ts`) decide si hay tamaño para el corporativo y la Bolsa: 10 tiendas, 3 supermercados o una fábrica (`D.TAMANO`), o una combinación que sume lo mismo. Para transformar la sociedad solo cuentan los que ganan dinero. Lo demás (figura legal, auditoría, gobierno corporativo, reportes) está en `bolsa.ts`. El corporativo también se puede abrir en cuanto hay alguien en una dirección; la Bolsa sigue pidiendo tamaño. Con corporativo se abre la Dirección de Finanzas.

## Ingeniería industrial

`src/motor/industrial.ts` registra cada día cuánto pudo producir una planta, cuánto produjo y qué se lo impidió (`e.ind`, y por mes en `e.indH`). De ahí salen OEE, takt, Pareto, costo unitario, MRP, las mejoras (`D.MEJORAS`) y la evaluación de una fábrica. Los defectos cambian el consumo de materia prima y proceso alrededor de `D.INGENIERIA.defecto`, que ya estaba en el costo. La pantalla es `src/ui/Ingenieria.tsx`; la sección del reporte está en `hojas.ts`.

En las actividades de clase, `negocio: 'taller'` se agrega al código solo cuando hace falta: los códigos anteriores conservan su identificador. `gemela` crea la otra mitad del grupo.
