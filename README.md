# SkillMap Tracker

Gestor de rutas de aprendizaje y bitácora personal para web y Android. Incluye tres mapas de ejemplo con progreso de muestra. La interfaz usa Vue 3, Vite, Tailwind CSS y Lucide. LocalForage guarda los mapas y las grabaciones en IndexedDB en el dispositivo.

## Ejecutar en local

Con Node.js 20.19 o superior y npm, abre una terminal en la raíz del repositorio.

~~~bash
npm install && npm run dev
~~~

Abre la dirección que muestra Vite. Para reproducir la instalación del archivo de bloqueo puedes usar `npm ci`. Para probar la versión de producción y su caché sin conexión, ejecuta lo siguiente.

~~~bash
npm test
npm run build
npm run preview
~~~

La versión web de producción descarga los archivos necesarios en la primera visita. Una vez completada esa descarga, se puede recargar y estudiar sin conexión. Usa HTTPS o localhost para el micrófono, el portapapeles y el service worker. Los mapas y las grabaciones del APK también funcionan sin conexión. El dictado en español de Colombia depende del servicio de reconocimiento disponible en el dispositivo y puede requerir internet.

## Importar una ruta

En **Importar desde IA**, copia el prompt maestro, sustituye el objetivo y úsalo con tu asistente de IA. Pega la respuesta en el editor o sube un archivo Markdown. La vista previa muestra los módulos, temas, objetivos y subtareas antes de guardar.

~~~markdown
# Python Esencial para Ingeniería

## 1. Fundamentos

### Colecciones y diccionarios
> Agrupa mediciones por sensor y calcula su promedio.
- [x] Crear una lista de mediciones
- [ ] Agrupar las muestras por sensor
- Explicar el resultado con un ejemplo
~~~

Usa un título principal por archivo. Cada encabezado de nivel dos abre un módulo y cada encabezado de nivel tres abre un tema estudiable. Las citas consecutivas forman su objetivo. Se admiten listas con guion, asterisco o signo más y casillas con `x` o `X`. El parser omite los bloques de código cercados.

Por defecto, un título coincidente activa la fusión. También puedes elegir una habilidad de destino. Los módulos y temas se comparan por título dentro de su grupo, ignorando mayúsculas, espacios extra y numeración inicial. La fusión añade módulos, temas y subtareas nuevos y conserva los avances y evidencias existentes.

## Estudiar y respaldar

- En **Mapa de ruta**, abre un tema para marcar su dominio, completar subtareas, dictar o escribir tu explicación, grabar notas de voz de hasta dos minutos y guardar código. Toca el título o la flecha de una subtarea para guardar su propia explicación, grabaciones y código. La casilla solo cambia su estado. Los cambios se guardan automáticamente. Android usa el reconocedor nativo. En web, el dictado requiere un navegador con Web Speech API.
- El progreso de cada módulo y habilidad es el promedio de sus temas. Los pesos son 0 para pendiente, 30 para en estudio, 70 para practicado y 100 para dominado.
- **Modo enfoque** reúne los tres primeros temas pendientes en orden de mapa, módulo y tema. Muestra también los repasos que vencen a los 7 y 30 días del dominio. Registra cada repaso desde el detalle. El temporizador alterna periodos de estudio de 25 minutos con descansos de 5 minutos, que puedes iniciar o pausar.
- **Exportar Markdown** guarda la estructura del mapa, sus objetivos, casillas y las notas de cada subtarea. Los enlaces de audio llevan la grabación integrada y algunos lectores de Markdown los bloquean. La importación de Markdown solo lee la estructura, los objetivos y las casillas. Para transferir progreso, explicaciones, código, grabaciones y apariencia, usa **Respaldo de datos**. El JSON incluye el audio codificado en base64. La restauración muestra el número de mapas y pide confirmar el reemplazo. En Android, las exportaciones abren el menú para compartir o guardar el archivo.
- En Android, Atrás vuelve de la subtarea al tema y del tema al mapa. También cierra los menús y la búsqueda antes de volver a Inicio. Desde Inicio minimiza la aplicación.
- En móvil, el botón de menú superior da acceso al respaldo y al modo claro. El navegador y el APK mantienen almacenes propios. Usa un respaldo para mover tu trabajo entre ellos.

## Generar el APK con GitHub Actions

1. Sube este proyecto al repositorio. El flujo **SkillMap-APK** se ejecuta al enviar cambios a `main`. También se puede iniciar desde **Actions → SkillMap-APK → Run workflow** cuando el flujo existe en la rama predeterminada.
2. Abre la ejecución completada y descarga **SkillMap-APK** en **Artifacts**. Descomprime el ZIP para obtener `app-debug.apk`.
3. Transfiere el APK a Android y ábrelo para instalarlo. Android puede pedir autorización para instalar aplicaciones desde la fuente elegida. Permite el micrófono al utilizar la voz.

El flujo utiliza Node 20, Temurin 21, la plataforma Android 35 y Build Tools 35.0.0 del SDK del runner. Capacitor genera el proyecto con el identificador `com.skillmap.tracker`, el nombre `SkillMap` y el contenido de `dist`. El script de permisos prepara el manifiesto antes de sincronizar los plugins.

Para compilar en un equipo con ese SDK, Java 21 y `ANDROID_HOME` configurados:

~~~bash
npm ci
npm run android:prepare
cd android
chmod +x gradlew
./gradlew assembleDebug
~~~

El resultado queda en `android/app/build/outputs/apk/debug/app-debug.apk`. Es una compilación de depuración para pruebas en dispositivo.
