// Servicio de envío de los formularios de massolis.com: presupuesto y opiniones.
// Vive en Google Apps Script, en la cuenta adm@massolis.com (Google Workspace de la empresa),
// publicado como «Aplicación web» (se ejecuta como adm@, acceso: cualquier usuario).
// Recibe la solicitud de presupuesto o la opinión desde la web y la envía por correo a adm@massolis.com.
// Desde el 8/12/2026 la solicitud de presupuesto es una LISTA DE ESPERA (pedido del usuario: ahora no se puede atender a
// todos): el aviso llega con el asunto «Lista de espera · …» y las personas se atienden por orden de llegada.
// Las opiniones llegan con el correo de quien la escribe, para comprobar que es cliente antes de publicarla.
// Si se cambia este archivo, hay que pegarlo en el proyecto de Apps Script y publicar una versión nueva
// en Implementar → Gestionar implementaciones → editar → Versión: nueva (la dirección no cambia).

var DESTINO = 'adm@massolis.com';
// Topes contra envíos masivos, separados: agotar el de opiniones no bloquea los presupuestos.
var TOPES = {
  presupuesto: { porHora: 30, porDia: 150 },
  opinion: { porHora: 10, porDia: 40 }
};
var MAX_POR_PERSONA = 4;      // envíos por hora con el mismo correo o teléfono
var MAX_TAMANO = 20000;       // caracteres de todo el envío
var CLAVE_DIA = 'envios-del-dia'; // propiedad del script con el contador de hoy

var SERVICIOS = {
  '01M': '01M · Mantenimiento', '02MA': '02MA · Mantenimiento Amplio', '03MAS': '03MAS · Amplio Solución',
  '04MASS': '04MASS · Amplio Solución Sostenible', 'LG': 'LG · Limpieza General', 'DES': 'Desinfección',
  'NS': 'Aún no lo sé (asesoradme)'
};

function respuesta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function texto(x, max) {
  return (typeof x === 'string' ? x : '').trim().slice(0, max || 200);
}

// Para el asunto: sin saltos de línea ni caracteres de control
function unaLinea(s) {
  return s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim();
}

