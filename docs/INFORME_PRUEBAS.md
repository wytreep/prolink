# Informe de pruebas — ProLink

**Fecha:** 2 de diciembre de 2026
**Aplicación:** ProLink (prácticas y finanzas para estudiantes)
**Ambiente:** app con la API en producción y una cuenta de prueba real

Se probaron las tres historias de usuario del proyecto. Las capturas muestran la app funcionando con datos reales.

| Historia | Qué se probó | Resultado |
|---|---|---|
| HU-01 · Ofertas y postulación | Buscar ofertas, ver la compatibilidad y postularse | ✅ Funciona |
| HU-02 · Hoja de vida y PDF | Editar la hoja de vida y generar el PDF | ✅ Funciona |
| HU-03 · Finanzas y sin conexión | Regla 50/30/20, gasto sin internet y sincronización | ✅ Funciona |

**Inicio de sesión.** Se ingresó con la cuenta de prueba para hacer las pruebas con datos reales.

![Inicio de sesión](images/pruebas/01-login.png)

---

## HU-01 · Ofertas y postulación

**Qué se probó:** se buscaron prácticas, se abrió una oferta y se envió la postulación. La app mostró la compatibilidad con la hoja de vida y guardó la postulación.

**1. Ofertas disponibles.** La lista muestra 8 ofertas ordenadas por compatibilidad. La primera coincide al 100 % con la hoja de vida.

![Ofertas](images/pruebas/02-ofertas.png)

**2. Detalle de la oferta.** Se ven el auxilio, la modalidad, las habilidades que coinciden y el botón para postularse.

![Detalle de la oferta](images/pruebas/03-detalle-oferta.png)

**3. Postulación registrada.** La postulación queda en estado “En revisión”, con la fecha y el porcentaje de compatibilidad.

![Mis postulaciones](images/pruebas/04-postulacion.png)

**Resultado:** la búsqueda, la compatibilidad y la postulación funcionan. La postulación queda guardada y se puede consultar en “Mis postulaciones”.

---

## HU-02 · Hoja de vida y PDF

**Qué se probó:** se editó la hoja de vida (perfil, experiencia, educación y habilidades) y se generó el PDF.

**1. Hoja de vida completa.** La app calcula el porcentaje de avance. Al llenar todos los campos llegó al 100 %.

![Hoja de vida](images/pruebas/05-hoja-de-vida.png)

**2. PDF generado.** El PDF sale con los datos de la hoja de vida y el pie de ProLink.

![PDF de la hoja de vida](images/pruebas/06-pdf.png)

**Resultado:** los cambios se guardan y el PDF se genera correctamente.

---

## HU-03 · Finanzas y sin conexión

**Qué se probó:** se registró un ingreso de $2.050.000, se aplicó la regla 50/30/20 y se registró un gasto sin conexión. Después se recuperó la conexión y el gasto se sincronizó.

**1. Regla 50/30/20.** El ingreso se reparte automáticamente:

- Necesidades (50 %): **$1.025.000**
- Deseos (30 %): **$615.000**
- Ahorro (20 %): **$410.000**

![Resumen de finanzas](images/pruebas/07-finanzas.png)

**2. Registro del gasto.** El formulario permite elegir el tipo de movimiento y avisa que, si no hay internet, el dato se guarda en el dispositivo.

![Nuevo movimiento](images/pruebas/08-nuevo-movimiento.png)

**3. Gasto sin conexión.** Se registró un gasto de $200.000 sin internet. La app avisó que quedó pendiente y lo guardó en el dispositivo.

![Gasto sin conexión](images/pruebas/09-offline.png)

**4. Sincronización.** Al volver la conexión, la app mostró el aviso para sincronizar. Se envió el movimiento y desapareció el aviso de pendiente.

![Movimientos sincronizados](images/pruebas/10-sincronizado.png)

**Resultado:** el cálculo 50/30/20 es correcto y la app sigue funcionando sin internet. Los movimientos pendientes se sincronizan al recuperar la conexión.

---

## Conclusión

Las tres historias de usuario funcionan. La app se puede usar con internet y sin internet, y los datos quedan guardados. Las pruebas se hicieron con la API en producción y con la cuenta de prueba del proyecto.
