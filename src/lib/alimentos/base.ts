/**
 * Base de alimentos comunes en España, con valores por 100 g (o 100 ml).
 *
 * Valores aproximados tomados de tablas de composición (BEDCA, la base española,
 * y USDA FoodData Central) y, para productos envasados típicos, de etiquetas
 * habituales del supermercado. Los carbohidratos son "disponibles" (sin la
 * fibra), como en las etiquetas europeas.
 *
 * Cada alimento lleva sus medidas caseras (puñado, palma, cucharada, unidad...)
 * con los gramos aproximados, para que el cliente pueda apuntar sin báscula.
 *
 * Vive en el código (no en la base de datos) porque es igual para todos: así
 * busca al instante y no hay que cargar nada en Supabase. Los alimentos que
 * crea cada uno (marcas concretas, recetas) van a la tabla `alimentos_propios`.
 */

export interface MedidaCasera {
  nombre: string;
  gramos: number;
}

export interface Alimento {
  /** "base:<clave>" para los de esta lista; el uuid para los propios. */
  ref: string;
  nombre: string;
  grupo: string;
  /** Por 100 g */
  kcal: number;
  proteina_g: number;
  carbohidratos_g: number;
  grasa_g: number;
  fibra_g: number;
  /** Gramos de alcohol por 100 g (solo bebidas alcohólicas; cuenta en kcal). */
  alcohol_g?: number;
  medidas: MedidaCasera[];
  /** true si lo ha creado el entrenador o el cliente */
  propio?: boolean;
  marca?: string | null;
}

/** Atajo para escribir la tabla de forma compacta. */
function a(
  clave: string,
  nombre: string,
  grupo: string,
  [kcal, proteina_g, carbohidratos_g, grasa_g, fibra_g]: [number, number, number, number, number],
  medidas: [string, number][] = [],
  alcohol_g?: number,
): Alimento {
  return {
    ref: `base:${clave}`,
    nombre,
    grupo,
    kcal,
    proteina_g,
    carbohidratos_g,
    grasa_g,
    fibra_g,
    ...(alcohol_g ? { alcohol_g } : {}),
    medidas: medidas.map(([n, g]) => ({ nombre: n, gramos: g })),
  };
}

const CER = "Cereales, pan y tubérculos";
const LEG = "Legumbres y derivados";
const VER = "Verduras y hortalizas";
const FRU = "Frutas";
const CAR = "Carnes y embutidos";
const PES = "Pescados y mariscos";
const HUE = "Huevos";
const LAC = "Lácteos y bebidas vegetales";
const GRA = "Aceites y grasas";
const FSE = "Frutos secos y semillas";
const BEB = "Bebidas";
const DUL = "Dulces, snacks y salsas";
const PLA = "Platos preparados";
const SUP = "Suplementos";

