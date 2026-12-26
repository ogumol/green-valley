# Trazado de infraestructuras

En `src/map/geometry.ts` cada parcela conecta por un acceso del borde con una calle. Las intersecciones y los corredores están definidos explícitamente. En `src/map/corridors.ts` Dijkstra busca un camino en el grafo no dirigido con distancia Manhattan. Si se indican puntos intermedios, calcula los tramos en el orden introducido.

Para pasar por el cruce central oeste y después por el este, usa `0,1;1,1`.

| Eje | Valores | Significado |
|-----|---------|-------------|
| X   | 0       | Oeste       |
| X   | 1       | Este        |
| Y   | 0       | Norte       |
| Y   | 1       | Centro      |
| Y   | 2       | Sur         |

Los recorridos que comparten tramos se separan en carriles por orden de identificador. La longitud se calcula antes del desplazamiento visual en unidades del dibujo, sin escala métrica ni precios implícitos. Si falta una ubicación, el acuerdo permanece y el trazado se oculta. La siguiente instantánea recalcula las rutas.
