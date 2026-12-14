# Profy - Frontend

Aplicación web desarrollada como Trabajo Final Integrador para la **Tecnicatura Universitaria en Programación (UTN)**.

**Profy** es una plataforma web diseñada para conectar estudiantes con profesores particulares. La aplicación se integra con una API RESTful y cuenta con autenticación basada en roles mediante JWT, verificación de cuentas por correo electrónico, recuperación de contraseña, validaciones de reglas de negocio, catálogo con filtros de búsqueda, visualización de estadísticas interactivas y un panel de administración con operaciones ABM, paginación y exportación de reportes en formatos **PDF** y **Excel (`.xlsx`)**.

---

## Enlaces del proyecto

- **Aplicación desplegada (Vercel):** https://proyecto-final-integrador-five.vercel.app/
- **API Backend (Render):** https://profy-backend.onrender.com
- **Repositorio:** https://github.com/reniturani/proyecto-final-integrador

---

## Tecnologías utilizadas

### Core y UI
- **React 19** (`^19.3.1`) y **React DOM** (`^19.3.1`)
- **Vite** (`^8.3.4`) como empaquetador y servidor de desarrollo
- **React Router** (`^8.5.0`)
- **CSS3** (hojas de estilo modulares por vista y sección)

### Visualización de datos y exportación de reportes
- **Chart.js** (`^4.6.2`) y **React-Chartjs-2** (`^6.0.0`) para gráficos estadísticos en el panel de control
- **jsPDF** (`^4.2.1`) y **jsPDF-AutoTable** (`^5.0.9`) para generación de reportes en PDF
- **SheetJS (`xlsx`)** (`^0.18.5`) para exportación de planillas en Excel (`.xlsx`)

### Calidad de código y testing
- **Vitest** (`^5.1.2`), **jsdom** (`^31.0.1`) y **React Testing Library** (`^16.3.3`) para tests unitarios y de integración
- **Playwright** (`^1.65.2`) y **pg** (`^8.23.1`) para pruebas End-to-End (E2E) sobre el flujo completo con base de datos
- **ESLint** (`^10.13.0`) para análisis estático y control de sintaxis

---

## Estructura del proyecto

frontend/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/                                     # Imágenes y recursos gráficos
│   │   ├── hero.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── components/                                 # Componentes reutilizables de interfaz
│   │   ├── Footer.jsx
│   │   └── Navbar.jsx
│   ├── pages/                                      # Vistas principales de la aplicación
│   │   ├── Aprender.jsx
│   │   ├── Bienvenida.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Estudiantes.jsx
│   │   ├── Login.jsx
│   │   ├── Materias.jsx
│   │   ├── Miperfil.jsx
│   │   ├── PerfilProfesor.jsx
│   │   ├── Profesores.jsx
│   │   ├── QuienesSomos.jsx
│   │   ├── RecuperarPassword.jsx
│   │   ├── RegistroEstudiante.jsx
│   │   ├── RegistroProfesor.jsx
│   │   └── RestablecerPassword.jsx
│   ├── services/                                   # Cliente HTTP, servicios de API y catálogos
│   │   ├── api.js
│   │   ├── carrerasPorInstitucion.js
│   │   ├── estudiantes.js
│   │   ├── instituciones.js
│   │   ├── materias.js
│   │   └── profesores.js
│   ├── styles/                                     # Estilos específicos por sección
│   │   ├── aprender.css
│   │   ├── materias.css
│   │   ├── perfiles.css
│   │   └── registros.css
│   ├── tests/                                      # Pruebas automatizadas
│   │   ├── e2e/
│   │   │   ├── estudiantes.e2e.spec.js
│   │   │   ├── materias.e2e.spec.js
│   │   │   ├── profesores.e2e.spec.js
│   │   │   ├── recuperar-password.e2e.spec.js
│   │   │   ├── seguridad-dashboard.e2e.spec.js
│   │   │   └── sincronizacion-pestanas.e2e.spec.js
│   │   ├── integration/
│   │   │   ├── auth.integration.test.jsx
│   │   │   ├── catalogo.integration.test.jsx
│   │   │   ├── dashboard.integration.test.jsx
│   │   │   ├── estudiantes.integration.test.jsx
│   │   │   ├── materias.integration.test.jsx
│   │   │   └── profesores.integration.test.jsx
│   │   ├── unit/
│   │   │   ├── api.unit.test.js
│   │   │   ├── estudiantes.unit.test.js
│   │   │   └── profesores.unit.test.js
│   │   └── setup.js
│   ├── utils/                                     # Funciones auxiliares y validaciones
│   │   ├── validacionesEstudiantes.js
│   │   ├── validacionesMaterias.js
│   │   └── validacionesProfesor.js
│   ├── App.css                                    # Estilos globales de layout
│   ├── App.jsx                                    # Componente raíz, control de sesión y navegación
│   ├── index.css                                  # Reglas base y variables de diseño
│   └── main.jsx                                   # Punto de entrada de React
├── .env.example                                   # Plantilla de variables de entorno
├── eslint.config.js
├── index.html
├── package.json
├── playwright.config.js
├── pnpm-lock.yaml
└── vite.config.js

