# Web pública (Pablo Fitness)

Página para captar clientes. Es independiente de la app de gestión: un solo
archivo `index.html` con sus fotos en `img/`, sin nada que instalar.

## Qué falta rellenar

1. **WhatsApp:** en `index.html`, al final, `const WHATSAPP = "";` → pon tu número
   con prefijo y sin espacios, por ejemplo `"34600111222"`.
2. **Texto "Sobre mí":** es un borrador; cámbialo por tu historia y tu formación.
3. **Aviso legal y política de privacidad:** obligatorios en España para una web
   de negocio (LSSI y RGPD). Hay que añadir esas dos páginas antes de anunciarla.

## Cómo publicarla (Vercel, gratis)

En Vercel: Add New → Project → este mismo repositorio → en "Root Directory"
elige `web` → Framework: "Other" → Deploy. Queda como un proyecto aparte de la
app, y luego se le puede poner un dominio propio (por ejemplo pablofitness.es).

## Fotos

- `img/hero.jpg` y `img/pablo.jpg`: fotos del gimnasio teñidas en rojo y negro.
- `img/app-*.jpg`: capturas de la app con clientes de ejemplo.
