# Caso S&OP — Mercado Envíos — Portafolio

Sitio estático (HTML/CSS/JS puro, sin build tools) listo para GitHub Pages.

## Estructura
```
portfolio-ml/
├── index.html
├── style.css
├── script.js
└── assets/
    ├── resultados.json   <- todos los datos del sitio viven aquí
    └── charts/
        ├── chart_capacidad.png     (real, generado en Python)
        ├── chart_venta_stock.png   (real, generado en Python)
        ├── powerbi_capacidad.png   (placeholder - reemplaza con tu captura)
        └── powerbi_staffing.png    (placeholder - reemplaza con tu captura)
```

## Cómo agregar tus propias gráficas (Python o Power BI)
1. Exporta tu gráfica como .png o .jpg.
2. Colócala en `assets/charts/`.
3. Abre `assets/resultados.json`, busca `"galeria_evidencia"` y agrega o edita una entrada:
```json
{
  "titulo": "Tu título",
  "archivo": "assets/charts/tu_imagen.png",
  "fuente": "Python",
  "descripcion": "Qué muestra esta imagen."
}
```
4. Si el archivo no existe todavía, la galería muestra un placeholder automáticamente — no rompe el sitio.

## Cómo publicar en GitHub Pages
```bash
git add .
git commit -m "Caso S&OP Mercado Envios"
git push origin main
```
Luego: Settings → Pages → Source: main / (root o /docs, según dónde lo copiaste).

## Antes de publicar
- Reemplaza los 2 links vacíos del footer (`href="#"`) con tu repo real y tu LinkedIn.
- Reemplaza los 2 placeholders de Power BI con tus capturas reales.
- Sube también tu notebook/scripts de Python al repo para dar trazabilidad a los números.
