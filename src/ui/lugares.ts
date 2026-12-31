// Los tres interiores: por dónde se camina, qué muebles tapan y dónde se sienta cada quien.
// Las medidas están en puntos del dibujo original, de 1932 por lado.
export type Punto = [x: number, y: number]
export type Lado = -1 | 1
export interface Mueble { z: number; p: Punto[] }
export interface Lugar {
  /** esquina de arriba a la izquierda, ancho y alto del recorte */ caja: [x: number, y: number, w: number, h: number]
  /** estatura de una persona de pie */ alto: number
  nodos: Record<string, Punto>; lineas: string[]
  /** contorno de lo que puede tapar a alguien: quien pisa más arriba que `z` queda detrás */ muebles: Mueble[]
  /** a dónde va cada papel y hacia dónde mira al llegar */ metas: Record<string, [string, Lado][]>
}
const mueve = (p: Punto[], dx: number, dy: number): Punto[] => p.map(([x, y]) => [x + dx, y + dy])
const espejo = (p: Punto[]): Punto[] => p.map(([x, y]) => [1932 - x, y])

// ---------- Tienda ----------
export const TIENDA: Lugar = {
  caja: [99, 248, 1734, 1443], alto: 250,
  nodos: {
    puerta: [790, 1545], centro: [800, 1405], caja: [560, 1272], fila: [645, 1335], izq: [662, 1205], tras1: [800, 1095], tras2: [930, 1035], tras3: [1050, 1035], patio: [1130, 1085],
    bodega0: [1126, 985], bodega1: [1115, 885], bodega2: [1035, 735], bodega3: [1185, 845], oficina0: [797, 1010], oficina: [790, 938], boca: [850, 1372], pasillo: [935, 1318], pasillo2: [1062, 1243], fondo: [1165, 1178],
    derecha: [1335, 1225], pan: [1400, 1215], refri: [1555, 1190], frente: [650, 1440], mando: [490, 1352], gato: [850, 1500],
  },
  lineas: ['puerta centro', 'puerta frente', 'puerta gato', 'centro gato', 'centro fila', 'fila caja', 'fila izq', 'centro boca', 'caja izq', 'izq tras1', 'tras1 tras2', 'tras2 tras3', 'tras3 patio', 'patio bodega0', 'bodega0 bodega1', 'bodega1 bodega2', 'bodega1 bodega3', 'patio fondo', 'fondo derecha', 'derecha pan', 'pan refri', 'boca pasillo', 'pasillo pasillo2', 'pasillo2 fondo', 'tras1 oficina0', 'oficina0 oficina', 'centro frente', 'frente mando', 'mando caja'],
  muebles: [
    { z: 990, p: [[840, 800], [945, 738], [968, 716], [1078, 783], [1078, 972], [1066, 978], [1012, 950], [965, 920], [850, 988], [840, 980]] },
    { z: 1000, p: [[393, 775], [412, 764], [655, 910], [730, 865], [750, 875], [750, 1062], [655, 1122], [642, 1115], [642, 1000], [400, 950], [393, 945]] },
    { z: 1040, p: [[1173, 858], [1190, 848], [1240, 880], [1476, 742], [1498, 752], [1440, 790], [1440, 960], [1290, 1045], [1247, 1092], [1173, 1042]] },
    { z: 1185, p: [[322, 1128], [350, 1112], [352, 1093], [385, 1066], [420, 1062], [454, 1068], [464, 1062], [518, 1030], [513, 1015], [530, 990], [574, 968], [576, 945], [613, 931], [612, 1000], [642, 1020], [640, 1118], [395, 1264], [328, 1226]] },
    { z: 1215, p: [[716, 1278], [718, 1140], [724, 1112], [745, 1088], [945, 975], [990, 968], [1057, 1020], [1057, 1160], [1035, 1165], [792, 1320]] },
    { z: 1372, p: [[921, 1396], [924, 1262], [950, 1212], [1150, 1100], [1195, 1085], [1256, 1132], [1256, 1285], [1230, 1292], [997, 1440]] },
    { z: 1420, p: [[1071, 1480], [1130, 1438], [1152, 1448], [1152, 1380], [1215, 1352], [1222, 1335], [1280, 1310], [1290, 1312], [1290, 1296], [1340, 1262], [1364, 1275], [1364, 1248], [1424, 1218], [1481, 1250], [1481, 1325], [1405, 1372], [1324, 1418], [1258, 1462], [1186, 1502], [1120, 1547], [1072, 1512]] },
  ],
  metas: {
    cliente: [['tras1', 1], ['tras3', 1], ['pasillo', -1], ['pasillo2', -1], ['derecha', 1], ['pan', 1], ['refri', 1], ['izq', 1], ['boca', 1], ['gato', 1]],
    surte: [['bodega2', 1], ['izq', 1], ['bodega3', 1], ['boca', 1], ['bodega1', 1], ['pasillo2', 1], ['refri', 1]],
    barre: [['frente', 1], ['puerta', 1], ['centro', 1], ['mando', 1], ['patio', -1]],
    manda: [['mando', -1], ['centro', 1], ['pasillo', 1], ['patio', 1], ['derecha', 1], ['izq', 1]],
  },
}
export const COBRA: Punto = [392, 1104], RECLAMA: Punto = [560, 1272], JEFE: Punto = [706, 906], DE_PIE: Punto = [682, 902], JUNTO: Punto = [798, 972]

