// Portada de massolis.com: sección del símbolo, opiniones y su formulario. Va en su archivo, no dentro de la página,
// para que la política de contenido (Content-Security-Policy) no admita código escrito en la página.
(() => {
  // Sección del símbolo: dibuja el infinito con el destello al llegar a ella
  const eco = document.querySelector('.eco');
  if (eco) {
    const linea = document.getElementById('inf-anim');
    eco.style.setProperty('--L', Math.ceil(linea.getTotalLength()));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      eco.classList.add('quieto');
    } else {
      const animar = () => {
        eco.classList.remove('play');
        void eco.offsetWidth;            // reinicia las animaciones CSS
        eco.classList.add('play');
        document.getElementById('recorrido').beginElement();
      };
      const io = new IntersectionObserver(entradas => {
        if (entradas.some(e => e.isIntersecting)) { animar(); io.disconnect(); }
      }, { threshold: .45 });
      io.observe(eco);
      // Al pulsar el logo (o Intro/Espacio con el teclado), la animación vuelve a empezar
      const logoEco = eco.querySelector('.eco-logo');
      logoEco.addEventListener('click', animar);
      logoEco.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); animar(); } });
    }
  }
  // Servicio que envía las solicitudes de presupuesto y las opiniones nuevas a adm@massolis.com: Google Apps Script en la cuenta adm@massolis.com
  // (código en _servicio-presupuesto/Codigo.gs). Si fallara, se ofrece escribir directamente a adm@massolis.com.
  const ENVIO_PRESUPUESTOS = 'https://script.google.com/macros/s/AKfycbwiZe72M6XBN9bN_XOy8Alh6etMBYKDu5Sxz1XNWWkeIf62L0nBWdMdjhQ2XWaYp-hsJg/exec';
  // Opiniones: media, total y formulario. Cada opinión nueva se envía a adm@massolis.com con el correo de quien la escribe,
  // para comprobar que es cliente antes de publicarla; en este navegador se ve como «pendiente de revisión».
  const grid = document.getElementById('op-grid');
  const form = document.getElementById('op-form');
  if (grid && form) {
    const CLAVE = 'massolis-opiniones';
    const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const iniciales = n => n.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '·';
    const estrellas = n => '★'.repeat(n) + '<span class="off">' + '★'.repeat(5 - n) + '</span>';
    const tarjeta = o => {
      const el = document.createElement('article');
      el.className = 'op mia'; el.dataset.rating = o.estrellas;
      el.innerHTML = '<span class="badge-new">Tu opinión</span>'
        + '<span class="stars" role="img" aria-label="' + o.estrellas + ' de 5 estrellas">' + estrellas(o.estrellas) + '</span>'
        + '<q>' + esc(o.texto) + '</q>'
        + (o.etiquetas.length ? '<div class="op-tags">' + o.etiquetas.map(e => '<span>' + esc(e) + '</span>').join('') + '</div>' : '')
        + '<div class="op-who"><span class="av" aria-hidden="true">' + esc(iniciales(o.nombre)) + '</span><div><b>' + esc(o.nombre)
        + '</b><small>' + esc(o.plan || 'Cliente de MASSolis') + ' · pendiente de revisión</small></div></div>';
      return el;
    };
    const resumen = () => {
      const notas = [...grid.querySelectorAll('.op')].map(o => +o.dataset.rating);
      const media = notas.reduce((a, b) => a + b, 0) / notas.length;
      document.getElementById('op-media').textContent = media.toFixed(1).replace('.', ',');
      document.getElementById('op-estrellas').innerHTML = estrellas(Math.round(media));
      document.getElementById('op-total').textContent = notas.length + ' opiniones';
    };
    let guardadas = [];
    // Lo guardado en el navegador se comprueba antes de pintarlo: solo vale lo que pudo guardar este formulario.
    const valida = o => o && typeof o === 'object' && typeof o.nombre === 'string' && typeof o.texto === 'string' && Number.isInteger(o.estrellas) && o.estrellas >= 1 && o.estrellas <= 5
      ? { estrellas: o.estrellas, nombre: o.nombre.slice(0, 40), texto: o.texto.slice(0, 400), plan: typeof o.plan === 'string' ? o.plan.slice(0, 60) : '',
          etiquetas: Array.isArray(o.etiquetas) ? o.etiquetas.filter(e => typeof e === 'string').slice(0, 6).map(e => e.slice(0, 40)) : [] }
      : null;
    try { const leidas = JSON.parse(localStorage.getItem(CLAVE) || '[]'); guardadas = Array.isArray(leidas) ? leidas.map(valida).filter(Boolean).slice(0, 10) : []; } catch (e) { guardadas = []; }
    // Las opiniones reales van sustituyendo a las de ejemplo: cada una que entra quita una de ejemplo
    const quitaEjemplo = () => { const ej = grid.querySelectorAll('.op[data-ejemplo]'); if (ej.length) ej[ej.length - 1].remove(); };
    guardadas.forEach(o => { grid.prepend(tarjeta(o)); quitaEjemplo(); });
    resumen();

    // Origen de cada opinión real: al tocar «Opinión verificada» (o «Reseña de Google») se abre la explicación
    const cierraFuentes = excepto => grid.querySelectorAll('.op-fuente-info:not([hidden])').forEach(i => {
      if (i === excepto) return;
      i.hidden = true;
      const b = grid.querySelector('[aria-controls="' + i.id + '"]'); if (b) b.setAttribute('aria-expanded', 'false');
    });
    grid.addEventListener('click', e => {
      const b = e.target.closest('button.op-fuente');
      if (b) {
        const info = document.getElementById(b.getAttribute('aria-controls'));
        cierraFuentes(info);
        info.hidden = !info.hidden; b.setAttribute('aria-expanded', String(!info.hidden));
        if (!info.hidden) info.querySelector('.cerrar').focus();
        return;
      }
      const x = e.target.closest('.op-fuente-info .cerrar');
      if (x) { const info = x.closest('.op-fuente-info'); cierraFuentes(); const b2 = grid.querySelector('[aria-controls="' + info.id + '"]'); if (b2) b2.focus(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') cierraFuentes(); });

    // Carrusel
    const puntos = document.getElementById('op-puntos');
    const slides = () => [...grid.querySelectorAll('.op')];
    // Cada paso avanza una tarjeta; hay tantas posiciones como tarjetas menos las que caben a la vista
    const paso = () => { const s = slides(); return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : grid.clientWidth; };
    const vista = () => Math.max(1, Math.round(grid.clientWidth / paso()));
    const posiciones = () => Math.max(1, slides().length - vista() + 1);
    const actual = () => Math.round(grid.scrollLeft / paso());
    const ir = i => { const n = posiciones(); i = (i + n) % n; grid.scrollTo({ left: i * paso() }); };
    const pintaPuntos = () => {
      puntos.innerHTML = Array.from({ length: posiciones() }, (_, i) => '<button type="button" aria-label="Ir a la opinión ' + (i + 1) + '"></button>').join('');
      marca();
    };
    addEventListener('resize', () => { clearTimeout(window.__opRs); window.__opRs = setTimeout(pintaPuntos, 150); });
    const marca = () => [...puntos.children].forEach((b, i) => b.setAttribute('aria-current', i === actual() ? 'true' : 'false'));
    puntos.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ir([...puntos.children].indexOf(b)); });
    document.getElementById('op-prev').addEventListener('click', () => ir(actual() - 1));
    document.getElementById('op-next').addEventListener('click', () => ir(actual() + 1));
    grid.addEventListener('keydown', e => { if (e.key === 'ArrowRight') ir(actual() + 1); if (e.key === 'ArrowLeft') ir(actual() - 1); });
    let espera; grid.addEventListener('scroll', () => { clearTimeout(espera); espera = setTimeout(marca, 80); }, { passive: true });
    (window.requestIdleCallback || setTimeout)(pintaPuntos);
    // Pase automático cada 7 s, en pausa si el ratón o el foco están encima (y nunca si se pide menos movimiento)
    let pausa = false, pausadoPorPersona = false;
    const btnPausa = document.getElementById('op-pausa');
    btnPausa.addEventListener('click', () => { pausadoPorPersona = !pausadoPorPersona; btnPausa.setAttribute('aria-pressed', pausadoPorPersona);
      btnPausa.setAttribute('aria-label', pausadoPorPersona ? 'Reanudar el pase automático' : 'Pausar el pase automático'); });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) btnPausa.hidden = true;
    const carrusel = grid.closest('.op-carrusel');
    ['mouseenter', 'focusin', 'touchstart'].forEach(ev => carrusel.addEventListener(ev, () => pausa = true, { passive: true }));
    ['mouseleave', 'focusout'].forEach(ev => carrusel.addEventListener(ev, () => pausa = false));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (!pausa && !pausadoPorPersona && !document.hidden) ir(actual() + 1); }, 7000);

    const msg = document.getElementById('op-msg');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const d = new FormData(form);
      const email = (d.get('email') || '').trim();
      const campoEmail = form.querySelector('#op-email');
      campoEmail.classList.remove('invalido'); campoEmail.removeAttribute('aria-invalid');
      const o = {
        estrellas: +d.get('estrellas') || 0,
        nombre: (d.get('nombre') || '').trim(),
        plan: d.get('plan') || '',
        etiquetas: d.getAll('etiquetas'),
        texto: (d.get('texto') || '').trim()
      };
      const consent = form.querySelector('.consent');
      consent.classList.remove('invalido');
      const correoMal = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
      const falta = !o.estrellas ? 'Elige de 1 a 5 estrellas.' : !o.nombre ? 'Escribe tu nombre.' : correoMal ? 'Escribe tu correo: lo usamos solo para comprobar que eres cliente.' : o.texto.length < 10 ? 'Cuéntanos un poco más (mínimo 10 caracteres).' : !d.get('consentimiento') ? 'Acepta la política de privacidad para publicar tu opinión.' : '';
      if (falta && !d.get('consentimiento') && o.estrellas && o.nombre && !correoMal && o.texto.length >= 10) consent.classList.add('invalido');
      if (falta && correoMal && o.estrellas && o.nombre) { campoEmail.classList.add('invalido'); campoEmail.setAttribute('aria-invalid', 'true'); campoEmail.setAttribute('aria-describedby', 'op-msg'); campoEmail.focus(); }
      if (falta) { msg.textContent = falta; msg.classList.add('err'); return; }
      // Se envía a adm@massolis.com para revisarla (mismo servicio que el presupuesto)
      const boton = form.querySelector('button[type="submit"]');
      boton.disabled = true; msg.classList.remove('err'); msg.textContent = 'Enviando…';
      try {
        const r = await fetch(ENVIO_PRESUPUESTOS, {
          method: 'POST',
          body: JSON.stringify({ tipo: 'opinion', estrellas: o.estrellas, nombre: o.nombre, email: email, plan: o.plan,
            etiquetas: o.etiquetas, texto: o.texto, privacidad: !!d.get('consentimiento'), web: (d.get('web') || '').toString() })
        });
        const res = await r.json();
        if (!r.ok || !res.ok) throw new Error(res.error || r.status);
      } catch (err) {
        msg.classList.add('err');
        msg.textContent = 'No se ha podido enviar tu opinión. Inténtalo de nuevo en unos minutos.';
        boton.disabled = false;
        return;
      }
      boton.disabled = false;
      grid.prepend(tarjeta(o));
      quitaEjemplo();
      pintaPuntos();
      ir(0);
      resumen();
      try { localStorage.setItem(CLAVE, JSON.stringify([...guardadas, o])); guardadas.push(o); } catch (e) {}
      form.reset();
      msg.classList.remove('err');
      msg.textContent = '¡Gracias, ' + o.nombre.split(' ')[0] + '! La revisaremos antes de publicarla.';
      const dlgOp = document.getElementById('op-dialogo');
      setTimeout(() => { if (dlgOp.open) dlgOp.close(); document.getElementById('opiniones').scrollIntoView({ behavior: 'smooth' }); }, 1400);
    });
  }
  // Preguntas frecuentes: filtrar por tema
  const filtros = document.querySelector('.faq-filtros');
  if (filtros) {
    filtros.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      filtros.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      document.querySelectorAll('.faq details').forEach(d => {
        d.hidden = b.dataset.cat !== 'todas' && d.dataset.cat !== b.dataset.cat;
      });
    });
  }
  // Arrastrar con el ratón los carruseles (en táctil ya se desliza con el dedo)
  const arrastrable = pista => {
    let x0 = 0, s0 = 0, movido = false, activo = false;
    pista.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      activo = true; movido = false; x0 = e.clientX; s0 = pista.scrollLeft;
    });
    addEventListener('pointermove', e => {
      if (!activo) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 5) { movido = true; pista.classList.add('arrastrando'); }
      if (movido) pista.scrollLeft = s0 - dx;
    });
    addEventListener('pointerup', () => {
      if (!activo) return; activo = false;
      if (!movido) return;
      const t = [...pista.children].find(c => c.offsetWidth);
      const paso = t && t.nextElementSibling ? t.nextElementSibling.offsetLeft - t.offsetLeft : pista.clientWidth;
      pista.classList.remove('arrastrando');
      pista.scrollTo({ left: Math.round(pista.scrollLeft / paso) * paso, behavior: 'smooth' });
    });
    // Un arrastre no debe abrir el enlace de la tarjeta
    pista.addEventListener('click', e => { if (movido) { e.preventDefault(); e.stopPropagation(); movido = false; } }, true);
    pista.addEventListener('dragstart', e => e.preventDefault());
  };
  document.querySelectorAll('.steps3, .op-grid').forEach(arrastrable);

  // Pasos para empezar: flechas y puntos cuando son carrusel (móvil y tablet)
  const pasos = document.querySelector('.steps3');
  const navPasos = document.querySelector('.pasos-nav');
  if (pasos && navPasos) {
    const tarjetas = () => [...pasos.querySelectorAll('.step')];
    const ancho = () => { const t = tarjetas(); return t[1].offsetLeft - t[0].offsetLeft; };
    const posiciones = () => Math.max(1, tarjetas().length - Math.max(1, Math.round(pasos.clientWidth / ancho())) + 1);
    const actual = () => Math.round(pasos.scrollLeft / ancho());
    const puntosP = navPasos.querySelector('.op-puntos');
    const marcaP = () => [...puntosP.children].forEach((b, i) => b.setAttribute('aria-current', i === actual() ? 'true' : 'false'));
    const pintaP = () => {
      puntosP.innerHTML = Array.from({ length: posiciones() }, (_, i) => '<button type="button" aria-label="Ir al paso ' + (i + 1) + '"></button>').join('');
      marcaP();
    };
    const irP = i => { const n = posiciones(); pasos.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * ancho(), behavior: 'smooth' }); };
    navPasos.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.car === 'prev') irP(actual() - 1);
      else if (b.dataset.car === 'next') irP(actual() + 1);
      else irP([...puntosP.children].indexOf(b));
    });
    let esperaP; pasos.addEventListener('scroll', () => { clearTimeout(esperaP); esperaP = setTimeout(marcaP, 80); }, { passive: true });
    addEventListener('resize', () => { clearTimeout(window.__pasosRs); window.__pasosRs = setTimeout(pintaP, 150); });
    (window.requestIdleCallback || setTimeout)(pintaP);
  }
  // Ventana de opiniones
  const dlgOp = document.getElementById('op-dialogo');
  if (dlgOp) {
    document.querySelectorAll('[data-abrir-opinion]').forEach(b => b.addEventListener('click', () => {
      document.getElementById('op-msg').textContent = '';
      document.documentElement.classList.add('dlg-abierto'); dlgOp.showModal(); dlgOp.scrollTop = 0;
    }));
    dlgOp.addEventListener('close', () => document.documentElement.classList.remove('dlg-abierto'));
    dlgOp.addEventListener('click', e => { if (e.target === dlgOp) dlgOp.close(); });
    dlgOp.querySelector('[data-cerrar-opinion]').addEventListener('click', () => dlgOp.close());
  }
  // Un enlace interno dentro de una ventana la cierra antes de ir a su sección
})();
