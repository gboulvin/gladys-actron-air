# Actron Air

Aire acondicionado Actron Air (Neo, Que): zonas, consigna, modo, ventilador

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Actron Air** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta de la aplicación Actron Air (Neo o Que). La integración usa la nube de Actron (requiere internet). La contraseña se cambia una vez por un token de emparejamiento guardado en el volumen privado de la integración; la contraseña en sí nunca se conserva. El **Intervalo de actualización** fija cada cuánto se lee la nube (mínimo un minuto). **Probar la conexión** comprueba su cuenta.

## Uso

Haga clic en **Buscar** en Gladys: cada aire acondicionado y cada zona existente aparece como un dispositivo.

- **Aire acondicionado**: encendido/apagado, modo, velocidad del ventilador, temperatura objetivo, temperatura de la habitación y humedad.
- **Zona**: encendido/apagado, temperatura y temperatura objetivo.

Valores: modo 0 = auto, 1 = frío, 2 = calor, 4 = solo ventilador; ventilador 0 = auto, 1 = bajo, 2 = medio, 3 = alto. La temperatura objetivo fija la consigna de calefacción en modo calor y la de refrigeración en los demás casos. Temperaturas en Celsius.

## Escenas y paneles

- **Disparador «Modo cambiado»**: se emite cuando el modo de un aire acondicionado cambia entre dos lecturas (variable: `mode`).
- **Disparador «Sistema sin conexión»**: se emite cuando un sistema pierde la conexión con la nube.
- **Acción «Establecer el modo»**: cambia el modo de un aire acondicionado (auto, frío, calor, ventilador).
- **Acción «Actualizar los sistemas»**: lee la nube de inmediato (salida: número de sistemas).
- **Widget «Actron Air»**: temperatura de la habitación en directo, estado de cada sistema y un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-actron-air/issues).