// ---------- Gerencias: cuatro grupos de cubículos iguales ----------
const GRUPOS: Punto[] = [[0, 0], [290, 173], [610, -27], [890, 145]]
const cubiculos = ([dx, dy]: Punto): Mueble[] => [
  { z: 1052 + dy, p: mueve([[446, 912], [454, 908], [520, 953], [583, 990], [583, 1090], [505, 1130], [505, 1065], [413, 1013], [393, 1013], [425, 990], [432, 978], [470, 963], [470, 985], [446, 972]], dx, dy) },
  { z: 1060 + dy, p: mueve([[330, 972], [337, 967], [413, 1013], [395, 1030], [358, 1040], [330, 1040]], dx, dy) },
  { z: 1125 + dy, p: mueve([[256, 1092], [300, 1066], [316, 1058], [316, 1048], [358, 1027], [360, 1044], [413, 1013], [505, 1065], [505, 1165], [497, 1168], [463, 1178], [355, 1203], [262, 1150]], dx, dy) },
]
export const GERENCIAS: Lugar = {
  caja: [101, 323, 1730, 1308], alto: 185,
  nodos: { agua: [650, 1105], cafe: [815, 1060], medio: [785, 1090], pasa: [905, 1238], abajo: [1000, 1268], centro: [930, 1370], copias: [1010, 1420], frente: [745, 1440], esquina: [505, 1245], cruce: [1088, 1205], sube: [1212, 1090], r1: [1130, 905], r2: [1230, 985], r3: [1330, 1050], r4: [1440, 1082], r5: [1530, 1175], g2: [1100, 866], g3: [1312, 994], g4: [1526, 1120] },
  lineas: ['agua medio', 'medio cafe', 'medio pasa', 'pasa abajo', 'abajo centro', 'centro copias', 'centro frente', 'agua esquina', 'abajo cruce', 'cruce sube', 'sube r2', 'r1 r2', 'r2 r3', 'r3 r4', 'r4 r5', 'g2 r1', 'g3 r3', 'g4 r5'],
  muebles: [{ z: 860, p: [[585, 820], [612, 805], [702, 764], [725, 768], [756, 793], [750, 835], [645, 918], [585, 882]] }, { z: 660, p: [[914, 620], [1030, 552], [1078, 580], [986, 650], [986, 690], [965, 702], [914, 665]] }, ...GRUPOS.flatMap(cubiculos)],
  metas: { pasea: [['agua', 1], ['cafe', -1], ['copias', 1], ['centro', 1], ['esquina', 1], ['sube', -1], ['r3', 1], ['frente', 1]], g2: [['g2', 1], ['g2', 1], ['cafe', -1], ['r1', 1]], g3: [['g3', 1], ['g3', 1], ['copias', 1], ['r2', 1]], g4: [['g4', 1], ['g4', 1], ['r4', 1], ['abajo', -1]] },
}
export const SILLAS: Punto[] = GRUPOS.flatMap(([dx, dy]) => [[304 + dx, 1118 + dy], [414 + dx, 1048 + dy]] as Punto[]), GERENTE1: Punto = [962, 648], DUENO_GER: Punto = [624, 856]

// ---------- Dirección: cuatro oficinas de cada lado ----------
const PASOS: Punto[] = [[405, -230], [271, -154], [136, -75], [0, 0]]
const ESCRITORIO: Punto[] = [[247, 1054], [285, 1036], [298, 1020], [332, 1006], [338, 1010], [345, 995], [368, 998], [373, 1025], [373, 1066], [286, 1117], [247, 1094]]
export const DIRECCION: Lugar = {
  caja: [98, 355, 1736, 1245], alto: 185,
  nodos: { s1: [760, 1000], s2: [800, 1128], s3: [966, 1235], s4: [1140, 1140], s5: [1185, 1000], s6: [966, 912], recibe: [1008, 1335], puerta: [985, 1455] },
  lineas: ['s1 s2', 's2 s3', 's3 s4', 's4 s5', 's5 s6', 's6 s1', 's3 recibe', 'recibe puerta'],
  muebles: [
    { z: 712, p: [[870, 690], [900, 672], [940, 650], [962, 645], [984, 650], [984, 628], [1004, 622], [1004, 642], [1020, 655], [1018, 700], [915, 756], [870, 730]] },
    ...PASOS.flatMap(([dx, dy]) => [mueve(ESCRITORIO, dx, dy), espejo(mueve(ESCRITORIO, dx, dy))].map(p => ({ z: 1090 + dy, p }))),
    { z: 1182, p: [[600, 1165], [632, 1150], [632, 1140], [665, 1122], [668, 1140], [715, 1122], [801, 1170], [801, 1250], [692, 1270], [692, 1222], [618, 1180]] },
    { z: 1190, p: [[525, 1124], [531, 1120], [618, 1178], [570, 1205], [525, 1165]] },
    { z: 1262, p: [[490, 1243], [530, 1222], [530, 1215], [565, 1195], [570, 1210], [618, 1180], [692, 1222], [692, 1302], [650, 1315], [575, 1328], [493, 1290]] },
    { z: 1390, p: [[772, 1395], [800, 1378], [850, 1350], [850, 1325], [888, 1308], [892, 1322], [945, 1295], [953, 1312], [951, 1370], [805, 1456], [772, 1440]] },
  ],
  metas: { pasea: [['s1', 1], ['s2', 1], ['s3', 1], ['s4', -1], ['s5', -1], ['s6', 1], ['recibe', 1]] },
}
/** Lugar de cada dirección: las más cercanas a la presidencia primero. */
export const DESPACHOS: { en: Punto; lado: Lado }[] = PASOS.flatMap(([dx, dy]) => [{ en: [290 + dx, 1086 + dy] as Punto, lado: 1 as Lado }, { en: [1642 - dx, 1086 + dy] as Punto, lado: -1 as Lado }])
export const ADMINS: Punto[] = [[838, 1380], [516, 1256], [628, 1176]], PRESIDENCIA: Punto = [914, 706]