---

## Arquitectura y funcionalidades principales

### 1. Comunicación con la API y autenticación (`api.js` y `App.jsx`)
- **Cliente HTTP centralizado (`apiFetch`):** gestiona las peticiones hacia `VITE_API_URL`, adjunta automáticamente el encabezado `Authorization: Bearer <token>` cuando existe una sesión activa en `localStorage` y normaliza los errores HTTP del servidor.
- **Control de acceso por rol:** diferencia permisos y navegación para **visitantes**, **estudiantes**, **profesores** y **administrador**.
- **Activación y recuperación de cuentas:** intercepta los parámetros de consulta en la URL (`/?verifyToken=<token>` y `/?resetToken=<token>`) para activar cuentas recién registradas o redirigir al formulario de restablecimiento de contraseña.

### 2. Sección pública
- **`Bienvenida`:** portada institucional con presentación de la plataforma y accesos directos al registro de estudiantes o profesores e inicio de sesión.
- **`Quiénes somos`:** información general sobre el propósito y funcionamiento de Profy.
- **`Aprender`:** catálogo interactivo para explorar profesores verificados, filtrar por **materia** y **modalidad** (`Virtual`, `Presencial`, `Mixta`) y visualizar tarifas por hora. Una vez ingresado como estudiante, se puede contactar directamente al docente vía correo electrónico.

### 3. Registro, login y recuperación de contraseña
- **`Login`:** inicio de sesión discriminado por tipo de usuario (`estudiante`, `profesor` o `administrador`) con validación de cuentas verificadas.
- **`RegistroEstudiante` y `RegistroProfesor`:** formularios de alta con validaciones de negocio en tiempo real (`validacionesEstudiantes.js` y `validacionesProfesor.js`), normalización automática de textos, autocompletado de instituciones y carreras, selección múltiple de materias y aviso de verificación por correo.
- **`RecuperarPassword` y `RestablecerPassword`:** flujo completo de solicitud de recuperación por correo electrónico y actualización de contraseña mediante token temporal (con expiración de 15 minutos) o código manual.

### 4. Perfiles de usuario
- **`Miperfil` y `PerfilProfesor`:** vistas diferenciadas según el rol autenticado que permiten consultar la ficha personal/profesional, alternar a modo edición, actualizar materias, formación académica, experiencia o contraseña y persistir los cambios en el servidor.

### 5. Panel de administración (rol `administrador`)
- **`Dashboard`:** panel de control con métricas en tiempo real (profesores, materias disponibles, estudiantes registrados y tarifa promedio por hora), gráficos de barras (*Profesores por Materia*) y torta (*Distribución por Modalidad*), y accesos rápidos a cada módulo de gestión.
- **`Profesores`, `Materias` y `Estudiantes`:** módulos ABM completos con:
  - Búsqueda con **debounce de 300 ms** para optimizar consultas a la API.
  - Filtros específicos, ordenamiento ascendente/descendente y **paginación** configurable.
  - Modales de alta, visualización y edición con validaciones.
  - Eliminación con confirmación previa.
  - Exportación de listados filtrados a **PDF** (`Profy_<Entidad>_<fecha>.pdf`) y **Excel** (`Profy_<Entidad>_<fecha>.xlsx`).

---

## Requisitos previos

- **Node.js** (versión 18 o superior)
- **pnpm** (recomendado para mantener sincronizado `pnpm-lock.yaml` en despliegues con Vercel) o **npm**

---

## Instalación y ejecución en local

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/reniturani/proyecto-final-integrador.git]
   ```

2. **Ingresar a la carpeta del frontend:**
   ```bash
   cd proyecto-final-integrador/frontend
   ```

3. **Instalar las dependencias:**
   ```bash
   pnpm install
   ```
   *(Alternativamente, podés ejecutar `npm install` si trabajás solo en local sin modificar dependencias).*

4. **Configurar las variables de entorno:**
   Crear un archivo `.env` en la raíz de `frontend/` a partir de `.env.example` y definir la URL del backend:
   ```env
   VITE_API_URL=http://localhost:3000
   ```

5. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   La aplicación quedará disponible en `http://localhost:5173`.