function html(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function huella(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join('').slice(0, 40);
}

// Contador del día (hora UTC). Va en las propiedades del script porque la caché dura 6 horas como mucho.
// Solo guarda la fecha y dos números, siempre en la misma propiedad: el día siguiente sustituye al anterior.
// Si no se puede leer devuelve null, y entonces tampoco se escribe: pondría el contador a uno. Si lo guardado no se
// entiende, se empieza de nuevo.
function contadorDeHoy(hoy) {
  var crudo, guardado = null;
  try { crudo = PropertiesService.getScriptProperties().getProperty(CLAVE_DIA); }
  catch (err) { console.error('Contador del día no disponible: ' + err); return null; }
  try { guardado = JSON.parse(crudo); }
  catch (err) { console.error('Contador del día estropeado: ' + err); }
  var deHoy = guardado && guardado.fecha === hoy ? guardado : {};
  var numero = function (n) { return typeof n === 'number' && isFinite(n) && n > 0 ? Math.floor(n) : 0; };
  return { fecha: hoy, presupuesto: numero(deHoy.presupuesto), opinion: numero(deHoy.opinion) };
}

// Apunta un envío y dice si cabe: 'si', 'limite' (demasiados) o 'repetido' (ya llegó el mismo en la última hora).
// Todo con un candado, para que varios envíos a la vez no se salten el tope.
// Hay dos contadores independientes: el de la hora (caché) y el del día (propiedades). Si uno falla, el envío se
// acepta y el otro sigue poniendo límite. Si no se puede apuntar en ninguno, se rechaza: no se queda sin límite, y la
// web ofrece entonces escribir a adm@massolis.com.
function apuntar(tipo, personas, contenido) {
  var candado = LockService.getScriptLock();
  if (!candado.tryLock(10000)) return 'limite';
  try {
    var ahora = new Date();
    var dia = contadorDeHoy(Utilities.formatDate(ahora, 'Etc/UTC', 'yyyyMMdd'));
    if (dia && dia[tipo] >= TOPES[tipo].porDia) return 'limite';

    var enLaHora = false;
    try {
      var cache = CacheService.getScriptCache();
      var repetido = claveRepetido(tipo, contenido);
      if (cache.get(repetido)) return 'repetido';
      var claves = [{ clave: tipo + '-h-' + Utilities.formatDate(ahora, 'Etc/UTC', 'yyyyMMddHH'), tope: TOPES[tipo].porHora }];
      personas.filter(String).forEach(function (p) {
        claves.push({ clave: 'p-' + huella(tipo + '|' + p.toLowerCase().replace(/\s+/g, '')), tope: MAX_POR_PERSONA });
      });
      var cabe = claves.every(function (c) { return Number(cache.get(c.clave) || 0) < c.tope; });
      if (!cabe) return 'limite';
      claves.forEach(function (c) { cache.put(c.clave, String(Number(cache.get(c.clave) || 0) + 1), 3600); });
      cache.put(repetido, '1', 3600);
      enLaHora = true;
    } catch (err) { console.error('Contador de la hora no disponible: ' + err); }

    var enElDia = false;
    if (dia) try {
      dia[tipo]++;
      PropertiesService.getScriptProperties().setProperty(CLAVE_DIA, JSON.stringify(dia));
      enElDia = true;
    } catch (err) { console.error('Contador del día no disponible: ' + err); }

    return enLaHora || enElDia ? 'si' : 'limite';
  } finally {
    candado.releaseLock();
  }
}

function claveRepetido(tipo, contenido) {
  return 'r-' + huella(tipo + '|' + contenido);
}

// Si el correo no ha salido, el mismo envío se puede volver a intentar.
function olvidar(tipo, contenido) {
  try { CacheService.getScriptCache().remove(claveRepetido(tipo, contenido)); }
  catch (err) { console.error('No se pudo olvidar el envío: ' + err); }
}

function tabla(datos) {
  // Colores de la marca (zona-de-trabajo/correos-de-marca.md): recuadro #E9EEF7 con borde #D7DEEC
  return '<table style="border-collapse:collapse;border:1px solid #D7DEEC;max-width:600px">' + datos.map(function (f) {
    return '<tr><th style="text-align:left;padding:6px 12px;background:#E9EEF7;color:#0A1638;vertical-align:top;border-bottom:1px solid #D7DEEC">' + f[0] +
      '</th><td style="padding:6px 12px;white-space:pre-wrap;border-bottom:1px solid #D7DEEC">' + html(f[1]) + '</td></tr>';
  }).join('') + '</table>';
}

// Opinión nueva: se envía a adm@ para comprobar que es de un cliente antes de publicarla
function opinion(d) {
  var nombre = texto(d.nombre, 40), email = texto(d.email, 160), comentario = texto(d.texto, 400);
  var estrellas = Math.round(Number(d.estrellas));
  if (!nombre || !email || comentario.length < 10 || !(estrellas >= 1 && estrellas <= 5) || d.privacidad !== true) return respuesta({ ok: false, error: 'faltan' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return respuesta({ ok: false, error: 'correo' });
  var cabe = apuntar('opinion', [email], JSON.stringify([nombre, email, comentario, estrellas]));
  if (cabe === 'repetido') return respuesta({ ok: true });
  if (cabe !== 'si') return respuesta({ ok: false, error: 'limite' });

  var etiquetas = Array.isArray(d.etiquetas) ? d.etiquetas.map(function (x) { return texto(x, 40); }).filter(String).slice(0, 6).join(', ') : '';
  var datos = [
    ['Valoración', '★'.repeat(estrellas) + '☆'.repeat(5 - estrellas) + ' (' + estrellas + ' de 5)'],
    ['Nombre (se publica)', nombre],
    ['Correo (no se publica)', email],
    ['Servicio', texto(d.plan, 60) || '—'],
    ['Destaca', etiquetas || '—'],
    ['Comentario', comentario]
  ];
  try {
    MailApp.sendEmail({
      to: DESTINO,
      name: 'Web MASSolis',
      replyTo: email,
      subject: 'Opinión nueva para revisar · ' + estrellas + '★ · ' + unaLinea(nombre),
      body: 'Opinión nueva desde massolis.com. Antes de publicarla, comprueba que el correo es de un cliente.\n\n' +
        datos.map(function (f) { return f[0] + ': ' + f[1]; }).join('\n'),
      htmlBody: '<div style="font-family:\'Plus Jakarta Sans\',\'Segoe UI\',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1B2440;max-width:600px">' +
        '<p>Opinión nueva desde massolis.com. <b>Antes de publicarla, comprueba que el correo es de un cliente.</b></p>' +
        tabla(datos) +
        '<p>Si quieres preguntarle algo, pulsa «Responder»: el correo irá a ' + html(email) + '. ' +
        'Si no es de un cliente o no la vas a publicar, borra este correo en un mes como máximo (lo dice la política de privacidad).</p></div>'
    });
  } catch (err) {
    console.error('No se pudo enviar la opinión: ' + err);
    olvidar('opinion', JSON.stringify([nombre, email, comentario, estrellas]));
    return respuesta({ ok: false, error: 'envio' });
  }
  return respuesta({ ok: true });
}

function doGet() {
  return respuesta({ ok: true, servicio: 'presupuesto massolis.com' });
}

function doPost(e) {
  var d;
  try {
    var crudo = e.postData.contents;
    if (crudo.length > MAX_TAMANO) return respuesta({ ok: false, error: 'datos' });
    d = JSON.parse(crudo);
  } catch (err) { return respuesta({ ok: false, error: 'datos' }); }
  // Tiene que ser un objeto: un número, un texto, una lista o «null» no son un formulario.
  if (d === null || typeof d !== 'object' || Array.isArray(d)) return respuesta({ ok: false, error: 'datos' });

  // Campo trampa: las personas no lo ven; si viene relleno es un robot. Se responde bien y no se envía nada.
  if (texto(d.web)) return respuesta({ ok: true });

  if (d.tipo === 'opinion') return opinion(d);

  var nombre = texto(d.nombre, 120), email = texto(d.email, 160), telefono = texto(d.telefono, 40);
  // Dirección completa de la limpieza, obligatoria desde el 26/11/2026 (con al menos un número: portal o código postal)
  var direccion = texto(d.direccion, 200);
  if (!nombre || (!email && !telefono) || direccion.length < 8 || !/\d/.test(direccion) || d.privacidad !== true) return respuesta({ ok: false, error: 'faltan' });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return respuesta({ ok: false, error: 'correo' });

  var mensaje = texto(d.mensaje, 3000);
  var contenido = JSON.stringify([nombre, email, telefono, direccion, texto(d.plan, 60), mensaje]);
  var cabe = apuntar('presupuesto', [email, telefono], contenido);
  if (cabe === 'repetido') return respuesta({ ok: true });
  if (cabe !== 'si') return respuesta({ ok: false, error: 'limite' });

  var extras = Array.isArray(d.extras) ? d.extras.map(function (x) { return texto(x, 60); }).filter(String).slice(0, 10).join(', ') : '';
  var datos = [
    ['Servicio', SERVICIOS[texto(d.plan, 20)] || texto(d.plan, 60) || '—'],
    ['Vivienda', texto(d.vivienda, 60) || '—'],
    ['Metros', texto(d.metros, 20) || '—'],
    ['Frecuencia', texto(d.frecuencia, 40) || '—'],
    ['Extras', extras || '—'],
    ['Nombre', nombre],
    ['Teléfono', telefono || '—'],
    ['Correo', email || '—'],
    ['Dirección', direccion],
    ['Mensaje', mensaje || '—']
  ];

  var correo = {
    to: DESTINO,
    name: 'Web MASSolis',
    subject: 'Lista de espera · ' + unaLinea(datos[0][1]) + ' · ' + unaLinea(nombre),
    body: 'Nueva persona en la lista de espera desde massolis.com (solicitud de presupuesto).\n' +
      'En la web se le ha dicho que la llamaremos o le escribiremos por orden de llegada en cuanto haya un hueco.\n\n' +
      datos.map(function (f) { return f[0] + ': ' + f[1]; }).join('\n'),
    htmlBody: '<div style="font-family:\'Plus Jakarta Sans\',\'Segoe UI\',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1B2440;max-width:600px">' +
      '<p style="margin:0 0 14px"><b style="color:#0A1638">Nueva persona en la lista de espera</b> desde massolis.com (solicitud de presupuesto).</p>' +
      '<p style="margin:0 0 14px">En la web se le ha dicho que la llamaremos o le escribiremos por orden de llegada en cuanto haya un hueco.</p>' +
      tabla(datos) +
      (email ? '<p style="margin:14px 0 0">Para responder, pulsa «Responder»: el correo irá a ' + html(email) + '.</p>'
             : '<p style="margin:14px 0 0">La persona no ha dejado correo: llámala al teléfono indicado.</p>') +
      '</div>'
  };
  if (email) correo.replyTo = email;

  try {
    MailApp.sendEmail(correo);
  } catch (err) {
    console.error('No se pudo enviar: ' + err);
    olvidar('presupuesto', contenido);
    return respuesta({ ok: false, error: 'envio' });
  }
  return respuesta({ ok: true });
}
