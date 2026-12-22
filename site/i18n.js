// English / Italian. English is the default and is what the HTML contains; Italian is applied when the browser prefers it or the visitor taps the toggle.
// The choice is kept in localStorage (not a cookie, never sent anywhere). Strings are static and trusted, hence innerHTML for the data-i18n-html ones.
(() => {
  const D = {
    en: { _title: 'Valid — Intelligence, taking shape.', _desc: 'Intelligence, taking shape. Valid is building adaptive industrial robotics for the real world.' },
    it: {
      _title: 'Valid — L’intelligenza che prende forma.', _desc: 'L’intelligenza che prende forma. Valid costruisce robotica industriale adattiva per il mondo reale.',
      fMore: 'Raccontaci di più (facoltativo)', fMoreIntro: 'Alcune domande facoltative che ci aiutano a prepararci. Salta pure quelle che vuoi.',
      qOps: 'Quali operazioni richiedono ancora molto lavoro manuale?', oAssembly: 'Assemblaggio', oHandling: 'Movimentazione dei pezzi', oLoading: 'Alimentazione macchine', oQuality: 'Controllo qualità', oPacking: 'Confezionamento e pallettizzazione', oOther: 'Altro',
      qImprove: 'Qual è la prima operazione che vorreste migliorare e perché?', qStaff: 'Quante persone e quanti turni assorbe?', qTried: 'Avete già provato ad automatizzarla? Com’è andata, o cosa vi ha fermato?',
      qParts: 'Quali pezzi si gestiscono? (dimensioni, peso, varietà)', qIdle: 'Avete robot o celle automatiche ferme o sottoutilizzate? Quali?', qVisit: 'Sarebbe possibile una visita in stabilimento?', vYes: 'Sì', vMaybe: 'Forse', vNo: 'No',
      contactNav: 'Contatti', contactEyebrow: 'Lavora con noi', contactH2: 'Cosa possiamo<br><span>fare per te?</span>',
      contactIntro: 'Raccontaci del tuo stabilimento o del tuo processo. Compila il modulo e ti contatteremo noi.',
      fName: 'Nome', fEmail: 'Email', fCompany: 'Azienda (facoltativo)', fMessage: 'Come possiamo aiutarti?', fSend: 'Invia', fSending: 'Invio in corso…',
      fPrivacy: 'Usiamo i tuoi dati solo per risponderti e li conserviamo per 60 giorni.', fOk: 'Grazie. Abbiamo ricevuto il tuo messaggio e ti contatteremo presto.',
      fErr: 'Qualcosa è andato storto. Riprova più tardi.', fBusy: 'Stiamo ricevendo molti messaggi. Riprova domani.', fInvalid: 'Controlla nome, email e messaggio.',
      skip: 'Vai al contenuto', home: 'Valid, home', caption: 'Intelligenza fisica.<br>Scopo industriale.', nav: 'Navigazione principale',
      who: 'Chi siamo', idea: 'L’idea', stage: 'Un concept 3D cinematografico: un robot industriale assembla e smonta un meccanismo di precisione, spostando ogni pezzo tra un vassoio e un banco di lavoro.',
      sceneLabel: 'La forma segue l’intelligenza.', eyebrow: 'Valid / Robotica industriale', h1: 'Intelligenza.<br><span>Che prende forma.</span>',
      intro: 'Robotica adattiva per<br>il lavoro che conta.', discover: 'Un approccio diverso', study: 'Uno studio in movimento', concept: 'Studio concettuale',
      pause: 'Metti in pausa l’animazione', play: 'Riproduci l’animazione',
      lblRetrieve: 'Riconfigurazione / Prelievo', lblReTransfer: 'Riconfigurazione / Trasferimento', lblReady: 'Pronto per il prossimo passo',
      lblAcquire: 'Assemblaggio / Presa', lblTransfer: 'Assemblaggio / Trasferimento', lblFit: 'Assemblaggio / Innesto',
      teamH2: 'Tre discipline.<br><span>Una visione industriale.</span>', teamIntro: 'Robotica, software e business, insieme per rendere l’automazione industriale più accessibile.',
      roleP: 'Robotica e AI', roleM: 'Business e Value Engineering', roleG: 'Software Engineering', background: 'Percorso',
      bioP: 'Dottorando in AI e robotica presso BMW Group / TU Eindhoven. Laurea magistrale in Ingegneria dell’Automazione e del Controllo al Politecnico di Milano.',
      bioM: 'Strategic Value Engineer presso BLP Digital a Zurigo. In precedenza Celonis, con esperienza internazionale in Europa, Asia e Nord America.',
      bioG: 'Software Engineer presso Wayve a Londra. In precedenza Stripe e Amazon. Laurea magistrale in Ingegneria dell’Automazione e del Controllo al Politecnico di Milano.',
      focusP: 'Percezione multimodale.<br>Manipolazione robotica.<br>Sistemi autonomi.', focusM: 'Process mining.<br>Valore economico.<br>Go-to-market industriale.', focusG: 'Architettura software.<br>Data engineering.<br>Sistemi scalabili.',
      footer1: 'Dalla possibilità allo scopo.', footer2: 'Studio concettuale', close: 'Chiudi',
      ideaEyebrow: 'L’idea dietro Valid', ideaH2: 'Il mondo è fisico.<br>Lo dovrebbe essere anche l’intelligenza.',
      ideaP1: 'Stiamo costruendo robotica industriale adattabile attorno a problemi reali della produzione. L’hardware giusto. Un software che impara a gestire la variabilità. Lavoro utile, senza complessità inutile.',
      ideaP2: 'Il nostro punto di partenza è semplice: capire il processo, dimostrare il valore, poi costruire ciò che funziona.', signoff: 'Robotica industriale, resa accessibile.'
    }
  };
  const EN_LABELS = { lblRetrieve: 'Reconfigure / Retrieve', lblReTransfer: 'Reconfigure / Transfer', lblReady: 'Ready for what’s next', lblAcquire: 'Assembly / Acquire', lblTransfer: 'Assembly / Transfer', lblFit: 'Assembly / Fit', concept: 'Concept study', pause: 'Pause animation', play: 'Play animation' };
  Object.assign(D.en, EN_LABELS);
  Object.assign(D.en, {
    fMore: 'Tell us more (optional)', fMoreIntro: 'A few optional questions that help us come prepared. Skip any you like.',
    qOps: 'Which operations are still largely manual?', oAssembly: 'Assembly', oHandling: 'Handling and moving parts', oLoading: 'Loading machines', oQuality: 'Quality control', oPacking: 'Packing and palletising', oOther: 'Other',
    qImprove: 'What is the first thing you would improve, and why?', qStaff: 'How many people and shifts does it take up?', qTried: 'Have you already tried to automate it? What happened, or what stopped you?',
    qParts: 'What parts are handled? (size, weight, variety)', qIdle: 'Do you own robots or automatic cells that sit idle or underused? Which?', qVisit: 'Could we visit the plant?', vYes: 'Yes', vMaybe: 'Maybe', vNo: 'No',
    contactNav: 'Contact', fOk: 'Thank you. We received your message and will be in touch.', fErr: 'Something went wrong. Please try again later.',
    fBusy: 'We are receiving many messages right now. Please try again tomorrow.', fInvalid: 'Please check your name, email and message.', fSending: 'Sending…'
  });

  const original = new Map();   // the English markup of each element, so switching back restores it exactly
  const keep = (el, what, val) => { const k = el; if (!original.has(k)) original.set(k, {}); const o = original.get(k); if (!(what in o)) o[what] = val; return o[what]; };
  let lang = 'en';
  const t = key => (D[lang] && D[lang][key]) || D.en[key] || key;
  function apply() {
    document.documentElement.lang = lang;
    document.title = t('_title'); document.querySelector('meta[name=description]')?.setAttribute('content', t('_desc'));
    for (const el of document.querySelectorAll('[data-i18n]')) { const en = keep(el, 'text', el.textContent); el.textContent = lang === 'en' ? en : (D[lang][el.dataset.i18n] ?? en); }
    for (const el of document.querySelectorAll('[data-i18n-html]')) { const en = keep(el, 'html', el.innerHTML); el.innerHTML = lang === 'en' ? en : (D[lang][el.dataset.i18nHtml] ?? en); }
    for (const el of document.querySelectorAll('[data-i18n-attr]')) for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':'); const en = keep(el, 'attr:' + attr, el.getAttribute(attr)); el.setAttribute(attr, lang === 'en' ? en : (D[lang][key] ?? en));
    }
    const toggle = document.getElementById('lang-toggle');
    if (toggle) { toggle.textContent = lang === 'en' ? 'IT' : 'EN'; toggle.setAttribute('aria-label', lang === 'en' ? 'Italiano' : 'English'); toggle.lang = lang === 'en' ? 'it' : 'en'; }
    window.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  function set(next, remember) {
    lang = next === 'it' ? 'it' : 'en';
    if (remember) try { localStorage.setItem('lang', lang); } catch { /* storage blocked: the choice just lasts for this visit */ }
    apply();
  }
  let stored = null; try { stored = localStorage.getItem('lang'); } catch { /* ignore */ }
  const asked = new URLSearchParams(location.search).get('lang');
  const browser = (navigator.languages || [navigator.language || 'en']).map(l => String(l).slice(0, 2).toLowerCase()).find(l => l === 'it' || l === 'en');
  window.validI18n = { t, get lang() { return lang; }, set };
  const start = [asked, stored, browser].find(l => l === 'it' || l === 'en') || 'en';
  const init = () => { set(start, false); document.getElementById('lang-toggle')?.addEventListener('click', () => set(lang === 'en' ? 'it' : 'en', true)); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
