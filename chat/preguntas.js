// ─────────────────────────────────────────────────────────────────────────────
// PREGUNTAS Y RESPUESTAS DEL CHAT DE MASSOLIS.COM
// Para cambiar lo que contesta el chat basta con tocar este archivo.
//
// Regla: aquí solo va lo que ya dice la web. Sin precios, sin teléfono y sin la calle.
// Si cambia una respuesta en la web, cámbiala también aquí (y al revés).
//
// Cada pregunta lleva:
//   id          nombre corto y único
//   tema        grupo en el que sale al pulsar «Ver todas las preguntas»
//   pregunta    lo que se lee en el botón
//   respuesta   que se entienda sola, aunque lo hayan preguntado con otras palabras; párrafos entre comillas; una lista va entre corchetes; **así** sale en negrita
//   claves      palabras o frases con las que la gente lo pregunta (sin preocuparse de tildes, plurales o faltas);
//               con ~ delante pesa menos, para palabras que salen en muchas preguntas («~plan»)
//   ver         enlaces de la web que amplían la respuesta (opcional)
//   espera      botón «Apuntarme a la lista de espera»: true, o el código de un plan para dejarlo marcado (opcional)
//   correo      true para ofrecer también el correo (opcional)
//   siguientes  hasta tres preguntas que se proponen después (opcional)
//
// Después de cambiar algo: node _chat/prueba.mjs
// ─────────────────────────────────────────────────────────────────────────────

export const CORREO = 'adm@massolis.com'

export const saludo = [
  '¡Hola! Soy el asistente de MASSolis. Elige una pregunta o escribe la tuya.',
]

// Las que salen al abrir el chat
export const habituales = ['precio', 'presupuesto', 'planes', 'duracion', 'productos', 'zona']

export const temas = [
  { id: 'presupuesto', nombre: 'Presupuesto y lista de espera' },
  { id: 'servicios', nombre: 'Planes y servicios' },
  { id: 'casa', nombre: 'Cómo cuidamos tu casa' },
  { id: 'massolis', nombre: 'Sobre MASSolis' },
]

