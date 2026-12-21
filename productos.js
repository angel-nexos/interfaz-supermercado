'use strict';
/* =====================================================================
   CONFIGURACIÓN DEL COMERCIO (edite con los datos reales del cliente)
   ===================================================================== */
const CONFIG = {
  nombreComercial: 'SUPERMERCADO NEXOS', razonSocial: 'Inversiones NEXOS S. de R.L. (ficticia)',
  rtn: '08019999000000', direccion: 'Col. Palmira, Tegucigalpa, M.D.C.', telefono: '2200-0000', correo: 'facturas@nexos.example',
  cai: 'DEMO00-000000-000000-000000-000000-00', prefijo: '000-001-01-', rangoDesde: 1, rangoHasta: 5000, fechaLimite: '31/12/2027',
  tasaISV: 0.15, preciosIncluyenISV: false, cajero: 'María López', caja: 'Caja 01',
};

/* =====================================================================
   CATÁLOGO  (equivale a productos.js)
   - Con código de barras: tipo 'codigo'.
   - Manuales / pesables: tipo 'manual'. El campo `imagen` es la URL de la foto:
     cámbiela por la foto real del cliente (URL o ruta local, p. ej. 'img/manzana.jpg').
     Si una imagen no carga o está vacía, se muestra un ícono de respaldo.
   - exento:true = canasta básica (sin ISV). Clasificación ilustrativa: confírmela con su contador.
   ===================================================================== */
const unsplash = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=640&h=480&q=75`;
const c = (id, codigo, nombre, categoria, precio, stock, icono, exento = false) =>
  ({ id, tipo: 'codigo', codigo, nombre, categoria, precio, stock, icono, exento, unidad: 'unid', paso: 1, imagen: '' });
const m = (id, nombre, precio, stock, icono, unidad, imagen, exento = true) =>
  ({ id, tipo: 'manual', codigo: '', nombre, categoria: 'Manual', precio, stock, icono, exento, unidad, paso: unidad === 'lb' ? 0.5 : 1, imagen });

const PRODUCTOS = [
  c(1, '742100000011', 'Arroz blanco 5 lb', 'Granos', 72, 60, '🍚', true),
  c(2, '742100000028', 'Frijoles rojos 4 lb', 'Granos', 98, 45, '🫘', true),
  c(3, '742100000035', 'Harina de maíz 4 lb', 'Granos', 52, 50, '🌽', true),
  c(4, '742100000042', 'Harina de trigo 2 lb', 'Granos', 28, 35, '🌾', true),
  c(5, '742100000059', 'Azúcar blanca 5 lb', 'Abarrotes', 68, 55, '🍬', true),
  c(6, '742100000066', 'Sal yodada 1 lb', 'Abarrotes', 9, 80, '🧂', true),
  c(7, '742100000073', 'Aceite vegetal 750 ml', 'Abarrotes', 54, 40, '🫗', true),
  c(8, '742100000080', 'Manteca vegetal 1 lb', 'Abarrotes', 32, 30, '🧈', true),
  c(9, '742100000097', 'Espagueti 200 g', 'Abarrotes', 12.5, 90, '🍝', true),
  c(10, '742100000103', 'Salsa de tomate 390 g', 'Abarrotes', 29, 48, '🥫'),
  c(11, '742100000110', 'Café molido 400 g', 'Bebidas', 96, 38, '☕', true),
  c(12, '742100000127', 'Refresco cola 3 L', 'Bebidas', 55, 64, '🥤'),
  c(13, '742100000134', 'Agua purificada 1.5 L', 'Bebidas', 22, 72, '💧'),
  c(14, '742100000141', 'Jugo de naranja 1 L', 'Bebidas', 38, 26, '🧃'),
  c(15, '742100000158', 'Leche entera 1 L', 'Lácteos', 34, 48, '🥛', true),
  c(16, '742100000165', 'Queso fresco 1 lb', 'Lácteos', 78, 20, '🧀', true),
  c(17, '742100000172', 'Mantequilla crema 1 lb', 'Lácteos', 58, 24, '🥣', true),
  c(18, '742100000189', 'Huevos cartón 30 unid.', 'Lácteos', 128, 30, '🥚', true),
  c(19, '742100000196', 'Pan molde blanco', 'Panadería', 48, 22, '🍞', true),
  c(20, '742100000202', 'Galletas surtidas 12 pack', 'Snacks', 45, 34, '🍪'),
  c(21, '742100000219', 'Tajadas de plátano 150 g', 'Snacks', 25, 40, '🍌'),
  c(22, '742100000226', 'Papel higiénico 4 rollos', 'Limpieza', 49, 42, '🧻'),
  c(23, '742100000233', 'Jabón de baño 3 pack', 'Limpieza', 42, 36, '🧼'),
  c(24, '742100000240', 'Detergente en polvo 1 kg', 'Limpieza', 69, 28, '🧺'),
  c(25, '742100000257', 'Cloro líquido 1 L', 'Limpieza', 24, 4, '🧴'),
  // ---- Manuales / sin código (fotos: Unsplash de ejemplo) ----
  m(101, 'Manzana roja', 38, 45, '🍎', 'lb', unsplash('1560806887-1e4cd0b6cbd6')),
  m(102, 'Banano', 14, 80, '🍌', 'lb', unsplash('1571771894821-ce9b6c11b08e')),
  m(103, 'Tomate', 22, 60, '🍅', 'lb', unsplash('1592924357228-91a4daadcfea')),
  m(104, 'Cebolla blanca', 18, 70, '🧅', 'lb', unsplash('1618512496248-a07fe83aa8cb')),
  m(105, 'Papa', 16, 90, '🥔', 'lb', unsplash('1518977676601-b53f82aba655')),
  m(106, 'Zanahoria', 15, 55, '🥕', 'lb', unsplash('1598170845058-32b9d6a5da37')),
  m(107, 'Aguacate', 18, 40, '🥑', 'unid', unsplash('1523049673857-eb18f1d7b578')),
  m(108, 'Piña', 45, 18, '🍍', 'unid', unsplash('1550258987-190a2d41a8ba')),
  m(109, 'Sandía', 85, 12, '🍉', 'unid', unsplash('1587049352846-4a222e784d38')),
  m(110, 'Mango', 12, 50, '🥭', 'unid', unsplash('1553279768-865429fa0078')),
  m(111, 'Pan francés', 3.5, 120, '🥖', 'unid', unsplash('1509440159596-0249088772ff')),
  m(112, 'Hielo en bolsa', 25, 30, '🧊', 'bolsa', '' /* ← pegue aquí la foto real */, false),
];
