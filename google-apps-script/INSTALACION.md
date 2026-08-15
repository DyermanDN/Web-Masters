# Conectar los leads con Google Sheets

1. Crea o abre la hoja de cálculo donde guardarás los postulantes.
2. En la hoja entra a **Extensiones → Apps Script**.
3. Reemplaza el contenido de `Code.gs` por el archivo `Code.gs` de esta carpeta y guarda.
4. En Apps Script selecciona **Implementar → Nueva implementación → Aplicación web**.
5. Configura **Ejecutar como: Yo** y **Quién tiene acceso: Cualquier persona**.
6. Autoriza el acceso y copia la URL que termina en `/exec`.
7. Pega esa URL en `js/leads-config.js`, entre las comillas de `window.OISO_LEADS_ENDPOINT`.

La pestaña **Leads** y sus encabezados se crean automáticamente con el primer registro. La comprobación y la inserción están protegidas por un bloqueo para impedir registros duplicados simultáneos.
