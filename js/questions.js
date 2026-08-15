/**
 * Banco de Preguntas — OISO Becas
 * 20 preguntas: 7 Matemáticas + 7 Cultura General + 6 Psicotécnico
 */
const SECTIONS = [
  { id: 'matematico',   name: 'Razonamiento Matemático', icon: '📐', color: '#00B4D8', range: [0, 6]  },
  { id: 'cultura',      name: 'Cultura General',          icon: '🌍', color: '#7B2FBE', range: [7, 13] },
  { id: 'psicotecnico', name: 'Psicotécnico',             icon: '🧠', color: '#F77F00', range: [14, 19] }
];

const QUESTIONS = [
  /* ─── RAZONAMIENTO MATEMÁTICO (0-6) ─────────────────────────── */
  {
    id: 0,
    section: 'matematico',
    question: '¿Cuál es el siguiente número en la serie: 2, 6, 18, 54, ___?',
    options: ['108', '162', '200', '180'],
    correct: 1,
    explanation: 'Cada número se multiplica por 3: 54 × 3 = 162'
  },
  {
    id: 1,
    section: 'matematico',
    question: 'Si x + 15 = 32, ¿cuánto es el valor de 2x?',
    options: ['30', '32', '34', '28'],
    correct: 2,
    explanation: 'x = 32 − 15 = 17, por tanto 2x = 34'
  },
  {
    id: 2,
    section: 'matematico',
    question: '¿Cuál es el 40% de 350?',
    options: ['120', '130', '150', '140'],
    correct: 3,
    explanation: '350 × 0.40 = 140'
  },
  {
    id: 3,
    section: 'matematico',
    question: 'Un estudiante obtuvo notas de 85, 72, 91 y 68. ¿Cuál es su promedio?',
    options: ['79', '78', '80', '81'],
    correct: 0,
    explanation: '(85 + 72 + 91 + 68) ÷ 4 = 316 ÷ 4 = 79'
  },
  {
    id: 4,
    section: 'matematico',
    question: 'En una clase de 30 alumnos, el 60% son mujeres. ¿Cuántos hombres hay?',
    options: ['18', '10', '14', '12'],
    correct: 3,
    explanation: '60% de 30 = 18 mujeres → 30 − 18 = 12 hombres'
  },
  {
    id: 5,
    section: 'matematico',
    question: 'Un vehículo viaja a 80 km/h. ¿Cuántos km recorre en 2 horas y 30 minutos?',
    options: ['160', '180', '200', '240'],
    correct: 2,
    explanation: '2.5 h × 80 km/h = 200 km'
  },
  {
    id: 6,
    section: 'matematico',
    question: '¿Cuánto es el 15% de 80 más el 25% de 120?',
    options: ['38', '40', '42', '44'],
    correct: 2,
    explanation: '(15% × 80) + (25% × 120) = 12 + 30 = 42'
  },

  /* ─── CULTURA GENERAL (7-13) ─────────────────────────────────── */
  {
    id: 7,
    section: 'cultura',
    question: '¿Cuál es el país más grande del mundo por superficie?',
    options: ['China', 'Rusia', 'Canadá', 'Estados Unidos'],
    correct: 1,
    explanation: 'Rusia tiene 17.1 millones de km², siendo el país más grande del planeta'
  },
  {
    id: 8,
    section: 'cultura',
    question: '¿En qué año terminó la Segunda Guerra Mundial?',
    options: ['1943', '1944', '1946', '1945'],
    correct: 3,
    explanation: 'La Segunda Guerra Mundial terminó en 1945 con la rendición de Alemania y Japón'
  },
  {
    id: 9,
    section: 'cultura',
    question: '¿Quién escribió "Cien años de soledad"?',
    options: ['Mario Vargas Llosa', 'Jorge Luis Borges', 'Pablo Neruda', 'Gabriel García Márquez'],
    correct: 3,
    explanation: 'Gabriel García Márquez publicó "Cien años de soledad" en 1967, obra cumbre del realismo mágico'
  },
  {
    id: 10,
    section: 'cultura',
    question: '¿Cuál es el océano más grande del mundo?',
    options: ['Atlántico', 'Índico', 'Pacífico', 'Ártico'],
    correct: 2,
    explanation: 'El Océano Pacífico cubre más de un tercio de la superficie terrestre'
  },
  {
    id: 11,
    section: 'cultura',
    question: '¿Cuál es la capital oficial de Australia?',
    options: ['Sydney', 'Melbourne', 'Brisbane', 'Canberra'],
    correct: 3,
    explanation: 'Canberra es la capital oficial de Australia, construida especialmente para ese propósito'
  },
  {
    id: 12,
    section: 'cultura',
    question: '¿Qué elemento químico tiene el símbolo "Au"?',
    options: ['Plata', 'Aluminio', 'Oro', 'Cobre'],
    correct: 2,
    explanation: '"Au" proviene del latín "Aurum", que significa Oro'
  },
  {
    id: 13,
    section: 'cultura',
    question: '¿Cuántos huesos tiene el cuerpo humano adulto?',
    options: ['204', '208', '210', '206'],
    correct: 3,
    explanation: 'El cuerpo humano adulto tiene exactamente 206 huesos'
  },

  /* ─── PSICOTÉCNICO (14-19) ───────────────────────────────────── */
  {
    id: 14,
    section: 'psicotecnico',
    question: 'Analogía: Médico es a Hospital como Maestro es a:',
    options: ['Ciudad', 'Libro', 'Escuela', 'Conocimiento'],
    correct: 2,
    explanation: 'El médico trabaja en el hospital; el maestro trabaja en la escuela'
  },
  {
    id: 15,
    section: 'psicotecnico',
    question: 'Si se codifica LUNA como MVOB (cada letra avanza 1 en el alfabeto), ¿cómo se codifica SOL?',
    options: ['RNK', 'TPM', 'UQN', 'SOM'],
    correct: 1,
    explanation: 'S→T, O→P, L→M. Por tanto SOL se codifica como TPM'
  },
  {
    id: 16,
    section: 'psicotecnico',
    question: '¿Cuál número NO pertenece a la serie? 4, 8, 12, 16, 21, 24',
    options: ['8', '21', '16', '24'],
    correct: 1,
    explanation: 'La serie avanza de 4 en 4: 4, 8, 12, 16, 20, 24. El 21 rompe el patrón'
  },
  {
    id: 17,
    section: 'psicotecnico',
    question: 'Completa la analogía: Libro es a Leer como Música es a:',
    options: ['Tocar', 'Crear', 'Cantar', 'Escuchar'],
    correct: 3,
    explanation: 'El libro existe para ser leído; la música existe para ser escuchada'
  },
  {
    id: 18,
    section: 'psicotecnico',
    question: 'Pedro es hermano de Ana. Ana es madre de Carlos. ¿Qué parentesco tiene Pedro con Carlos?',
    options: ['Primo', 'Hermano', 'Abuelo', 'Tío'],
    correct: 3,
    explanation: 'Pedro es hermano de Ana (madre de Carlos), por tanto Pedro es tío de Carlos'
  },
  {
    id: 19,
    section: 'psicotecnico',
    question: 'Triángulo=3 lados, Cuadrado=4, Pentágono=5, Hexágono=6. ¿Cuántos lados tiene el Heptágono?',
    options: ['6', '8', '7', '9'],
    correct: 2,
    explanation: '"Hepta" significa 7 en griego. El Heptágono tiene 7 lados'
  }
];

/**
 * Calcula la sección a la que pertenece una pregunta por índice
 */
function getSectionForQuestion(index) {
  return SECTIONS.find(s => index >= s.range[0] && index <= s.range[1]) || SECTIONS[0];
}

/**
 * Retorna las preguntas en orden (para este examen las mantenemos ordenadas)
 */
function getExamQuestions() {
  return [...QUESTIONS];
}