export const preguntas = [
  // ── Presupuesto y lista de espera ──────────────────────────────────────────
  {
    id: 'precio', tema: 'presupuesto', pregunta: '¿Cuánto cuesta?',
    respuesta: [
      'Depende del plan, de las horas de cada visita y de cada cuánto vengamos.',
      'Te enviamos un presupuesto gratis con el precio por hora y el total de cada visita, con el IVA ya incluido.',
    ],
    claves: ['precio', 'cuesta', 'coste', 'tarifa', 'cobrar', 'cobrais', 'caro', 'barato', 'euros', 'iva', 'dinero', 'cuanto vale', 'cuanto es', 'cuanto seria', 'cuanto sale', 'precio por hora', 'cuanto la hora', 'cuanto vale la hora', 'cuánto cuesta la limpieza por horas'],
    espera: true, siguientes: ['presupuesto', 'elegir-plan', 'duracion'],
  },
  {
    id: 'presupuesto', tema: 'presupuesto', pregunta: '¿Cómo pido presupuesto?',
    respuesta: [
      'Ahora mismo no podemos atender a todo el mundo a la vez, así que las solicitudes nuevas entran en una **lista de espera**:',
      [
        'Te apuntas en un minuto.',
        'Cuando tengamos un hueco, te llamamos o te escribimos por orden de llegada.',
        'Afinamos los detalles, recibes tu presupuesto y eliges el día.',
      ],
      'Es gratis y sin compromiso.',
    ],
    claves: ['presupuesto', 'contratar', 'contrato', 'reservar', 'reserva', 'solicitar', 'solicitud', 'apuntarme', 'apuntar', 'inscribirme', 'empezar', 'lista de espera', 'pedir cita', 'pedir limpieza', 'quiero una limpieza', 'necesito una limpieza', 'sin compromiso'],
    espera: true, siguientes: ['cuanto-espero', 'que-datos', 'precio'],
  },
  {
    id: 'cuanto-espero', tema: 'presupuesto', pregunta: '¿Cuánto tengo que esperar?',
    respuesta: [
      'No podemos darte una fecha: depende de cuándo tengamos un hueco. Avisamos por orden de llegada, así que cuanto antes te apuntes, mejor.',
    ],
    claves: ['esperar', 'espera', 'hueco', 'disponibilidad', 'disponible', 'urgente', 'urgencia', 'mañana', 'hoy', 'cuanto antes', 'navidad', 'cuando podeis', 'cuando empezais', 'esta semana', 'cuanto tardais en llamar', 'cuanto tardais en contestar', 'cuanto tardais en responder', 'cuando me llamais'],
    espera: true, siguientes: ['presupuesto', 'que-datos'],
  },
  {
    id: 'que-datos', tema: 'presupuesto', pregunta: '¿Qué datos necesitáis para apuntarme?',
    respuesta: [
      'Tu nombre, la dirección completa de la limpieza y un teléfono o un correo para responderte. También te preguntamos qué plan te interesa, el tipo de vivienda, los metros y la frecuencia; si algo no lo tienes claro, puedes marcar «Aún no lo sé».',
      'Usamos esos datos solo para apuntarte y responder a tu solicitud.',
    ],
    claves: ['datos', 'formulario', 'rellenar', 'que necesitais', 'que os hace falta', 'que tengo que poner'],
    ver: [{ texto: 'Política de privacidad', a: 'privacidad.html' }], espera: true, siguientes: ['cuanto-espero', 'privacidad'],
  },
  {
    id: 'horario', tema: 'presupuesto', pregunta: '¿Qué días y en qué horario trabajáis?',
    respuesta: ['Trabajamos por la mañana y por la tarde. Los fines de semana y festivos atendemos **urgencias**.'],
    claves: ['sabado', 'domingo', 'festivo', 'fin de semana', 'fines de semana', 'horario', 'que dias', 'que dias trabajais', 'por la tarde', 'venir por la tarde', 'podeis venir por la tarde', 'trabajais por la tarde', 'por la mañana', 'venir por la mañana', 'entre semana', 'urgencias'],
    siguientes: ['minimo-horas', 'frecuencia', 'cuanto-espero'],
  },
  {
    id: 'pago', tema: 'presupuesto', pregunta: '¿Cómo se paga? ¿Dais factura?',
    respuesta: ['Por **transferencia** o **en metálico**. Siempre te damos factura o recibo.'],
    claves: ['pago', 'pagar', 'tarjeta', 'bizum', 'transferencia', 'efectivo', 'metalico', 'factura', 'recibo', 'formas de pago', 'pagar con tarjeta'],
    siguientes: ['precio', 'cambios', 'minimo-horas'],
  },
  {
    id: 'cambios', tema: 'presupuesto', pregunta: '¿Y si tengo que cambiar o cancelar una limpieza? ¿Hay permanencia?',
    respuesta: ['Avísanos con al menos **24 horas** de antelación. Si eres cliente fijo y no avisas a tiempo, se aplica una penalización.', 'La permanencia depende de tu contrato: si firmas por un año, es de un año.'],
    claves: ['cancelar', 'cancelo', 'si cancelo me cobrais', 'anular', 'aplazar', 'cambiar el dia', 'cambiar la hora', 'cambiar de dia', 'cambiar la cita', 'cambiar el dia de la limpieza', 'permanencia', 'penalizacion', 'darme de baja', 'contrato'],
    siguientes: ['pago', 'horario', 'contacto'],
  },
  {
    id: 'minimo-horas', tema: 'presupuesto', pregunta: '¿Hay un mínimo de horas? ¿Hacéis descuentos?',
    respuesta: ['Por la mañana, sí: **4 horas como mínimo**, con cualquier plan. Por la tarde somos más flexibles: de **2 a 4 horas**, según la disponibilidad que tengamos.', 'Si contratas muchas horas, como en una Limpieza General grande, podemos hacerte un descuento. Lo vemos contigo en el presupuesto.'],
    claves: ['descuento', 'promocion', 'oferta', 'minimo', 'horas minimas', 'minimo de horas'],
    espera: true, siguientes: ['duracion', 'precio', 'horario'],
  },

  // ── Planes y servicios ─────────────────────────────────────────────────────
  {
    id: 'planes', tema: 'servicios', pregunta: '¿Qué planes tenéis?',
    respuesta: [
      'Cuatro planes, y cada uno suma al anterior:',
      [
        '**M · Mantenimiento** (2 a 3 horas): muebles, superficies, baños desinfectados y suelo fregado.',
        '**MA · Mantenimiento Amplio** (3 a 4 horas): además, movemos los muebles ligeros para limpiar debajo.',
        '**MAS · Amplio Solución** (4 a 5 horas): limpieza profunda, con techos, paredes e interior de muebles.',
        '**MASS · Amplio Solución Sostenible** (5 a 6 horas): lo más completo; también ordenamos tu ropa y tus cosas y ponemos una lavadora.',
      ],
      'Aparte están la Limpieza General, para empezar de cero, y la desinfección.',
    ],
    claves: ['~plan', '~servicio', 'que planes hay', 'ofreceis', 'tipos de limpieza', 'que haceis', 'que limpiais', 'que incluye', 'que entra', 'baño', 'mantenimiento', 'solucion', 'mass', '01m', '02ma', '03mas', '04mass'],
    ver: [{ texto: 'Ver qué hacemos en cada plan', a: 'limpieza-de-casas-sevilla.html' }], siguientes: ['elegir-plan', 'duracion', 'limpieza-general'],
  },
  {
    id: 'elegir-plan', tema: 'servicios', pregunta: '¿Qué plan me conviene?',
    respuesta: [
      'Como orientación:',
      [
        'Si quieres tener la casa al día: **M** o **MA**.',
        'Si necesitas una limpieza profunda: **MAS**.',
        'Si además quieres orden y colada: **MASS**.',
        'Si es la primera vez o la casa es nueva: **Limpieza General**.',
      ],
      'Si no lo tienes claro, marca «Aún no lo sé» al apuntarte y te asesoramos.',
    ],
    claves: ['conviene', 'recomendais', 'recomendar', 'aconsejais', 'elegir', 'elijo', 'escoger', 'diferencia entre planes', 'diferencia entre m y ma', 'cual es mejor', 'mejor plan', 'cual me'],
    ver: [{ texto: 'Comparar los planes', a: 'limpieza-de-casas-sevilla.html' }], espera: true, siguientes: ['planes', 'limpieza-general', 'duracion'],
  },
  {
    id: 'duracion', tema: 'servicios', pregunta: '¿Cuánto dura cada servicio?',
    respuesta: [
      'Depende del plan y de los metros de tu casa:',
      ['**M**: de 2 a 3 horas.', '**MA**: de 3 a 4 horas.', '**MAS**: de 4 a 5 horas.', '**MASS**: de 5 a 6 horas.'],
      'La Limpieza General es la más larga, porque incluye MAS y MASS.',
    ],
    claves: ['dura', 'duracion', 'tarda', 'tardais', '~tiempo', '~horas', 'cuantas horas', 'cuanto dura', 'cuanto tarda', 'cuanto tardais'],
    ver: [{ texto: 'Ver los planes', a: 'limpieza-de-casas-sevilla.html' }], siguientes: ['precio', 'elegir-plan', 'frecuencia'],
  },
  {
    id: 'frecuencia', tema: 'servicios', pregunta: '¿Cada cuánto podéis venir?',
    respuesta: ['Con la frecuencia que elijas: **semanal, quincenal o mensual**. Y si solo necesitas una limpieza, también puedes pedirla una sola vez.'],
    claves: ['frecuencia', 'semanal', 'quincenal', 'mensual', 'periodico', 'cada semana', 'cada mes', 'cada quince dias', 'cada cuanto venis', 'cada cuanto podeis', 'una sola vez', 'solo una vez', 'solo un dia', 'puntual', 'a la semana', 'al mes'],
    ver: [{ texto: 'Ver el mantenimiento periódico', a: 'limpieza-de-casas-sevilla.html' }], siguientes: ['tareas-periodicas', 'planes', 'precio'],
  },
  {
    id: 'tareas-periodicas', tema: 'servicios', pregunta: '¿Qué tareas se hacen cada cierto tiempo?',
    respuesta: ['En el mantenimiento periódico, además de lo de cada visita, limpiamos la nevera por dentro una vez al mes, y cada seis meses hidratamos las cortinas y desinfectamos los colchones.'],
    claves: ['cortinas', 'visillos', 'cada cierto tiempo', 'tareas', 'seis meses', 'cada seis meses', 'hidratar'],
    siguientes: ['frecuencia', 'colchones', 'electrodomesticos'],
  },
  {
    id: 'limpieza-general', tema: 'servicios', pregunta: '¿Qué es la Limpieza General?',
    respuesta: [
      'Es nuestra limpieza a fondo más completa, para la primera vez que trabajamos contigo o para una casa nueva antes de entrar a vivir. Incluye los planes MAS y MASS: movemos y desmontamos los electrodomésticos y limpiamos techos, paredes e interior de los muebles.',
      'El tiempo depende de los metros; te lo concretamos en el presupuesto.',
    ],
    claves: ['general', 'limpieza general', 'a fondo', 'profunda', 'primera vez', 'desde cero', 'de cero', 'casa nueva', 'piso nuevo', 'lg'],
    ver: [{ texto: 'Ver la Limpieza General', a: 'limpieza-general-sevilla.html' }], espera: 'LG', siguientes: ['fin-de-obra', 'electrodomesticos', 'precio'],
  },
  {
    id: 'fin-de-obra', tema: 'servicios', pregunta: '¿Hacéis limpieza de fin de obra o mudanza?',
    respuesta: [
      'Sí. Después de una obra o una reforma, lo normal es hacerlo en **3 visitas, en días seguidos**:',
      ['**Primera:** quitamos lo más gordo.', '**Segunda:** eliminamos los restos de pintura, cemento y similares.', '**Tercera:** rematamos y te entregamos la casa lista para vivir.'],
      'Si quedan restos de la obra que estorben para limpiar, normalmente los retiramos, salvo que sean muy grandes o pesados.',
      'El presupuesto depende de las horas que hagan falta y del acceso: si es difícil aparcar, descargar o mover los restos, como puede pasar en el centro, el precio por hora es algo mayor. También limpiamos si te mudas, antes de entrar.',
    ],
    claves: ['obra', 'reforma', 'mudanza', 'mudarme', 'mudo', 'escombro', 'albañiles', 'pintores', 'fin de obra', 'entrar a vivir', 'polvo de obra', 'cemento', 'cuantas visitas', 'restos de obra'],
    ver: [{ texto: 'Ver la Limpieza General', a: 'limpieza-general-sevilla.html' }], espera: 'LG', siguientes: ['limpieza-general', 'precio'],
  },
  {
    id: 'ozono', tema: 'servicios', pregunta: '¿Qué diferencia hay entre desinfectar por fricción y con ozono?',
    respuesta: [
      'Por **fricción**, limpiamos y desinfectamos frotando las superficies con producto desinfectante.',
      'Con **ozono**, un generador lo libera en forma de gas, que llega a todo el espacio. Puede hacerse con limpieza previa o sin ella, como servicio aparte o sumado a tu plan.',
    ],
    claves: ['ozono', 'desinfeccion', 'desinfectar', 'desinfectais', 'friccion', 'generador', 'gas', 'virus', 'bacterias'],
    ver: [{ texto: 'Ver la desinfección', a: 'desinfeccion-ozono-sevilla.html' }], espera: 'DES', siguientes: ['ozono-fuera', 'ozono-limpiar-antes', 'colchones'],
  },
  {
    id: 'ozono-fuera', tema: 'servicios', pregunta: '¿Hay que salir de casa durante el ozono?',
    respuesta: ['Sí, hay que salir: mientras el generador libera el ozono no puede haber nadie dentro, ni personas ni animales. Al terminar se ventila bien antes de volver a entrar.'],
    claves: ['salir de casa ozono', 'ozono peligroso', 'ozono toxico', 'ozono seguro', 'ozono animales', 'ozono mascotas', 'ozono perro', 'ozono gato', 'ozono niños', 'ozono bebe', 'ozono dentro', 'ventilar', 'peligroso', 'toxico', 'salir de casa', 'irme de casa', 'salir del piso'],
    ver: [{ texto: 'Ver la desinfección', a: 'desinfeccion-ozono-sevilla.html' }], siguientes: ['ozono-dura', 'ozono', 'ozono-limpiar-antes'],
  },
  {
    id: 'ozono-limpiar-antes', tema: 'servicios', pregunta: '¿Hace falta limpiar antes del ozono?',
    respuesta: ['No hace falta: la desinfección con ozono puede hacerse con limpieza previa o sin ella, como servicio aparte. Si quieres, la juntamos con tu limpieza.'],
    claves: ['limpiar antes', 'que limpiar antes', 'limpieza previa', 'limpiar antes del ozono', 'solo ozono', 'ozono sin limpieza', 'ozono sin limpiar', 'ozono antes'],
    espera: 'DES', siguientes: ['ozono', 'ozono-fuera'],
  },
  {
    id: 'colada-plancha', tema: 'servicios', pregunta: '¿Os encargáis de la colada y la plancha?',
    respuesta: [
      'En el plan **MASS** dejamos al menos una lavadora puesta y la ropa tendida y, si contratas plancha, un mínimo de siete prendas planchadas.',
      'En el **MA**, como detalle extra, ponemos y vaciamos la lavadora o el lavavajillas.',
    ],
    claves: ['colada', 'plancha', 'lavadora', 'lavar ropa', 'lavar la ropa', 'tender', 'tendeis', 'lavavajillas', 'fregar platos', 'fregar los platos', 'platos', 'camisas'],
    siguientes: ['orden', 'planes', 'plus-mass'],
  },
  {
    id: 'orden', tema: 'servicios', pregunta: '¿Podéis ordenar la ropa y los armarios?',
    respuesta: ['Sí, si quieres. Ordenamos con el método de **Marie Kondo**: la ropa doblada en vertical y agrupada por tipo, color y temporada. Va incluido en el plan **MASS** y, si lo pides, lo sumamos a cualquier otro.'],
    claves: ['ordenar', 'ordenais', 'orden', 'organizar', 'organizais', 'armario', 'cajones', 'marie kondo', 'kondo', 'doblar', 'doblais', 'ropa', 'trastero', 'recoger'],
    siguientes: ['cosas-en-su-sitio', 'colada-plancha', 'planes'],
  },
  {
    id: 'patio-plantas', tema: 'servicios', pregunta: '¿Limpiáis también el patio y las plantas?',
    respuesta: ['Sí. Limpiamos patios y balcones si lo necesitas y, si lo contratas, mantenemos las plantas exteriores con nuestra propia maquinaria.'],
    claves: ['patio', 'balcon', 'terraza', 'azotea', 'jardin', 'planta', 'plantas', 'macetas', 'exterior', 'regar'],
    espera: true, siguientes: ['planes', 'ventanas'],
  },
  {
    id: 'electrodomesticos', tema: 'servicios', pregunta: '¿Limpiáis los electrodomésticos?',
    respuesta: [
      'Sí. En el plan **MAS** y en el **MASS** los desmontamos para limpiarlos, y en la **Limpieza General** además los movemos para limpiar a fondo lo que hay detrás.',
      'En el mantenimiento periódico limpiamos la nevera por dentro una vez al mes.',
    ],
    claves: ['electrodomestico', 'nevera', 'frigorifico', 'horno', 'campana', 'microondas', 'vitroceramica', 'extractor', 'cocina'],
    ver: [{ texto: 'Ver qué hacemos en cada plan', a: 'limpieza-de-casas-sevilla.html' }], siguientes: ['planes', 'tareas-periodicas', 'limpieza-general'],
  },
  {
    id: 'colchones', tema: 'servicios', pregunta: '¿Desinfectáis los colchones?',
    respuesta: ['Sí. En el mantenimiento periódico, cada seis meses, junto con las cortinas. En el plan **MAS**, además, el colchón desinfectado es nuestro detalle extra.'],
    claves: ['colchon', 'acaros', 'cada cuanto se desinfectan los colchones'],
    ver: [{ texto: 'Ver fotos del antes y el después', a: 'desinfeccion-ozono-sevilla.html' }], siguientes: ['ozono', 'tareas-periodicas', 'plus-mass'],
  },
  {
    id: 'plus-mass', tema: 'servicios', pregunta: '¿Qué es el «Plus MASS»?',
    respuesta: ['Un detalle de más que añadimos en cada visita y que no esperabas: tu ropa doblada, el lavavajillas vacío, los grifos sin cal o el colchón desinfectado. Todos los planes lo incluyen.'],
    claves: ['plus', 'plus mass', 'detalle', 'detalle extra', 'regalo', 'grifos', 'cal'],
    siguientes: ['planes', 'metodo'],
  },
  {
    id: 'ozono-dura', tema: 'servicios', pregunta: '¿Cuánto dura la desinfección con ozono?',
    respuesta: ['Cuenta con unas **24 horas sin poder entrar en casa**, según la superficie que haya que desinfectar. Si además hacemos la limpieza, el servicio completo lleva **3 días como mínimo**.'],
    claves: ['cuanto dura el ozono', 'cuanto tarda el ozono', 'cuantas horas el ozono', 'cuantas horas tarda el ozono', 'ozono dura', 'ozono tarda', 'ozono horas', 'ozono tiempo', 'cuando puedo volver a entrar', 'volver a casa ozono'],
    ver: [{ texto: 'Ver la desinfección', a: 'desinfeccion-ozono-sevilla.html' }], siguientes: ['ozono-fuera', 'ozono-limpiar-antes', 'ozono'],
  },
  {
    id: 'otros-espacios', tema: 'servicios', pregunta: '¿Limpiáis oficinas, locales, comunidades o pisos turísticos?',
    respuesta: ['Sí, todo: además de casas y pisos, limpiamos **oficinas, locales, comunidades y pisos turísticos**.'],
    claves: ['oficina', 'local', 'locales', 'negocio', 'tienda', 'comunidad', 'comunidades de vecinos', 'portal', 'escalera', 'airbnb', 'turistico', 'vacacional', 'booking', 'pisos turisticos', 'precio para un local'],
    espera: true, siguientes: ['presupuesto', 'zona', 'horario'],
  },
  {
    id: 'camas-alfombras', tema: 'servicios', pregunta: '¿Hacéis las camas? ¿Laváis alfombras?',
    respuesta: ['Sí, las dos cosas. Dinos al pedir presupuesto qué necesitas y lo tenemos en cuenta.'],
    claves: ['cama', 'camas', 'sabanas', 'alfombra', 'lavar alfombras'],
    espera: true, siguientes: ['colada-plancha', 'colchones', 'planes'],
  },

  // ── Cómo cuidamos tu casa ──────────────────────────────────────────────────
  {
    id: 'productos', tema: 'casa', pregunta: '¿Usáis mis productos o los vuestros?',
    respuesta: ['En los planes **M** y **MA** trabajamos con tus productos. En el **MAS** y el **MASS** llevamos los nuestros, ecológicos, y nuestras máquinas: aspiradora y abrillantadora-fregadora.'],
    claves: ['producto', 'productos', 'ecologico', 'sostenible', 'lejia', 'quimicos', 'detergente', 'maquina', 'maquinaria', 'aspiradora', 'material de limpieza', 'traeis', 'llevais', 'tengo que comprar', 'utensilios', 'fregona', 'medio ambiente'],
    siguientes: ['materiales', 'suelos', 'planes'],
  },
  {
    id: 'materiales', tema: 'casa', pregunta: '¿Cuidáis los materiales delicados?',
    respuesta: [
      'Sí, cada material tiene su procedimiento:',
      ['La **madera**, casi sin agua y sin productos agresivos.', 'La **piedra** y el **metacrilato**, con productos suaves y paños que no rayan.', 'Los **tapizados**, según su tejido.'],
      'Y siempre secamos bien para que no queden marcas ni humedad.',
    ],
    claves: ['material', 'materiales', 'delicado', 'madera', 'piedra', 'marmol', 'granito', 'metacrilato', 'tapizado', 'tapiceria', 'sofa', 'rayar', 'rayais', 'muebles antiguos'],
    siguientes: ['suelos', 'productos', 'cosas-en-su-sitio'],
  },
  {
    id: 'suelos', tema: 'casa', pregunta: '¿Cómo limpiáis los suelos?',
    respuesta: ['Según el suelo: el mate, humedeciendo por el lado ancho de la baldosa y absorbiendo después; el brillante, igual y terminando con mopa. Techos y paredes, siempre antes que el suelo, para que no caiga nada sobre lo limpio.'],
    claves: ['suelo', 'baldosa', 'losa', 'azulejo', 'mopa', 'fregar', 'fregais', 'abrillantar', 'parquet', 'tarima', 'techo', 'pared'],
    siguientes: ['materiales', 'ventanas'],
  },
  {
    id: 'ventanas', tema: 'casa', pregunta: '¿Limpiáis ventanas y persianas?',
    respuesta: ['Sí. Las ventanas, de fuera a dentro y secadas con un paño de algodón para que no queden marcas. Las persianas, por dentro y por fuera, siempre que se pueda llegar con seguridad: si no, no se limpia esa parte y te avisamos.'],
    claves: ['ventana', 'ventanal', 'cristal', 'cristales', 'persiana', 'vidrio', 'mampara'],
    siguientes: ['suelos', 'patio-plantas', 'planes'],
  },
  {
    id: 'cosas-en-su-sitio', tema: 'casa', pregunta: '¿Vais a cambiar mis cosas de sitio?',
    respuesta: ['Solo lo que tú quieras. Dejamos la organización que nos indiques, siempre a tu gusto. Y si quieres, también ordenamos tu ropa y tus armarios.'],
    claves: ['cambiar de sitio', 'mis cosas', 'cosas de sitio', 'sitio', 'mover cosas', 'moveis', 'tocar', 'tocais'],
    siguientes: ['orden', 'a-tu-manera'],
  },
  {
    id: 'a-tu-manera', tema: 'casa', pregunta: '¿Os adaptáis a cómo me gusta tener la casa?',
    respuesta: ['Sí. Hay quien prefiere que cuidemos cada detalle y quien prefiere que nos organicemos y le contemos qué hemos hecho; hay casas con horario flexible y otras con hora de salida. Nos fijamos en lo que necesitas y nos adaptamos.'],
    claves: ['adaptais', 'adaptar', 'gusta', 'gusto', 'a mi manera', 'mi manera', 'flexible', 'personalizado', 'a medida', 'manias'],
    siguientes: ['cosas-en-su-sitio', 'frecuencia', 'metodo'],
  },
  {
    id: 'metodo', tema: 'casa', pregunta: '¿En qué consiste el método MASS?',
    respuesta: [
      'No limpiamos al azar: seguimos siempre el mismo orden para que nada se ensucie dos veces.',
      ['Dentro o fuera primero, según la estación.', 'La zona que más lo necesita, antes que el resto.', 'De arriba abajo y de dentro a fuera.', 'Al final, todo en su sitio, como tú quieras.'],
    ],
    claves: ['metodo', 'metodo mass', 'como trabajais', 'como limpiais', 'como lo haceis', 'procedimiento', 'proceso'],
    ver: [{ texto: 'Ver el método', a: '/#metodo' }], siguientes: ['plus-mass', 'materiales', 'planes'],
  },
  {
    id: 'mascotas', tema: 'casa', pregunta: '¿Trabajáis en casas con mascotas?',
    respuesta: ['Sí, sin problema. La única excepción son las serpientes.'],
    claves: ['mascota', 'perro', 'gato', 'animales', 'serpiente'],
    siguientes: ['ozono-fuera', 'a-tu-manera', 'productos'],
  },
  {
    id: 'llaves', tema: 'casa', pregunta: '¿Tengo que estar en casa durante la limpieza?',
    respuesta: ['No hace falta. Si nos dejas las llaves, te damos un **recibo de entrega** y acordamos contigo las horas en las que estaremos en la vivienda.'],
    claves: ['llave', 'llaves', 'dejar las llaves', 'estar en casa', 'tengo que estar en casa', 'estar presente', 'estar yo', 'no estoy en casa', 'si no estoy'],
    siguientes: ['misma-persona', 'seguro', 'horario'],
  },

  // ── Sobre MASSolis ─────────────────────────────────────────────────────────
  {
    id: 'zona', tema: 'massolis', pregunta: '¿En qué zona trabajáis?',
    respuesta: ['Trabajamos en **Sevilla y en todos los pueblos de la provincia**.'],
    claves: ['zona', 'sevilla', 'barrio', 'pueblo', 'provincia', 'municipio', 'aljarafe', 'triana', 'nervion', 'macarena', 'remedios', 'dos hermanas', 'mairena', 'tomares', 'bormujos', 'alcala', 'montequinto', 'desplazais', 'huelva', 'cadiz', 'cordoba', 'donde estais', 'donde trabajais', 'donde limpiais', 'vais a', 'venis a', 'ubicacion', 'direccion'],
    espera: true, siguientes: ['presupuesto', 'horario', 'contacto'],
  },
  {
    id: 'contacto', tema: 'massolis', pregunta: '¿Cómo hablo con vosotros?',
    respuesta: [
      'Escríbenos a **adm@massolis.com** y te respondemos sin compromiso.',
      'Si prefieres que te llamemos, deja tu teléfono al apuntarte a la lista de espera.',
    ],
    claves: ['contacto', 'contactar', 'telefono', 'llamar', 'llamo', 'numero', 'whatsapp', 'correo', 'email', 'mail', 'escribir', 'hablar', 'hablo', 'persona', 'humano', 'instagram', 'redes'],
    correo: true, espera: true, ver: [{ texto: 'Instagram', a: 'https://www.instagram.com/massolis.sevilla/' }], siguientes: ['presupuesto', 'zona'],
  },
  {
    id: 'personal', tema: 'massolis', pregunta: '¿Es como contratar a una limpiadora por horas?',
    respuesta: ['Es parecido, pero sin que tengas que ocuparte de nada más: el personal es de MASSolis y nosotros organizamos el servicio. Tú solo eliges las horas y la frecuencia.'],
    claves: ['limpiadora', 'limpiador', 'empleada', 'empleada del hogar', 'asistenta', 'personal', 'equipo', 'por horas', 'quien viene', 'alta seguridad social', 'seguridad social', 'trabajadoras', 'chica'],
    siguientes: ['quienes-somos', 'precio', 'frecuencia'],
  },
  {
    id: 'quienes-somos', tema: 'massolis', pregunta: '¿Quiénes sois?',
    respuesta: ['Una empresa de limpieza y desinfección de hogares en Sevilla. La fundó **María Solís**, que creó el método MASS para dar a cada cliente el cuidado que se merece. Su lema: «Con corazón todo se hace MASS y mejor».'],
    claves: ['quienes sois', 'quien sois', 'maria', 'fundadora', 'dueña', 'jefa', 'empresa', 'historia', 'sobre vosotros'],
    ver: [{ texto: 'Conocer MASSolis', a: '/#nosotros' }], siguientes: ['metodo', 'opiniones'],
  },
  {
    id: 'opiniones', tema: 'massolis', pregunta: '¿Dónde leo o dejo una opinión?',
    respuesta: ['En la portada tienes las opiniones de nuestros clientes, cada una con su origen. Si ya eres cliente, ahí mismo puedes dejar la tuya: la revisamos antes de publicarla.'],
    claves: ['opinion', 'opiniones', 'reseña', 'reseñas', 'valoracion', 'estrellas', 'referencias', 'clientes', 'fiables', 'confianza'],
    ver: [{ texto: 'Ver las opiniones', a: '/#opiniones' }], siguientes: ['quienes-somos', 'contacto'],
  },
  {
    id: 'misma-persona', tema: 'massolis', pregunta: '¿Viene siempre la misma persona?',
    respuesta: ['Sí, siempre va la misma persona a tu casa.'],
    claves: ['misma persona', 'misma chica', 'mismas personas', 'siempre la misma'],
    siguientes: ['personal', 'llaves', 'seguro'],
  },
  {
    id: 'seguro', tema: 'massolis', pregunta: '¿Qué pasa si se rompe algo? ¿Tenéis seguro?',
    respuesta: ['Tenemos seguro, y está recogido en tu contrato.'],
    claves: ['seguro de responsabilidad', 'teneis seguro', 'tienen seguro', 'seguro', 'rompe', 'romper', 'rompeis', 'roto', 'daño'],
    siguientes: ['materiales', 'llaves', 'contacto'],
  },
  {
    id: 'empleo', tema: 'massolis', pregunta: 'Busco trabajo, ¿dónde mando el currículum?',
    respuesta: ['Envíalo a **adm@massolis.com**.'],
    claves: ['curriculum', 'cv', 'empleo', 'vacante', 'trabajar con vosotros', 'trabajar para vosotros', 'trabajar en massolis', 'busco trabajo', 'buscais gente', 'buscais personal', 'contratais gente', 'oferta de trabajo'],
    correo: true, siguientes: ['quienes-somos', 'contacto'],
  },
  {
    id: 'privacidad', tema: 'massolis', pregunta: '¿Guardáis lo que escribo aquí?',
    respuesta: ['Este chat no guarda ni envía lo que escribes: es automático, con las respuestas ya escritas, y funciona dentro de tu navegador. Al cerrar la página se borra todo. La web tampoco usa cookies.'],
    claves: ['privacidad', 'cookies', 'guardais', 'guardar', 'proteccion de datos', 'rgpd', 'mis datos', 'inteligencia artificial', 'robot', 'bot', 'ia'],
    ver: [{ texto: 'Política de privacidad', a: 'privacidad.html' }], siguientes: ['que-datos', 'contacto'],
  },
]

