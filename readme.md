# Profy

Trabajo Final Integrador desarrollado para la **Tecnicatura Universitaria en Programación (UTN FRBB)**.

**Profy** es una plataforma web diseñada para centralizar la oferta y demanda de clases particulares, vinculando estudiantes con profesores según sus necesidades académicas. A través de un sistema de autenticación mediante JWT, verificación de cuentas por correo electrónico, validación con Google reCAPTCHA y control de acceso diferenciado por roles, ofrece herramientas específicas para cada perfil:

- **Estudiantes:** registro con verificación de correo, inicio de sesión, gestión de su perfil personal y materias de interés, exploración del catálogo docente con filtros combinados por materia y modalidad, consulta de perfiles y contacto directo vía correo electrónico.
- **Profesores:** registro con verificación de correo, gestión de su perfil profesional, configuración de tarifas por hora, modalidad de dictado (`Virtual`, `Presencial`, `Mixta`), materias asociadas, experiencia laboral y formación académica con autocompletado de instituciones y carreras.
- **Administradores:** panel de control (`Dashboard`) con métricas en tiempo real y gráficos estadísticos interactivos, gestión completa (ABM) de profesores, materias y estudiantes con búsqueda con debounce, ordenamiento y paginación, y exportación de reportes filtrados en formatos **PDF** y **Excel (`.xlsx`)**.

---

## Enlaces del proyecto

- **Aplicación Web (Vercel):** https://proyecto-final-integrador-five.vercel.app/
- **API Backend (Render):** https://profy-backend.onrender.com
- **Repositorio:** https://github.com/reniturani/proyecto-final-integrador

---

## Estructura del repositorio

El proyecto está organizado en dos aplicaciones principales, cada una con su propia documentación técnica e instrucciones de instalación y ejecución:

- **[`frontend/`](./frontend/README.md):** aplicación SPA desarrollada con React 19, Vite y React Router. Incluye las vistas públicas, formularios con validaciones de reglas de negocio y Google reCAPTCHA, activación y recuperación de cuenta por URL, sincronización de sesión entre pestañas, edición de perfiles, catálogo de búsqueda, gráficos estadísticos y panel de administración con exportación a PDF y Excel (`.xlsx`).
- **[`backend/`](./backend/README.md):** API RESTful construida con Node.js, Express y Sequelize ORM sobre PostgreSQL. Gestiona los modelos relacionales (incluyendo asociaciones N:M), autenticación basada en roles con JWT, encriptación de contraseñas con bcrypt, verificación de cuentas y recuperación de contraseña mediante correos transaccionales con Brevo, validación de Google reCAPTCHA, endpoints de estadísticas y listados con paginación, búsqueda y filtros.

---

## Tecnologías principales

### Frontend
- **Core y enrutamiento:** React 19, Vite y React Router
- **Estilos:** CSS3 modular por vista y sección
- **Visualización y reportes:** Chart.js (`react-chartjs-2`), jsPDF, jsPDF-AutoTable y SheetJS (`xlsx`)
- **Seguridad y calidad:** Google reCAPTCHA (`react-google-recaptcha`) y ESLint

### Backend
- **Servidor y API:** Node.js y Express
- **Base de datos y ORM:** PostgreSQL (Neon) y Sequelize ORM
- **Autenticación y seguridad:** JSON Web Tokens (JWT), bcrypt y validación de Google reCAPTCHA
- **Servicios externos:** Brevo (envío de correos transaccionales de verificación y recuperación de contraseña)

### Testing automatizado
- **Frontend:** Vitest, jsdom y React Testing Library (tests unitarios y de integración) + Playwright (tests End-to-End con persistencia real en PostgreSQL)
- **Backend:** Vitest y Supertest (tests unitarios de servicios/middlewares y tests de integración de endpoints REST)

---

## Documentación detallada

Para consultar los requisitos previos, configuración de variables de entorno, endpoints disponibles, estrategia de pruebas y pasos para ejecutar el proyecto en local, ingresar a cada guía:

- [Documentación del Frontend](./frontend/README.md)
- [Documentación del Backend](./backend/README.md)

---

## Autoras

- **Renata Turani**
- **Alma Maitena Gomez Surop**