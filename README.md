# 🛡️ Trace-Architect: AI-Powered Sequence Mapper

Trace-Architect es una herramienta de visualización que transforma logs crudos y complejos de Azure Application Insights en diagramas de secuencia interactivos y profesionales. Su objetivo es proporcionar una visión clara y un análisis rápido del flujo de una transacción a través de múltiples microservicios.

Este proyecto fue construido como un hobby, explorando las capacidades de la IA para generar y refactorizar código, y está pensado para ser software libre.

![Showcase del Visor de Trace-Architect](showcase.png)

---

## ✨ Características

- **Parser de Logs con CLI:** Una herramienta de línea de comandos en Node.js/TypeScript que procesa exportaciones de logs de Azure en formato `.csv`.
- **Lista Dinámica de Trazas:** La aplicación web detecta automáticamente todos los diagramas procesados y los muestra en una lista.
- **Lienzo Interactivo:** Un visor de diagramas de secuencia pannable (arrastrable) y con zoom, construido con Vue 3 y Konva.js para un alto rendimiento.
- **Layout Basado en Tiempo:** Los pasos del diagrama se posicionan verticalmente según su marca de tiempo real, ofreciendo una vista cronológica precisa del flujo.
- **Panel Inspector con Análisis:** Al seleccionar una traza, un panel lateral muestra un análisis automático, destacando el "cuello de botella" (el paso más lento) y un resumen de errores.
- **Pasos Clicables:** Cada paso en el diagrama es interactivo. Al hacer clic, el panel Inspector muestra los detalles específicos de esa llamada.
- **Tema Oscuro Profesional:** Una interfaz de usuario moderna inspirada en herramientas de observabilidad líderes en la industria.

---

## 📂 Estructura del Proyecto

El proyecto está dividido en dos componentes principales:

- **/cli-parser:** La herramienta de línea de comandos escrita en Node.js y TypeScript. Su función es leer los archivos `.csv` de Application Insights y convertirlos al formato `.json` que el visor web puede entender.
- **/web-viewer:** La aplicación web escrita en Vue.js y TypeScript. Se encarga de leer los archivos `.json` y renderizar los diagramas de secuencia interactivos.

---

## 🚀 Cómo Usarlo

Sigue estos pasos para ejecutar el proyecto en tu máquina local.

### 1. Procesar los Logs

Primero, necesitas convertir tus logs de Azure al formato correcto.

- **Navega al directorio del parser:**
  ```bash
  cd trace-architect/cli-parser
  ```
- **Instala las dependencias:**
  ```bash
  npm install
  ```
- **Ejecuta el parser:**
  Pasa la ruta de uno o más archivos `.csv` como argumentos. El script procesará cada archivo y generará los `.json` de salida, además de un `index.json`, en la carpeta `trace-architect/web-viewer/public`.

  ```bash
  # Ejemplo usando los logs del proyecto
  npm start -- ../../examples_traces/query_data_\(6\).csv ../../examples_traces/query_data_\(7\).csv
  ```

### 2. Ejecutar el Visor Web

Una vez que los logs han sido procesados, puedes iniciar la aplicación web.

- **Navega al directorio del visor:**
  ```bash
  cd trace-architect/web-viewer
  ```
- **Instala las dependencias:**
  ```bash
  npm install
  ```
- **Inicia el servidor de desarrollo:**
  ```bash
  npm run dev
  ```
- Abre tu navegador y ve a la dirección que te indique la terminal (normalmente `http://localhost:5173`).

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

**MIT License**

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