---

## Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta el servidor local de desarrollo con Vite en el puerto `5173`. |
| `npm run build` | Compila y optimiza la aplicación para producción en la carpeta `dist/`. |
| `npm run preview` | Previsualiza localmente la build de producción generada. |
| `npm run lint` | Ejecuta ESLint sobre todo el proyecto para detectar errores o advertencias. |
| `npm test` | Ejecuta la suite completa de tests unitarios y de integración con Vitest. |
| `npm run test:watch` | Ejecuta Vitest en modo interactivo (*watch*) durante el desarrollo. |
| `npm run test:e2e` | Ejecuta las pruebas End-to-End con Playwright (requiere `backend/.env` configurado). |

---

## Estrategia y cobertura de pruebas (Frontend)

La carpeta `src/tests/` estructura las pruebas automatizadas en tres niveles, cubriendo las entidades principales (**Profesores**, **Materias**, **Estudiantes**) y los **módulos transversales**:

### 1. Tests Unitarios (`src/tests/unit/`)

- **Profesores (`RegistroProfesor.jsx`, `PerfilProfesor.jsx`, `validacionesProfesor.js`):**
  - Validación de datos personales: rechazo de nombres y apellidos con números, símbolos, palabras de prueba (`asdf`, `qwerty`, `test`, `admin`) o más de 2 letras iguales consecutivas; validación de formato de email y bloqueo de edición en la cuenta demo (`profesor.prueba@profy.com`); contraseña con mínimo 8 caracteres y coincidencia exacta.
  - Reglas de negocio docentes: `precio_hora > 0` con incremento entero (`step="1"`) y redondeo sin decimales `.00`; validación de `presentacion` (entre 30 y 500 caracteres, mínimo 5 palabras, aceptación de abreviaturas técnicas como `sql`, `html`, `css`, `js`, `jwt` y rechazo de frases de estudiante); experiencia laboral condicional (`>= 15` caracteres y 3 palabras válidas); formación académica con mínimo 4 caracteres reales y sin títulos duplicados entre categorías.
  - Helpers y utilidades: capitalización con `normalizarTexto` y `formatearNombre`, filtrado de sugerencias en `instituciones.js` y `carrerasPorInstitucion.js`, cálculo de iniciales del avatar y mapeo de columnas/filas para exportación a PDF y Excel.

- **Materias (`Materias.jsx`, `validacionesMaterias.js`):**
  - Validación de nombres de materia: comprobación de que el valor sea una cadena de texto, eliminación de espacios externos, exigencia de un mínimo de 3 caracteres y aceptación de letras, números, espacios y caracteres permitidos (`+`, `-`, `/`, `(`, `)` y `.`).
  - Detección de materias duplicadas mediante comparación de nombres sin distinguir mayúsculas y minúsculas ni espacios externos. Durante la edición se excluye de la comparación el ID de la materia actual.
  - Helpers de exportación: `mapearFilasMateriasPDF` y `mapearFilasMateriasExcel`, que preparan los registros y completan los valores faltantes para generar los reportes.

- **Estudiantes (`RegistroEstudiante.jsx`, `Miperfil.jsx`, `validacionesEstudiantes.js`):**
  - Validación de datos personales, formato de correo electrónico y bloqueo en cuenta de demostración, contraseña de mínimo 8 caracteres con confirmación, longitud y coherencia de la presentación, helpers de texto/iniciales de avatar y formateo de registros para reportes PDF y Excel.

- **Cliente HTTP (`services/api.js`):**
  - Inclusión automática del encabezado `Authorization: Bearer <token>` cuando existe sesión activa en `localStorage`, normalización de la URL base y propagación del mensaje de error y código HTTP del servidor cuando la respuesta no es `ok`.

### 2. Tests de Integración (`src/tests/integration/`)

- **Profesores (`RegistroProfesor.jsx`, `PerfilProfesor.jsx`, `Profesores.jsx`):**
  - Registro: bloqueo de envío sin al menos 1 materia seleccionada, visualización de errores y limpieza del formulario tras un alta exitosa.
  - Perfil docente: alternancia entre vista lectura y edición, descarte de cambios sin llamar a la API al presionar *Cancelar* y persistencia vía `PUT` al guardar.
  - Panel Administrador: búsqueda con debounce de 300 ms, precarga de materias tildadas al editar (`GET /api/profesores/:id/materias`) con redondeo de `precio_hora`, confirmación de baja con `window.confirm` y disparos de `jsPDF`/`autoTable` y `XLSX.writeFile` respetando filtros activos.

