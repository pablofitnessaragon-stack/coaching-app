# Web pública (Pablo Fitness)

Página para captar clientes. Es independiente de la app de gestión: HTML y CSS
sin nada que instalar. Las letras y las fotos están dentro de la carpeta, así
que la web no se conecta a Google ni a nadie al abrirla (por eso no necesita
aviso de cookies).

| Archivo | Qué es |
|---|---|
| `index.html` | La web |
| `aviso-legal.html`, `privacidad.html`, `cookies.html` | Textos legales (LSSI y RGPD) |
| `estilos.css` | Colores y letras de todas las páginas |
| `img/`, `fuentes/` | Fotos y letras (Archivo y Big Shoulders Display, licencia libre OFL). Las fotos de `img/ejercicios/` son de free-exercise-db (dominio público), las mismas que usa la app |

## Antes de publicar: rellenar los huecos

Los huecos se ven en amarillo, entre corchetes. Para encontrarlos todos busca `hueco`.

1. **Textos legales:** nombre y apellidos, NIF, domicilio, email, teléfono,
   dominio y fecha (en `aviso-legal.html`, `privacidad.html`, `cookies.html`).
2. **WhatsApp:** al final de `index.html`, `const WHATSAPP = "";` → tu número con
   prefijo y sin espacios, por ejemplo `"34600111222"`.
3. **Sobre mí:** el texto de `index.html` es un borrador; cámbialo por tu historia.

Los textos legales son una plantilla razonable para un autónomo que trabaja
online, pero no son asesoramiento jurídico: conviene que los revise un gestor o
abogado, sobre todo la parte de datos de salud.

## Cómo publicarla (Vercel, gratis)

En Vercel: Add New → Project → este mismo repositorio → en "Root Directory"
elige `web` → Framework: "Other" → Deploy. Queda como un proyecto aparte de la
app y luego se le puede poner un dominio propio (por ejemplo pablofitness.es).
