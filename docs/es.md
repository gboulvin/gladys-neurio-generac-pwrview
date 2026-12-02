# Neurio / Generac PWRview

Controle su monitor de energía Neurio / Generac PWRview desde Gladys: potencia en directo, energía del día y producción solar, leídas de la nube de Neurio.

## Instalación

En Gladys, abra **Integraciones** y luego la tienda de integraciones externas. Busque **Neurio / Generac PWRview** y haga clic en **Instalar**.

## Configuración

Cree una aplicación en el [portal de desarrolladores de Neurio](https://neurio.docs.apiary.io/) para obtener un **ID de cliente** y un **secreto de cliente**, e introdúzcalos en la pestaña **Configuración**. El _ID del sensor_ es opcional (se usa el primer sensor de la cuenta). Haga clic en **Probar la conexión** y añada el dispositivo desde la pestaña Descubrimiento. Se necesita Internet: los datos vienen de la nube de Neurio (sin acceso local).

## Dispositivos

Un dispositivo por sensor con cuatro características: potencia consumida (W), consumo del día (kWh), potencia generada (W) y generación del día (kWh). Los valores se leen cada _Intervalo de actualización_ segundos (300 por defecto, mínimo un minuto).

## Escenas y paneles

- **Disparador «Consumo alto»**: se activa cuando la potencia consumida supera el _umbral de consumo alto_ (una vez por cruce; 0 lo desactiva). Variables: `power`, `threshold`.
- **Acción «Actualizar las medidas de Neurio»**: lee el sensor ahora y devuelve `consumption_power`, `generation_power` y `daily_consumption`.
- **Widget «Energía Neurio»**: consumo en directo, energía del día, estado de la conexión a la nube y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-neurio-generac-pwrview/issues).