// Asuntos que la web no cuenta. El chat los reconoce para no contestar otra cosa: dice que no lo sabe y ofrece el correo.
// Cuando tengamos la respuesta, se quita de aquí y se añade arriba como una pregunta más.
export const sinRespuesta = [
  { id: 'otros-sitios', claves: ['nave', 'colegio', 'restaurante', 'garaje', 'clinica', 'inquilinos'] },
  { id: 'sueldo', claves: ['sueldo', 'cuanto pagais'] },
  { id: 'otros-pagos', claves: ['domiciliar', 'fianza', 'señal'] },
  { id: 'reclamaciones', claves: ['reclamar', 'reclamacion', 'queja', 'garantia', 'robo'] },
  { id: 'equipo', claves: ['cuantas personas'] },
  { id: 'noche', claves: ['noche', 'por la noche'] },
  { id: 'otros-servicios', claves: ['piscina', 'fachada', 'plaga', 'cucaracha', 'grafiti', 'cuidar niños', 'cuidar mayores', 'cocinar', 'comida', 'alergia', 'alergico', 'ingles', 'idiomas'] },
]

export const textos = {
  noLoSe: ['Eso no lo tengo en mis respuestas y prefiero no inventármelo.', `Escríbenos a **${CORREO}** y te respondemos sin compromiso.`],
  noEntiendo: ['No he encontrado la respuesta. Prueba con otras palabras o elige una de estas preguntas.', `También puedes escribirnos a **${CORREO}**.`],
  todas: ['Estas son todas las preguntas que sé contestar:'],
  hola: ['¡Hola! ¿Qué quieres saber?'],
  gracias: ['¡A ti! Si te surge otra duda, aquí estoy.'],
  adios: ['¡Hasta pronto!'],
}
