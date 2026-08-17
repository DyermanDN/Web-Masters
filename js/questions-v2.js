/**
 * Banco oficial de la evaluacion academica OISO.
 * 30 preguntas distribuidas en cinco dimensiones de seis preguntas.
 */

const SECTIONS = [
  { id: 'logical',  name: 'Razonamiento l\u00f3gico',             icon: '\ud83e\udde9', color: '#1D6F78', range: [0, 5] },
  { id: 'numeric',  name: 'Razonamiento num\u00e9rico',          icon: '\ud83d\udd22', color: '#A06A3B', range: [6, 11] },
  { id: 'verbal',   name: 'Razonamiento verbal',                 icon: '\ud83d\udcac', color: '#486A8F', range: [12, 17] },
  { id: 'analytic', name: 'Razonamiento anal\u00edtico',         icon: '\ud83d\udcca', color: '#6E5A8A', range: [18, 23] },
  { id: 'abstract', name: 'Patrones y razonamiento abstracto',   icon: '\u25c7',       color: '#3D8067', range: [24, 29] }
];

const QUESTIONS = [
  { section:'logical', question:'Complete la secuencia: 2 \u2013 6 \u2013 12 \u2013 20 \u2013 30 \u2013 ___', options:['36','40','42','44'], correct:2, explanation:'Las diferencias son 4, 6, 8, 10 y 12; por ello sigue 42.' },
  { section:'logical', question:'Si todos los supervisores son profesionales y algunos profesionales son auditores, \u00bfcu\u00e1l de las siguientes afirmaciones es necesariamente correcta?', options:['Todos los auditores son supervisores.','Algunos supervisores son auditores.','Todos los supervisores son profesionales.','Ning\u00fan profesional es auditor.'], correct:2, explanation:'La primera premisa establece directamente que todo supervisor es profesional.' },
  { section:'logical', question:'Complete la secuencia: A \u2013 C \u2013 F \u2013 J \u2013 O \u2013 ___', options:['S','T','U','V'], correct:2, explanation:'Los avances son de 2, 3, 4, 5 y 6 posiciones; sigue la U.' },
  { section:'logical', question:'Si ayer fue dos d\u00edas antes del jueves, \u00bfqu\u00e9 d\u00eda es hoy?', options:['Martes','Mi\u00e9rcoles','Jueves','Viernes'], correct:1, explanation:'Dos d\u00edas antes del jueves es martes; si ayer fue martes, hoy es mi\u00e9rcoles.' },
  { section:'logical', question:'Una empresa tiene cuatro departamentos: A, B, C y D. Si A tiene m\u00e1s trabajadores que B, B tiene m\u00e1s trabajadores que C y D tiene m\u00e1s trabajadores que A, \u00bfqu\u00e9 departamento tiene mayor n\u00famero de trabajadores?', options:['A','B','C','D'], correct:3, explanation:'El orden indicado es D > A > B > C.' },
  { section:'logical', question:'\u00bfCu\u00e1l es el elemento que no pertenece al grupo?', options:['Tri\u00e1ngulo','Pent\u00e1gono','C\u00edrculo','Rect\u00e1ngulo'], correct:2, explanation:'El c\u00edrculo no es un pol\u00edgono y no tiene lados rectos.' },

  { section:'numeric', question:'Un producto cuesta S/ 240 y recibe un descuento del 25 %. \u00bfCu\u00e1l es su precio final?', options:['S/ 160','S/ 170','S/ 180','S/ 190'], correct:2, explanation:'El descuento es S/ 60; el precio final es S/ 180.' },
  { section:'numeric', question:'Una empresa increment\u00f3 sus ventas de S/ 400 000 a S/ 500 000. \u00bfEn qu\u00e9 porcentaje aumentaron?', options:['20 %','25 %','30 %','40 %'], correct:1, explanation:'El aumento de 100 000 representa el 25 % de 400 000.' },
  { section:'numeric', question:'Complete la secuencia: 3 \u2013 9 \u2013 27 \u2013 81 \u2013 ___', options:['162','189','243','324'], correct:2, explanation:'Cada t\u00e9rmino se multiplica por 3.' },
  { section:'numeric', question:'Cinco analistas procesan 500 expedientes en 10 d\u00edas manteniendo el mismo ritmo de trabajo. \u00bfCu\u00e1ntos expedientes procesa, en promedio, cada analista por d\u00eda?', options:['5','10','20','50'], correct:1, explanation:'500 expedientes entre 5 analistas y 10 d\u00edas equivalen a 10 por analista al d\u00eda.' },
  { section:'numeric', question:'Si el 40 % de 250 trabajadores pertenece al \u00e1rea operativa, \u00bfcu\u00e1ntos trabajadores pertenecen a dicha \u00e1rea?', options:['80','90','100','120'], correct:2, explanation:'El 40 % de 250 es 100.' },
  { section:'numeric', question:'Un proyecto tiene un presupuesto de S/ 120 000. Se ha ejecutado el 65 %. \u00bfQu\u00e9 monto queda pendiente de ejecuci\u00f3n?', options:['S/ 36 000','S/ 40 000','S/ 42 000','S/ 48 000'], correct:2, explanation:'Queda el 35 % de 120 000, es decir S/ 42 000.' },

  { section:'verbal', question:'Se\u00f1ale la palabra que tiene un significado m\u00e1s cercano a \u201cpreciso\u201d.', options:['Dudoso','Exacto','Extenso','Variable'], correct:1, explanation:'Exacto es el sin\u00f3nimo m\u00e1s cercano de preciso.' },
  { section:'verbal', question:'Complete la analog\u00eda: Planificar es a ejecutar como dise\u00f1ar es a:', options:['Imaginar','Construir','Evaluar','Analizar'], correct:1, explanation:'Un plan se ejecuta y un dise\u00f1o se construye.' },
  { section:'verbal', question:'\u00bfCu\u00e1l palabra no pertenece al grupo?', options:['Analizar','Evaluar','Examinar','Improvisar'], correct:3, explanation:'Improvisar no implica un proceso sistem\u00e1tico de revisi\u00f3n.' },
  { section:'verbal', question:'Complete la analog\u00eda: M\u00e9dico : Hospital :: Profesor : ______', options:['Alumno','Escuela','Libro','Examen'], correct:1, explanation:'La escuela es el lugar de trabajo caracter\u00edstico del profesor.' },
  { section:'verbal', question:'Seleccione el t\u00e9rmino opuesto a \u201ceficiente\u201d.', options:['Productivo','Competente','Ineficaz','R\u00e1pido'], correct:2, explanation:'Ineficaz expresa el sentido contrario de eficiente.' },
  { section:'verbal', question:'\u201cUna decisi\u00f3n puede ser t\u00e9cnicamente correcta y, al mismo tiempo, resultar inadecuada si no considera las circunstancias en las que ser\u00e1 aplicada.\u201d \u00bfCu\u00e1l es la idea principal?', options:['Las decisiones t\u00e9cnicas siempre son incorrectas.','Toda decisi\u00f3n debe considerar tambi\u00e9n su contexto.','El contexto es m\u00e1s importante que el conocimiento t\u00e9cnico.','Las decisiones deben tomarse r\u00e1pidamente.'], correct:1, explanation:'La afirmaci\u00f3n destaca que una decisi\u00f3n tambi\u00e9n debe considerar su contexto.' },

  { section:'analytic', question:'Un gerente debe seleccionar un proveedor. El proveedor A tiene menor precio, el proveedor B ofrece mejor calidad y el proveedor C tiene el menor tiempo de entrega. Si el criterio principal establecido previamente es la calidad, \u00bfqu\u00e9 proveedor deber\u00eda seleccionar?', options:['Proveedor A','Proveedor B','Proveedor C','Cualquiera de los tres'], correct:1, explanation:'El proveedor B cumple mejor el criterio prioritario: la calidad.' },
  { section:'analytic', question:'Una empresa detecta que los reclamos aumentaron despu\u00e9s de implementar un nuevo sistema. \u00bfCu\u00e1l deber\u00eda ser la primera acci\u00f3n anal\u00edtica?', options:['Despedir al responsable del sistema.','Eliminar inmediatamente el nuevo sistema.','Analizar los reclamos y determinar sus causas.','Ignorar los reclamos hasta tener m\u00e1s informaci\u00f3n.'], correct:2, explanation:'Primero corresponde analizar evidencia y determinar las causas.' },
  { section:'analytic', question:'Resultados: \u00c1rea A, 95 %; \u00c1rea B, 82 %; \u00c1rea C, 91 %; \u00c1rea D, 76 %. Si la meta m\u00ednima es 85 %, \u00bfcu\u00e1ntas \u00e1reas no cumplen la meta?', options:['1','2','3','4'], correct:1, explanation:'Las \u00e1reas B y D est\u00e1n por debajo de 85 %.' },
  { section:'analytic', question:'Una empresa recibe 120 solicitudes. El 75 % es aprobado. \u00bfCu\u00e1ntas solicitudes no fueron aprobadas?', options:['20','25','30','40'], correct:2, explanation:'No fue aprobado el 25 % de 120, es decir, 30 solicitudes.' },
  { section:'analytic', question:'Un indicador disminuy\u00f3 durante tres meses consecutivos: enero 90, febrero 81 y marzo 73. \u00bfQu\u00e9 conclusi\u00f3n puede establecerse con seguridad?', options:['Continuar\u00e1 disminuyendo indefinidamente.','Existe una tendencia descendente durante los meses observados.','El indicador llegar\u00e1 a cero.','La empresa tendr\u00e1 p\u00e9rdidas.'], correct:1, explanation:'Los datos solo permiten afirmar una tendencia descendente en el periodo observado.' },
  { section:'analytic', question:'Un responsable observa que dos variables aumentan simult\u00e1neamente. \u00bfPuede concluir \u00fanicamente con esta informaci\u00f3n que una causa a la otra?', options:['S\u00ed, siempre.','S\u00ed, si ambas aumentan r\u00e1pidamente.','No, la correlaci\u00f3n no demuestra por s\u00ed sola causalidad.','No, porque dos variables nunca pueden estar relacionadas.'], correct:2, explanation:'Una correlaci\u00f3n no demuestra por s\u00ed sola una relaci\u00f3n causal.' },

  { section:'abstract', question:'Complete la secuencia: 1 \u2013 4 \u2013 9 \u2013 16 \u2013 25 \u2013 ___', options:['30','32','36','49'], correct:2, explanation:'Son cuadrados consecutivos; sigue 6\u00b2 = 36.' },
  { section:'abstract', question:'Complete la secuencia: 100 \u2013 50 \u2013 25 \u2013 12.5 \u2013 ___', options:['5','6.25','7.5','8.25'], correct:1, explanation:'Cada t\u00e9rmino es la mitad del anterior.' },
  { section:'abstract', question:'\u00bfQu\u00e9 n\u00famero contin\u00faa? 7 \u2013 10 \u2013 16 \u2013 25 \u2013 37 \u2013 ___', options:['48','50','52','55'], correct:2, explanation:'Se suman 3, 6, 9, 12 y luego 15; sigue 52.' },
  { section:'abstract', question:'Complete la relaci\u00f3n: 8 \u2192 64; 6 \u2192 36; 9 \u2192 81; 12 \u2192 ___', options:['124','132','144','156'], correct:2, explanation:'Cada n\u00famero se eleva al cuadrado: 12\u00b2 = 144.' },
  { section:'abstract', question:'Complete la secuencia: 64 \u2013 32 \u2013 16 \u2013 8 \u2013 ___', options:['2','4','6','7'], correct:1, explanation:'Cada t\u00e9rmino es la mitad del anterior.' },
  { section:'abstract', question:'Observe la relaci\u00f3n: 2 : 6; 3 : 12; 4 : 20; 5 : ___', options:['25','28','30','35'], correct:2, explanation:'La relaci\u00f3n es n \u00d7 (n + 1); para 5 corresponde 30.' }
];

/**
 * Retorna las preguntas en orden
 */
function getExamQuestions() {
  return [...QUESTIONS];
}