- **Materias (`Materias.jsx` y componentes consumidores):**
  - Renderizado del listado paginado y navegación mediante los controles *Página Anterior* y *Página Siguiente*, con actualización del número de página y estado de los botones según corresponda.
  - Búsqueda con debounce de 300 ms: comprueba que no se realicen consultas por cada tecla y que se envíe una única consulta cuando el usuario deja de escribir.
  - Gestión ABM: apertura de los modales de alta y edición, envío de los datos correspondientes a los servicios `crearMateria` y `actualizarMateria`, y actualización de la tabla luego de guardar los cambios.
  - Exportaciones: comprobación de la generación de reportes PDF mediante `jsPDF` y `autoTable`, y Excel mediante `XLSX`, incluyendo únicamente los registros filtrados y sus respectivos encabezados.
  - Componentes consumidores: verifica que las materias disponibles se carguen correctamente y se propaguen a los selectores y listados de `RegistroProfesor.jsx`, `PerfilProfesor.jsx`, `Profesores.jsx` y `Aprender.jsx`.

- **Estudiantes (`RegistroEstudiante.jsx`, `Miperfil.jsx`, `Estudiantes.jsx`):**
  - Registro: alertas de validación y bloqueo de `POST` ante contraseñas no coincidentes o campos faltantes, y confirmación visual de alta exitosa.
  - Perfil: carga inicial en modo lectura, habilitación de edición, reversión de cambios al cancelar y guardado en backend al confirmar.
  - Panel Administrador: tabla paginada, buscador con debounce de 300 ms, gestión ABM desde modal y exportación a PDF y Excel.

- **Módulos Transversales (`App.jsx`, `Login.jsx`, `RecuperarPassword.jsx`, `RestablecerPassword.jsx`, `Aprender.jsx`, `Dashboard.jsx`):**
  - Manejo de parámetros URL: verificación automática de cuenta al montar con `?verifyToken=...` con redirección a `Login`, y apertura de `RestablecerPassword` con el token precargado al montar con `?resetToken=...`.
  - Sincronización entre pestañas: reacción ante eventos `storage` (`cuentaVerificada`, `token`, `usuarioId`) para actualizar carteles de confirmación e inicio/cierre de sesión en tiempo real.
  - Recuperación de contraseña, filtrado combinado en el catálogo `Aprender.jsx` y renderizado de métricas y gráficos en `Dashboard.jsx`.

### 3. Tests End-to-End (`src/tests/e2e/`)

- **Profesores:**
  - *Onboarding y perfil docente:* registro completo en `RegistroProfesor`, verificación de bloqueo en `Login` antes de activar la cuenta, activación vía `/?verifyToken=<token>`, inicio de sesión, edición de presentación, formación, experiencia y materias en `PerfilProfesor`, y comprobación de persistencia en PostgreSQL tras recargar (`F5`).
  - *Administración y reportes:* inicio de sesión como administrador, alta/edición de profesor con materias asignadas, verificación de checkboxes persistidos al reabrir edición y descarga real de archivos `.pdf` y `.xlsx`.

- **Materias:**
  - *Ciclo ABM completo:* inicio de sesión como administrador, creación de materia nueva, filtrado por nombre, verificación de disponibilidad tanto en el catálogo `Aprender` como en el formulario de edición de `Profesores`, edición de nombre, descarga de reportes `.pdf` y `.xlsx`, y eliminación del registro de prueba.

- **Estudiantes:**
  - *Onboarding, perfil y búsqueda:* registro en `RegistroEstudiante`, bloqueo previo a verificación, activación por URL, edición de perfil en `Miperfil` con persistencia tras `F5` y búsqueda filtrada de profesores por materia y modalidad en `Aprender`.
  - *Administración:* gestión ABM completa (alta, búsqueda, edición y baja) en `Estudiantes` y descarga de reportes PDF y Excel.

- **Flujos transversales y seguridad:**
  - *Recuperación de contraseña de punta a punta:* solicitud desde Login, apertura de /?resetToken=<token>, actualización de contraseña e inicio de sesión con las nuevas credenciales.
  - *Sincronización real entre dos pestañas:* activación de cuenta e inicio de sesión en una pestaña con reflejo automático en la pestaña abierta previamente sin recargar.
  - *Seguridad de rutas y Dashboard:* bloqueo y redirección ante intentos de acceso sin sesión o con rol no autorizado a las vistas de administración, y validación de carga completa de gráficos estadísticos como administrador.

---

## Autoras

- **Renata Turani**
- **Alma Maitena Gomez Surop**