// Medidas de la mano (método de porciones con la mano):
//   palma = ración de proteína (~100 g cocinado, ~130 g en crudo)
//   puño  = ración de hidratos cocinados (~150 g)
//   puñado = frutos secos, fruta pequeña (~30 g de frutos secos)
//   pulgar = ración de grasa (~15 g de crema de frutos secos, ~20 g de queso)
export const ALIMENTOS_BASE: Alimento[] = [
  // ---------- Cereales, pan y tubérculos ----------
  a("arroz-blanco-crudo", "Arroz blanco (crudo)", CER, [354, 7, 78, 0.9, 1.3], [["ración en crudo", 80], ["cucharada", 15]]),
  a("arroz-blanco-cocido", "Arroz blanco (cocido)", CER, [130, 2.7, 28, 0.3, 0.4], [["puño", 150], ["plato", 200]]),
  a("arroz-integral-crudo", "Arroz integral (crudo)", CER, [362, 7.5, 76, 2.7, 3.4], [["ración en crudo", 80]]),
  a("arroz-integral-cocido", "Arroz integral (cocido)", CER, [123, 2.7, 25.6, 1, 1.6], [["puño", 150], ["plato", 200]]),
  a("pasta-cruda", "Pasta (cruda)", CER, [359, 12.5, 72, 1.5, 3], [["ración en crudo", 80]]),
  a("pasta-cocida", "Pasta (cocida)", CER, [158, 5.8, 31, 0.9, 1.8], [["puño", 140], ["plato", 200]]),
  a("pasta-integral-cruda", "Pasta integral (cruda)", CER, [348, 13, 66, 2.5, 8], [["ración en crudo", 80]]),
  a("pan-barra", "Pan blanco de barra", CER, [270, 9, 53, 1.6, 3], [["rebanada", 30], ["cuarto de barra", 60], ["bocadillo (media barra)", 120]]),
  a("pan-integral", "Pan integral", CER, [250, 10, 43, 3.5, 7], [["rebanada", 30], ["cuarto de barra", 60]]),
  a("pan-molde", "Pan de molde blanco", CER, [265, 8, 49, 3.5, 2.5], [["rebanada", 27]]),
  a("pan-molde-integral", "Pan de molde integral", CER, [245, 10, 41, 3.5, 6.5], [["rebanada", 28]]),
  a("pan-tostado", "Pan tostado (biscotes)", CER, [410, 12, 75, 6, 4], [["unidad", 8]]),
  a("tortilla-trigo", "Tortilla de trigo (wrap)", CER, [300, 8.5, 50, 7.5, 3], [["unidad", 60]]),
  a("avena", "Copos de avena", CER, [372, 13.5, 59, 7, 10], [["cucharada", 10], ["puñado", 30], ["tazón", 60]]),
  a("crema-arroz", "Crema de arroz", CER, [360, 7, 80, 1, 1], [["cacito", 30]]),
  a("harina-trigo", "Harina de trigo", CER, [340, 10, 72, 1.2, 3], [["cucharada", 10]]),
  a("tortitas-arroz", "Tortitas de arroz", CER, [387, 8, 81, 2.8, 4], [["unidad", 8]]),
  a("tortitas-maiz", "Tortitas de maíz", CER, [380, 8, 80, 3, 4], [["unidad", 8]]),
  a("cereales-maiz", "Cereales de desayuno (copos de maíz)", CER, [378, 7, 84, 0.9, 3], [["tazón", 30]]),
  a("muesli", "Muesli", CER, [360, 10, 66, 6, 8], [["tazón", 50], ["puñado", 30]]),
  a("galletas-maria", "Galletas María", CER, [440, 7, 74, 13, 2.5], [["unidad", 6]]),
  a("quinoa-cruda", "Quinoa (cruda)", CER, [368, 14, 64, 6, 7], [["ración en crudo", 70]]),
  a("quinoa-cocida", "Quinoa (cocida)", CER, [120, 4.4, 21.3, 1.9, 2.8], [["puño", 150]]),
  a("cuscus-crudo", "Cuscús (crudo)", CER, [376, 12.8, 77, 0.6, 5], [["ración en crudo", 70]]),
  a("cuscus-cocido", "Cuscús (cocido)", CER, [112, 3.8, 23, 0.2, 1.4], [["puño", 150]]),
  a("patata-cruda", "Patata (cruda)", CER, [77, 2, 17, 0.1, 2.2], [["unidad mediana", 170]]),
  a("patata-cocida", "Patata cocida o asada", CER, [86, 1.7, 20, 0.1, 1.8], [["puño", 150], ["unidad mediana", 150]]),
  a("patatas-fritas-caseras", "Patatas fritas (caseras)", CER, [190, 2.8, 25, 9, 2.5], [["puño", 120], ["ración", 150]]),
  a("boniato-crudo", "Boniato (crudo)", CER, [86, 1.6, 20, 0.1, 3], [["unidad", 200]]),
  a("boniato-asado", "Boniato asado", CER, [90, 2, 21, 0.2, 3.3], [["puño", 150], ["unidad", 180]]),
  a("maiz-dulce", "Maíz dulce (lata, escurrido)", CER, [82, 2.9, 13.5, 1.2, 2.8], [["cucharada", 20], ["lata pequeña", 140]]),

  // ---------- Legumbres ----------
  a("lentejas-crudas", "Lentejas (crudas)", LEG, [330, 24, 50, 1.1, 11], [["ración en crudo", 70]]),
  a("lentejas-cocidas", "Lentejas cocidas (bote o caseras sin sofrito)", LEG, [112, 9, 12.5, 0.4, 8], [["puño", 150], ["plato", 250]]),
  a("garbanzos-crudos", "Garbanzos (crudos)", LEG, [364, 20.5, 51, 6, 12], [["ración en crudo", 70]]),
  a("garbanzos-cocidos", "Garbanzos cocidos", LEG, [150, 8.5, 19.5, 2.6, 7.6], [["puño", 150], ["plato", 250], ["bote escurrido", 250]]),
  a("alubias-blancas-cocidas", "Alubias blancas cocidas", LEG, [130, 9.7, 18.8, 0.4, 6.3], [["puño", 150], ["plato", 250]]),
  a("alubias-rojas-cocidas", "Alubias rojas cocidas", LEG, [120, 8.7, 16.4, 0.5, 6.4], [["puño", 150], ["plato", 250]]),
  a("guisantes", "Guisantes cocidos", LEG, [80, 5.4, 10, 0.2, 5.5], [["puño", 150]]),
  a("edamame", "Edamame", LEG, [121, 12, 3.9, 5.2, 5.2], [["puñado", 50]]),
  a("hummus", "Hummus", LEG, [166, 7.9, 8.3, 9.6, 6], [["cucharada", 20]]),
  a("tofu", "Tofu firme", LEG, [125, 13, 1.5, 7.5, 1], [["palma", 120], ["bloque", 250]]),
  a("soja-texturizada", "Soja texturizada (seca)", LEG, [310, 50, 15, 1, 17], [["ración en seco", 40]]),

  // ---------- Verduras y hortalizas ----------
  a("lechuga", "Lechuga", VER, [15, 1.4, 1.5, 0.2, 1.3], [["puñado", 30], ["plato de ensalada", 100]]),
  a("ensalada-hojas", "Ensalada de hojas (rúcula, canónigos...)", VER, [25, 2.6, 2, 0.7, 1.6], [["puñado", 30], ["bolsa", 125]]),
  a("tomate", "Tomate", VER, [18, 0.9, 2.7, 0.2, 1.2], [["unidad mediana", 120]]),
  a("tomate-triturado", "Tomate triturado (lata)", VER, [28, 1.3, 4.5, 0.2, 1.5], [["cucharada", 20]]),
  a("pepino", "Pepino", VER, [12, 0.7, 2.2, 0.1, 0.5], [["unidad", 200]]),
  a("zanahoria", "Zanahoria", VER, [38, 0.9, 6.8, 0.2, 2.8], [["unidad", 80]]),
  a("cebolla", "Cebolla", VER, [39, 1.1, 7.6, 0.1, 1.7], [["unidad mediana", 120]]),
  a("pimiento-rojo", "Pimiento rojo", VER, [29, 1, 4.5, 0.3, 2.1], [["unidad", 150]]),
  a("pimiento-verde", "Pimiento verde", VER, [20, 0.9, 2.9, 0.2, 1.7], [["unidad", 150]]),
  a("calabacin", "Calabacín", VER, [17, 1.2, 2.2, 0.3, 1], [["unidad", 250]]),
  a("berenjena", "Berenjena", VER, [24, 1, 3, 0.2, 3], [["unidad", 300]]),
  a("brocoli", "Brócoli", VER, [34, 2.8, 4, 0.4, 2.6], [["puño", 90], ["plato", 200]]),
  a("coliflor", "Coliflor", VER, [25, 1.9, 3, 0.3, 2], [["puño", 100], ["plato", 200]]),
  a("espinacas", "Espinacas", VER, [23, 2.9, 1.4, 0.4, 2.2], [["puñado", 30], ["plato", 200]]),
  a("judias-verdes", "Judías verdes", VER, [31, 1.8, 4.3, 0.2, 2.7], [["puño", 100], ["plato", 200]]),
  a("champinones", "Champiñones", VER, [24, 3.1, 2.3, 0.3, 1], [["puñado", 50], ["bandeja", 250]]),
  a("esparragos", "Espárragos verdes", VER, [20, 2.2, 1.9, 0.1, 2.1], [["unidad", 15], ["manojo", 250]]),
  a("alcachofa", "Alcachofa", VER, [46, 3.3, 5, 0.2, 5.4], [["unidad (comestible)", 50]]),
  a("calabaza", "Calabaza", VER, [27, 1, 5.5, 0.1, 0.5], [["puño", 120]]),
  a("puerro", "Puerro", VER, [33, 1.5, 5.5, 0.3, 2], [["unidad", 90]]),
  a("verdura-congelada", "Menestra de verduras (congelada)", VER, [40, 2.5, 5.5, 0.3, 3.5], [["puño", 120], ["plato", 250]]),

  // ---------- Frutas ----------
  a("manzana", "Manzana", FRU, [52, 0.3, 11.4, 0.2, 2.4], [["unidad mediana", 170]]),
  a("platano", "Plátano", FRU, [90, 1.1, 20.2, 0.3, 2.6], [["unidad (sin piel)", 120]]),
  a("naranja", "Naranja", FRU, [47, 0.9, 9.4, 0.1, 2.4], [["unidad (sin piel)", 160]]),
  a("mandarina", "Mandarina", FRU, [53, 0.8, 11.5, 0.3, 1.8], [["unidad (sin piel)", 70]]),
  a("pera", "Pera", FRU, [57, 0.4, 12.2, 0.1, 3.1], [["unidad mediana", 170]]),
  a("fresas", "Fresas", FRU, [32, 0.7, 5.7, 0.3, 2], [["puñado", 80], ["unidad", 12]]),
  a("uvas", "Uvas", FRU, [70, 0.7, 17, 0.2, 0.9], [["puñado", 60], ["racimo pequeño", 100]]),
  a("kiwi", "Kiwi", FRU, [61, 1.1, 11.7, 0.5, 3], [["unidad", 75]]),
  a("melocoton", "Melocotón", FRU, [40, 0.9, 8.2, 0.3, 1.5], [["unidad", 150]]),
  a("pina", "Piña", FRU, [50, 0.5, 11.8, 0.1, 1.4], [["rodaja", 80]]),
  a("sandia", "Sandía", FRU, [31, 0.6, 7.2, 0.2, 0.4], [["tajada", 250]]),
  a("melon", "Melón", FRU, [34, 0.8, 7.3, 0.2, 0.9], [["tajada", 200]]),
  a("arandanos", "Arándanos", FRU, [57, 0.7, 12.1, 0.3, 2.4], [["puñado", 50]]),
  a("frutos-rojos", "Frutos rojos (mezcla congelada)", FRU, [45, 1, 7.5, 0.4, 4], [["puñado", 50]]),
  a("mango", "Mango", FRU, [60, 0.8, 13.3, 0.4, 1.6], [["unidad (pulpa)", 200]]),
  a("cerezas", "Cerezas", FRU, [63, 1.1, 14, 0.2, 2.1], [["puñado", 80]]),
  a("higos", "Higos frescos", FRU, [74, 0.8, 16.3, 0.3, 2.9], [["unidad", 50]]),
  a("datiles", "Dátiles", FRU, [285, 2.5, 67, 0.4, 8], [["unidad", 8]]),
  a("pasas", "Uvas pasas", FRU, [299, 3.1, 75, 0.5, 3.7], [["puñado", 30]]),
  a("aguacate", "Aguacate", FRU, [160, 2, 1.9, 14.7, 6.7], [["unidad (pulpa)", 150], ["medio", 75]]),

  // ---------- Carnes y embutidos ----------
  a("pollo-pechuga-cruda", "Pechuga de pollo (cruda)", CAR, [113, 22.5, 0, 2.6, 0], [["palma (en crudo)", 130], ["filete", 120]]),
  a("pollo-pechuga-plancha", "Pechuga de pollo a la plancha", CAR, [160, 31, 0, 3.6, 0], [["palma", 100], ["filete", 100]]),
  a("pollo-muslo", "Muslo de pollo sin piel (crudo)", CAR, [120, 19.7, 0, 4.5, 0], [["unidad", 100]]),
  a("pavo-pechuga", "Pechuga de pavo (cruda)", CAR, [104, 23.7, 0, 1, 0], [["palma (en crudo)", 130], ["filete", 120]]),
  a("pavo-fiambre", "Fiambre de pechuga de pavo", CAR, [95, 18, 2, 1.5, 0], [["loncha", 12]]),
  a("ternera-magra", "Ternera magra, filete (crudo)", CAR, [120, 21.5, 0, 3.8, 0], [["palma (en crudo)", 130], ["filete", 130]]),
  a("ternera-picada", "Carne picada de ternera (crudo)", CAR, [210, 18.6, 0, 15, 0], [["palma (en crudo)", 130]]),
  a("picada-mixta", "Carne picada mixta cerdo y ternera (crudo)", CAR, [240, 17, 0, 19, 0], [["palma (en crudo)", 130]]),
  a("hamburguesa", "Hamburguesa de ternera (cruda)", CAR, [233, 17, 3, 17, 0], [["unidad", 120]]),
  a("lomo-cerdo", "Lomo de cerdo (crudo)", CAR, [140, 21, 0, 6, 0], [["palma (en crudo)", 130], ["filete", 100]]),
  a("solomillo-cerdo", "Solomillo de cerdo (crudo)", CAR, [116, 21, 0, 3.5, 0], [["palma (en crudo)", 130]]),
  a("costillas-cerdo", "Costillas de cerdo (crudo)", CAR, [280, 16, 0, 24, 0], [["ración", 200]]),
  a("conejo", "Conejo (crudo)", CAR, [130, 20, 0, 5.5, 0], [["ración", 150]]),
  a("cordero", "Cordero, pierna (crudo)", CAR, [157, 19, 0, 9, 0], [["ración", 150]]),
  a("jamon-serrano", "Jamón serrano", CAR, [240, 30.5, 0, 13, 0], [["loncha", 15], ["ración", 50]]),
  a("jamon-cocido", "Jamón cocido (york)", CAR, [107, 19, 1, 3, 0], [["loncha", 15]]),
  a("lomo-embuchado", "Lomo embuchado", CAR, [256, 37, 0, 12, 0], [["loncha", 6]]),
  a("chorizo", "Chorizo", CAR, [456, 22, 2, 40, 0], [["rodaja", 5]]),
  a("salchichas", "Salchichas tipo Frankfurt", CAR, [288, 11, 2.5, 26, 0], [["unidad", 35]]),
  a("bacon", "Bacon / panceta", CAR, [407, 14, 0, 39, 0], [["loncha", 15]]),

  // ---------- Pescados y mariscos ----------
  a("merluza", "Merluza (cruda)", PES, [73, 16, 0, 1, 0], [["palma (en crudo)", 130], ["filete", 150]]),
  a("bacalao", "Bacalao fresco o desalado (crudo)", PES, [78, 18, 0, 0.7, 0], [["palma (en crudo)", 130], ["lomo", 150]]),
  a("salmon", "Salmón (crudo)", PES, [205, 20.4, 0, 13.4, 0], [["palma (en crudo)", 130], ["lomo", 125]]),
  a("salmon-ahumado", "Salmón ahumado", PES, [117, 18.3, 0, 4.3, 0], [["loncha", 20]]),
  a("atun-natural", "Atún en lata al natural (escurrido)", PES, [109, 25, 0, 1, 0], [["lata (escurrida)", 56]]),
  a("atun-aceite", "Atún en lata en aceite (escurrido)", PES, [190, 26, 0, 9.5, 0], [["lata (escurrida)", 56]]),
  a("atun-fresco", "Atún fresco (crudo)", PES, [108, 24.4, 0, 0.8, 0], [["palma (en crudo)", 130]]),
  a("dorada", "Dorada (cruda)", PES, [98, 20, 0, 2, 0], [["palma (en crudo)", 130], ["unidad (limpia)", 200]]),
  a("lubina", "Lubina (cruda)", PES, [92, 18.4, 0, 2, 0], [["palma (en crudo)", 130], ["unidad (limpia)", 200]]),
  a("sardinas", "Sardinas frescas", PES, [139, 20, 0, 6.5, 0], [["unidad (limpia)", 30]]),
  a("sardinas-lata", "Sardinas en lata en aceite (escurridas)", PES, [202, 24.6, 0, 11.5, 0], [["unidad", 25], ["lata (escurrida)", 60]]),
  a("caballa", "Caballa (cruda)", PES, [200, 18.6, 0, 13.9, 0], [["palma (en crudo)", 130]]),
  a("gambas", "Gambas o langostinos (pelados)", PES, [85, 20, 0, 0.5, 0], [["unidad (pelada)", 10], ["palma", 100]]),
  a("mejillones", "Mejillones (carne, cocidos)", PES, [165, 23.8, 7.4, 4.5, 0], [["unidad", 7]]),
  a("calamar", "Calamar o sepia (crudo)", PES, [87, 15.6, 3.1, 1.4, 0], [["palma (en crudo)", 130]]),
  a("pulpo", "Pulpo (crudo)", PES, [77, 14.9, 2.2, 1, 0], [["ración", 150]]),
  a("surimi", "Surimi (palitos de cangrejo)", PES, [95, 7.6, 15, 0.5, 0], [["unidad", 15]]),

  // ---------- Huevos ----------
  a("huevo", "Huevo entero", HUE, [143, 12.6, 0.7, 9.5, 0], [["unidad M (sin cáscara)", 50], ["unidad L (sin cáscara)", 58]]),
  a("clara", "Clara de huevo (también la de brik)", HUE, [52, 10.9, 0.7, 0.2, 0], [["clara de 1 huevo", 33]]),
  a("yema", "Yema de huevo", HUE, [322, 15.9, 3.6, 26.5, 0], [["unidad", 17]]),
  a("tortilla-patata", "Tortilla de patata", HUE, [190, 6.5, 14, 12, 1], [["pincho", 100], ["ración", 150]]),

  // ---------- Lácteos y bebidas vegetales ----------
  a("leche-entera", "Leche entera", LAC, [64, 3.1, 4.7, 3.6, 0], [["vaso (250 ml)", 250], ["taza (200 ml)", 200]]),
  a("leche-semi", "Leche semidesnatada", LAC, [46, 3.2, 4.8, 1.6, 0], [["vaso (250 ml)", 250], ["taza (200 ml)", 200]]),
  a("leche-desnatada", "Leche desnatada", LAC, [34, 3.3, 4.8, 0.2, 0], [["vaso (250 ml)", 250], ["taza (200 ml)", 200]]),
  a("bebida-avena", "Bebida de avena", LAC, [46, 1, 6.7, 1.5, 0.8], [["vaso (250 ml)", 250]]),
  a("bebida-soja", "Bebida de soja sin azúcar", LAC, [33, 3.3, 0.2, 1.8, 0.6], [["vaso (250 ml)", 250]]),
  a("bebida-almendra", "Bebida de almendras sin azúcar", LAC, [13, 0.4, 0.1, 1.1, 0.3], [["vaso (250 ml)", 250]]),
  a("yogur-natural", "Yogur natural", LAC, [62, 3.5, 4.7, 3.3, 0], [["unidad", 125]]),
  a("yogur-desnatado", "Yogur natural desnatado", LAC, [40, 4.3, 5.5, 0.1, 0], [["unidad", 125]]),
  a("yogur-griego", "Yogur griego", LAC, [122, 3.5, 4, 10, 0], [["unidad", 125]]),
  a("yogur-proteico", "Yogur alto en proteínas (natural)", LAC, [57, 10, 3.6, 0.2, 0], [["unidad", 160]]),
  a("skyr", "Skyr natural", LAC, [62, 11, 4, 0.2, 0], [["unidad", 150]]),
  a("queso-batido", "Queso fresco batido 0 %", LAC, [47, 8, 3.5, 0.1, 0], [["cucharada", 30], ["tarrina", 250]]),
  a("queso-fresco", "Queso fresco (tipo Burgos)", LAC, [177, 12, 3, 13, 0], [["ración", 60], ["tarrina", 250]]),
  a("queso-fresco-light", "Queso fresco 0 % (tipo Burgos light)", LAC, [70, 13, 3.5, 0.5, 0], [["ración", 60], ["tarrina", 250]]),
  a("requeson", "Requesón o queso cottage", LAC, [97, 11.1, 3.4, 4.3, 0], [["cucharada", 30]]),
  a("mozzarella", "Mozzarella fresca", LAC, [256, 18, 1, 20, 0], [["bola", 125], ["pulgar", 20]]),
  a("queso-curado", "Queso curado (manchego)", LAC, [403, 26, 0.5, 33, 0], [["loncha", 15], ["taco", 30], ["pulgar", 20]]),
  a("queso-semicurado", "Queso semicurado", LAC, [372, 25, 0.5, 30, 0], [["loncha", 15], ["taco", 30], ["pulgar", 20]]),
  a("queso-lonchas", "Queso en lonchas (tipo Edam o Havarti)", LAC, [339, 25, 1.4, 26, 0], [["loncha", 20]]),
  a("queso-rallado", "Queso rallado (parmesano)", LAC, [413, 35, 3, 29, 0], [["cucharada", 6]]),
  a("queso-crema", "Queso crema para untar", LAC, [235, 5.4, 4, 21.5, 0], [["cucharada", 15]]),
  a("nata-cocinar", "Nata para cocinar (18 %)", LAC, [190, 2.8, 3.7, 18, 0], [["cucharada", 15]]),
  a("kefir", "Kéfir", LAC, [61, 3.4, 4, 3.4, 0], [["vaso (250 ml)", 250]]),
  a("batido-cacao", "Batido de cacao", LAC, [74, 3.2, 11, 1.8, 0], [["vaso o brik (200 ml)", 200]]),
  a("helado", "Helado de vainilla", LAC, [209, 3.5, 24, 11, 0], [["bola", 50]]),

  // ---------- Aceites y grasas ----------
  a("aceite-oliva", "Aceite de oliva", GRA, [899, 0, 0, 99.9, 0], [["cucharada", 10], ["cucharadita", 4]]),
  a("aceite-girasol", "Aceite de girasol", GRA, [899, 0, 0, 99.9, 0], [["cucharada", 10], ["cucharadita", 4]]),
  a("mantequilla", "Mantequilla", GRA, [734, 0.6, 0.6, 81, 0], [["porción individual", 10], ["cucharadita", 5]]),
  a("margarina", "Margarina", GRA, [720, 0.2, 0.5, 80, 0], [["porción individual", 10], ["cucharadita", 5]]),
  a("mayonesa", "Mayonesa", GRA, [720, 1.1, 1.3, 79, 0], [["cucharada", 15]]),
  a("aceitunas", "Aceitunas verdes", GRA, [147, 1, 0.5, 15, 3.3], [["unidad", 4], ["puñado", 30]]),
  a("crema-cacahuete", "Crema de cacahuete 100 %", GRA, [600, 25, 12, 50, 8], [["cucharada", 15], ["pulgar", 15]]),
  a("tahini", "Tahini (crema de sésamo)", GRA, [595, 17, 12, 53.8, 9.3], [["cucharada", 15]]),

  // ---------- Frutos secos y semillas ----------
  a("almendras", "Almendras", FSE, [590, 21, 9.6, 50, 12.5], [["puñado", 30], ["unidad", 1.2]]),
  a("nueces", "Nueces (peladas)", FSE, [660, 15, 7, 65, 6.7], [["puñado", 30], ["unidad", 5]]),
  a("cacahuetes", "Cacahuetes tostados", FSE, [600, 24, 13, 50, 8], [["puñado", 30]]),
  a("anacardos", "Anacardos", FSE, [570, 18, 27, 44, 3.3], [["puñado", 30]]),
  a("pistachos", "Pistachos (pelados)", FSE, [562, 20, 17.6, 45, 10.3], [["puñado", 30]]),
  a("avellanas", "Avellanas", FSE, [640, 15, 7, 61, 9.7], [["puñado", 30]]),
  a("pipas", "Pipas de girasol (peladas)", FSE, [590, 21, 11.4, 51.5, 8.6], [["puñado", 30], ["cucharada", 10]]),
  a("chia", "Semillas de chía", FSE, [486, 16.5, 7.7, 30.7, 34.4], [["cucharada", 12]]),
  a("lino", "Semillas de lino", FSE, [534, 18, 1.6, 42, 27.3], [["cucharada", 10]]),
  a("coco-rallado", "Coco rallado", FSE, [660, 6.9, 7, 64.5, 16.3], [["cucharada", 8]]),

  // ---------- Bebidas ----------
  a("agua", "Agua", BEB, [0, 0, 0, 0, 0], [["vaso (250 ml)", 250], ["botella (500 ml)", 500]]),
  a("cafe", "Café solo o infusión (sin azúcar)", BEB, [2, 0.1, 0.3, 0, 0], [["taza", 60]]),
  a("cafe-con-leche", "Café con leche semidesnatada", BEB, [24, 1.7, 2.5, 0.8, 0], [["taza (200 ml)", 200]]),
  a("zumo-naranja", "Zumo de naranja natural", BEB, [45, 0.7, 10.4, 0.2, 0.2], [["vaso (200 ml)", 200]]),
  a("zumo-envasado", "Zumo envasado (naranja, piña...)", BEB, [43, 0.6, 9.6, 0.1, 0], [["vaso (200 ml)", 200], ["brik pequeño", 200]]),
  a("refresco", "Refresco con azúcar (cola, naranja...)", BEB, [42, 0, 10.6, 0, 0], [["lata (330 ml)", 330]]),
  a("refresco-zero", "Refresco zero / light", BEB, [0, 0, 0, 0, 0], [["lata (330 ml)", 330]]),
  a("isotonica", "Bebida isotónica", BEB, [24, 0, 6, 0, 0], [["botella (500 ml)", 500]]),
  a("cerveza", "Cerveza", BEB, [43, 0.5, 3.6, 0, 0], [["caña (200 ml)", 200], ["tercio o lata (330 ml)", 330]], 3.9),
  a("cerveza-sin", "Cerveza sin alcohol", BEB, [20, 0.4, 4.6, 0, 0], [["caña (200 ml)", 200], ["tercio o lata (330 ml)", 330]]),
  a("vino", "Vino tinto o blanco", BEB, [85, 0.1, 2.6, 0, 0], [["copa (150 ml)", 150]], 10.6),

  // ---------- Dulces, snacks y salsas ----------
  a("azucar", "Azúcar", DUL, [400, 0, 100, 0, 0], [["cucharadita", 5], ["sobre", 8]]),
  a("miel", "Miel", DUL, [310, 0.3, 82, 0, 0], [["cucharadita", 7], ["cucharada", 20]]),
  a("mermelada", "Mermelada", DUL, [250, 0.4, 61, 0, 1], [["cucharada", 15]]),
  a("cacao-azucarado", "Cacao soluble azucarado", DUL, [375, 6.2, 78, 3.5, 6.6], [["cucharada", 15]]),
  a("chocolate-negro", "Chocolate negro 85 %", DUL, [580, 12.5, 19, 46, 9], [["onza", 10]]),
  a("chocolate-leche", "Chocolate con leche", DUL, [540, 7.6, 59, 30, 2], [["onza", 5]]),
  a("galletas-digestive", "Galletas tipo digestive", DUL, [476, 7, 63, 21, 3.5], [["unidad", 15]]),
  a("croissant", "Croissant", DUL, [406, 8, 45, 21, 2.6], [["unidad", 60]]),
  a("donut", "Donut glaseado", DUL, [421, 5, 50, 22, 1.5], [["unidad", 50]]),
  a("patatas-bolsa", "Patatas fritas de bolsa", DUL, [546, 6.6, 50, 34.6, 4.4], [["puñado", 25], ["bolsa pequeña", 40]]),
  a("tomate-frito", "Tomate frito", DUL, [78, 1.5, 9.5, 3.5, 1.5], [["cucharada", 15]]),
  a("ketchup", "Kétchup", DUL, [107, 1.2, 25, 0.2, 0.3], [["cucharada", 15]]),

  // ---------- Platos preparados ----------
  a("paella", "Paella mixta", PLA, [163, 9, 20, 5, 1], [["plato", 300]]),
  a("lentejas-guisadas", "Lentejas guisadas (con chorizo)", PLA, [133, 7, 12, 5.5, 4], [["plato", 300]]),
  a("croquetas", "Croquetas de jamón", PLA, [230, 7, 22, 12.5, 1], [["unidad", 30]]),
  a("ensaladilla", "Ensaladilla rusa", PLA, [163, 4, 9, 12, 1.5], [["ración", 150]]),
  a("gazpacho", "Gazpacho", PLA, [46, 0.8, 4, 2.8, 0.8], [["vaso (250 ml)", 250]]),
  a("salmorejo", "Salmorejo", PLA, [110, 2, 8, 7.5, 1], [["cuenco", 250]]),
  a("sandwich-mixto", "Sándwich mixto", PLA, [262, 13, 27, 11, 1.5], [["unidad", 120]]),
  a("pizza", "Pizza margarita", PLA, [258, 11, 30, 10, 2], [["porción", 110], ["pizza entera", 450]]),

  // ---------- Suplementos ----------
  a("whey", "Proteína de suero (whey)", SUP, [394, 78, 7, 6, 0], [["cacito", 30]]),
  a("whey-isolate", "Proteína aislada (isolate)", SUP, [369, 88, 2, 1, 0], [["cacito", 30]]),
  a("proteina-vegetal", "Proteína vegetal (guisante)", SUP, [395, 80, 3, 7, 0], [["cacito", 30]]),
  a("barrita-proteina", "Barrita de proteínas", SUP, [352, 33, 30, 10, 5], [["unidad", 60]]),
  a("creatina", "Creatina", SUP, [0, 0, 0, 0, 0], [["cucharadita", 5]]),
];

const POR_REF = new Map(ALIMENTOS_BASE.map((x) => [x.ref, x]));

/** Busca un alimento de la base por su referencia ("base:arroz-blanco-cocido"). */
export function alimentoBase(ref: string): Alimento | undefined {
  return POR_REF.get(ref);
}

/** Quita tildes y pasa a minúsculas para buscar sin importar cómo se escriba. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Busca alimentos que contengan TODAS las palabras escritas (en cualquier
 * orden, sin importar tildes). Primero los que empiezan por lo escrito.
 */
export function buscarAlimentos(lista: Alimento[], texto: string, max = 25): Alimento[] {
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const q = palabras.join(" ");
  return lista
    .map((x) => ({ x, n: normalizar(`${x.nombre} ${x.marca ?? ""}`) }))
    .filter(({ n }) => palabras.every((p) => n.includes(p)))
    .sort((p1, p2) => {
      const a1 = p1.n.startsWith(q) ? 0 : 1;
      const a2 = p2.n.startsWith(q) ? 0 : 1;
      if (a1 !== a2) return a1 - a2;
      // Los propios primero (suelen ser lo que más se repite)
      if (!!p1.x.propio !== !!p2.x.propio) return p1.x.propio ? -1 : 1;
      return p1.n.length - p2.n.length;
    })
    .slice(0, max)
    .map(({ x }) => x);
}
