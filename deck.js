(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('.screen')];
  const header = document.querySelector('header');
  if (!sections.length) return;
  root.classList.add('deck-ready');
  const names = { invitation:'Приглашение',letter:'Наш день',weekend:'Программа выходных',place:'Место встречи',details:'Тёплые детали',closing:'До встречи',welcome:'Очень ждём вас',contacts:'Будем на связи' };
  const arrow = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v23M8 19l8 8 8-8"/></svg>';
  const controls = document.createElement('nav');
  controls.className = 'deck-navigation';
  controls.setAttribute('aria-label','Переключение экранов');
  controls.innerHTML = `<button type="button" class="deck-control deck-control--up">${arrow}<span></span></button><button type="button" class="deck-control deck-control--down"><span></span>${arrow}</button>`;
  document.body.append(controls);
  const up = controls.querySelector('.deck-control--up');
  const down = controls.querySelector('.deck-control--down');
  let state = { section:0, day:0, page:0 };
  let layoutFrame = 0;
  const eventDialog = document.createElement('dialog');
  eventDialog.className = 'event-dialog';
  eventDialog.setAttribute('aria-labelledby','event-dialog-title');
  eventDialog.innerHTML = '<button type="button" class="event-close" aria-label="Закрыть подробности">×</button><p class="event-dialog-time"></p><h2 id="event-dialog-title"></h2><p class="event-dialog-description"></p>';
  document.body.append(eventDialog);
  eventDialog.querySelector('.event-close').addEventListener('click',() => eventDialog.close());
  eventDialog.addEventListener('click',event => {
    if(event.target !== eventDialog) return;
    const box = eventDialog.getBoundingClientRect();
    if(event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) eventDialog.close();
  });
  function makeHeading(nodes) {
    const heading = document.createElement('div');
    heading.className = 'deck-heading';
    nodes.forEach(node => { if (node) heading.append(node); });
    heading.querySelectorAll('br').forEach(br => br.replaceWith(' '));
    return heading;
  }
  function makePager(model, stage, className, previousLabel, nextLabel) {
    const view = document.createElement('div');
    view.className = className;
    view.innerHTML = `<button type="button" class="schedule-switch schedule-switch--prev" aria-label="${previousLabel}">${arrow}</button><button type="button" class="schedule-switch schedule-switch--next" aria-label="${nextLabel}">${arrow}</button>`;
    view.prepend(stage);
    model.prev = view.querySelector('.schedule-switch--prev');
    model.next = view.querySelector('.schedule-switch--next');
    model.counter = document.createElement('p');
    model.counter.className = 'schedule-page-number';
    model.counter.setAttribute('role','status');
    model.counter.setAttribute('aria-live','polite');
    model.counter.setAttribute('aria-atomic','true');
    return view;
  }
  const models = sections.map(section => {
    section.querySelector('.screen-nav')?.remove();
    section.setAttribute('tabindex','-1');
    const body = section.querySelector('.screen-body');
    const model = { section, body, pools:[], pages:[], horizontal:['weekend','details'].includes(section.id) };
    if (section.id === 'invitation') return model;
    const stage = document.createElement('div');
    stage.className = 'deck-stage';
    model.stage = stage;
    if (section.id === 'weekend') {
      const oldHeading = body.querySelector('.section-heading');
      const tabs = body.querySelector('.day-tabs');
      model.tabs = [...tabs.querySelectorAll('[role="tab"]')];
      const panels = [...body.querySelectorAll('.day-panel')];
      model.intros = panels.map(panel => panel.querySelector('.day-intro'));
      const dayHeading = document.createElement('div');
      dayHeading.className = 'schedule-day-heading';
      model.intros.forEach(intro => {
        intro.querySelectorAll('br').forEach(br => br.replaceWith(' '));
        dayHeading.append(intro);
      });
      model.pools = panels.map(panel => ({items:[...panel.querySelectorAll('.timeline > li')],id:panel.id}));
      model.pools.forEach(pool => pool.items.forEach(item => {
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'event-more';
        more.textContent = 'Подробнее';
        more.setAttribute('aria-label','Подробнее: '+item.querySelector('h4').textContent);
        more.addEventListener('click',() => {
          eventDialog.querySelector('.event-dialog-time').textContent = item.querySelector('time').textContent;
          eventDialog.querySelector('h2').textContent = item.querySelector('h4').textContent;
          eventDialog.querySelector('.event-dialog-description').textContent = item.querySelector('p').textContent;
          eventDialog.showModal();
        });
        item.append(more);
      }));
      const view = makePager(model,stage,'schedule-view','Предыдущая часть расписания','Следующая часть расписания');
      body.replaceChildren(makeHeading([oldHeading.querySelector('.eyebrow'),oldHeading.querySelector('h2')]),tabs,dayHeading,view,model.counter);
    } else if (section.id === 'details') {
      model.pools = [{items:[...body.querySelectorAll('.detail-grid > article')]}];
      model.pools[0].items.forEach(item => {
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'detail-more';
        more.textContent = 'Подробнее';
        more.setAttribute('aria-label','Подробнее: '+item.querySelector('h3').textContent);
        more.addEventListener('click',() => {
          eventDialog.querySelector('.event-dialog-time').textContent = 'Тёплые детали';
          eventDialog.querySelector('h2').textContent = item.querySelector('h3').textContent;
          eventDialog.querySelector('.event-dialog-description').textContent = item.querySelector('p').textContent;
          eventDialog.showModal();
        });
        item.append(more);
      });
      const heading = makeHeading([body.querySelector('.eyebrow'),body.querySelector('h2')]);
      const view = makePager(model,stage,'schedule-view details-view','Предыдущая деталь','Следующая деталь');
      body.replaceChildren(heading,view,model.counter);
    } else if (section.id === 'place') {
      const art = body.querySelector('.mountains');
      const text = body.lastElementChild;
      const heading = makeHeading([text.querySelector('.eyebrow'),text.querySelector('h2')]);
      model.pools = [{items:[...text.children]}];
      body.replaceChildren(art,heading,stage);
    } else if (section.id === 'contacts') {
      const cards = [...body.querySelectorAll('.contacts > article')];
      const heading = makeHeading([body.querySelector('h2'),body.querySelector(':scope > p')]);
      const extras = [...body.children].filter(e => e !== heading && !e.classList.contains('contacts') && !heading.contains(e));
      model.pools = [{items:[...cards,...extras]}];
      body.replaceChildren(heading,stage);
    } else {
      const headingNodes = [...body.children].filter(e => e.matches('.eyebrow,h1,h2,.welcome-symbol'));
      const items = [...body.children].filter(e => !headingNodes.includes(e));
      model.pools = [{items}];
      body.replaceChildren(makeHeading(headingNodes),stage);
    }
    return model;
  });

  // Measure real text and split it into pages, so no information needs a scrollbar.
  function paginate(model, pool) {
    const pages = [];
    let parent = model.stage;
    if (pool.id) {
      parent = document.createElement('div');
      parent.className = 'deck-day';
      parent.id = pool.id;
      parent.setAttribute('role','tabpanel');
      parent.setAttribute('aria-labelledby','tab-'+pool.id);
      model.stage.append(parent);
      pool.container = parent;
    }
    let page;
    function newPage() {
      page = document.createElement('div');
      page.className = 'deck-page';
      if (model.section.id === 'details') page.classList.add('deck-detail-page');
      if (model.section.id === 'weekend') page.classList.add('deck-program-page');
      parent.append(page);
      pages.push(page);
    }
    newPage();
    function fitsPage() {
      const rect = page.getBoundingClientRect();
      return [...page.children].every(child => {
        const box = child.getBoundingClientRect();
        return box.top >= rect.top - 1 && box.bottom <= rect.bottom + 1;
      });
    }
    function addItem(item) {
      if (model.section.id === 'details' && page.children.length === 2) newPage();
      if (model.section.id === 'weekend' && pages.length === 1 && page.children.length === 3) newPage();
      const holder = document.createElement('div');
      holder.className = 'deck-unit';
      if (item.tagName === 'LI') {
        const list = document.createElement('ol');
        list.className = 'timeline';
        list.append(item);
        holder.append(list);
      } else holder.append(item);
      page.append(holder);
      const firstProgramPage = model.section.id === 'weekend' && pages.length === 1;
      if (model.section.id !== 'details' && !firstProgramPage && !fitsPage() && page.children.length > 1) { holder.remove(); newPage(); page.append(holder); }
      if (!firstProgramPage && !fitsPage() && item.tagName === 'LI') {
        const paragraph = item.querySelector('p');
        const sentences = paragraph?.textContent.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [];
        if (sentences.length > 1) {
          const middle = Math.ceil(sentences.length / 2);
          const first = item.cloneNode(true), rest = item.cloneNode(true);
          first.querySelector('p').textContent = sentences.slice(0,middle).join(' ').trim();
          rest.querySelector('p').textContent = sentences.slice(middle).join(' ').trim();
          if (model.section.id === 'weekend') rest.querySelector('time').textContent += ' · продолжение';
          else rest.querySelector('h4').textContent += ' — продолжение';
          holder.remove();
          item.remove();
          addItem(first);
          addItem(rest);
        }
      }
    }
    pool.items.forEach(addItem);
    pages.forEach(page => {
      const bounds = page.getBoundingClientRect();
      page.dataset.fits = String([...page.children].every(child => {
        const box = child.getBoundingClientRect();
        return box.top >= bounds.top - 1 && box.bottom <= bounds.bottom + 1;
      }));
      page.hidden = true;
    });
    return pages;
  }
  function pageCount(section, day = 0) { return models[section].pages[day]?.length || 1; }
  function adjacent(direction) {
    const next = {...state};
    if (direction > 0) {
      if (!models[next.section].horizontal && next.page + 1 < pageCount(next.section,next.day)) next.page++;
      else if (!models[next.section].horizontal && models[next.section].pools.length > next.day + 1) { next.day++; next.page = 0; }
      else if (next.section + 1 < models.length) { next.section++; next.day = 0; next.page = 0; }
      else return null;
    } else {
      if (!models[next.section].horizontal && next.page > 0) next.page--;
      else if (!models[next.section].horizontal && next.day > 0) { next.day--; next.page = pageCount(next.section,next.day)-1; }
      else if (next.section > 0) {
        next.section--;
        next.day = models[next.section].horizontal ? 0 : Math.max(0,models[next.section].pools.length-1);
        next.page = models[next.section].horizontal ? 0 : pageCount(next.section,next.day)-1;
      } else return null;
    }
    return next;
  }
  function scheduleAdjacent(direction) {
    const model = models[state.section];
    if (!model.horizontal) return null;
    const next = {...state};
    if (direction > 0) {
      if (next.page + 1 < pageCount(next.section,next.day)) next.page++;
      else if (next.day + 1 < model.pools.length) { next.day++; next.page = 0; }
      else return null;
    } else {
      if (next.page > 0) next.page--;
      else if (next.day > 0) { next.day--; next.page = pageCount(next.section,next.day)-1; }
      else return null;
    }
    return next;
  }
  function label(next) {
    if (!next) return '';
    const model = models[next.section];
    if (model.section.id === 'weekend') return names.weekend;
    return names[model.section.id] + (next.page ? ' · продолжение' : '');
  }
  function animateContent(model, includeHeading = true, horizontalDirection = 0) {
    if (reduced.matches || !Element.prototype.animate) return;
    const activePage = model.pages[state.day]?.[state.page];
    const targets = model.section.id === 'invitation'
      ? [...model.body.querySelectorAll(':scope > .eyebrow,h1,.hero-sub,.photo,figcaption,.union,.hero-date,:scope > .button')]
      : [...(includeHeading ? model.body.querySelectorAll('.deck-heading > *') : []),...(activePage ? activePage.children : [])];
    targets.forEach((element,index) => {
      element.getAnimations().forEach(animation => animation.cancel());
      element.animate([{opacity:0,translate:horizontalDirection ? `${horizontalDirection*18}px 0` : '0 16px'},{opacity:1,translate:'0 0'}],{
        duration:includeHeading ? 550 : 380,delay:Math.min(index*45,180),easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'
      });
    });
  }
  function show(next, options = {}) {
    const sectionChanged = state.section !== next.section;
    state = next;
    models.forEach((model,index) => {
      const active = index === state.section;
      model.section.classList.toggle('is-active',active);
      model.section.inert = !active;
      model.section.setAttribute('aria-hidden',String(!active));
      model.pages.forEach((pages,day) => pages.forEach((page,n) => { page.hidden = !active || day !== state.day || n !== state.page; }));
      model.pools.forEach((pool,day) => { if(pool.container) pool.container.hidden = !active || day !== state.day; });
      model.tabs?.forEach((tab,day) => {
        tab.setAttribute('aria-selected',String(day === state.day));
        tab.tabIndex = day === state.day ? 0 : -1;
      });
      model.intros?.forEach((intro,day) => { intro.hidden = !active || day !== state.day; });
      if (active && model.counter) {
        model.counter.textContent = `${state.page+1} / ${pageCount(state.section,state.day)}`;
        model.prev.disabled = !scheduleAdjacent(-1);
        model.next.disabled = !scheduleAdjacent(1);
        const singleDetailsPage = model.section.id === 'details' && pageCount(state.section) === 1;
        model.prev.hidden = singleDetailsPage;
        model.next.hidden = singleDetailsPage;
        model.counter.hidden = singleDetailsPage;
        model.stage.parentElement.classList.toggle('has-pages',!singleDetailsPage);
      }
    });
    const model = models[state.section];
    const prev = adjacent(-1), nextState = adjacent(1);
    up.hidden = !prev;
    down.hidden = !nextState;
    up.querySelector('span').textContent = label(prev);
    down.querySelector('span').textContent = label(nextState);
    up.setAttribute('aria-label',`Предыдущий экран: ${label(prev)}`);
    down.setAttribute('aria-label',`Следующий экран: ${label(nextState)}`);
    root.classList.toggle('deck-first',!prev);
    if (!options.noHistory) {
      const hash = '#' + model.section.id;
      if (location.hash !== hash) history.pushState(null,'',hash);
    }
    if (!options.noFocus) model.section.focus({preventScroll:true});
    if (!options.noAnimation) animateContent(model,sectionChanged,options.horizontalDirection || 0);
  }
  function rebuild() {
    const height = Math.ceil(header.getBoundingClientRect().height);
    root.style.setProperty('--header-height',height+'px');
    const hero = models.find(model => model.section.id === 'invitation');
    if (hero) {
      let node = hero.body.querySelector('.eyebrow'), chapterTop = 0;
      while (node && node !== hero.section) { chapterTop += node.offsetTop; node = node.offsetParent; }
      root.style.setProperty('--chapter-top',(Math.max(60,Math.ceil(chapterTop))+1)+'px');
    }
    models.forEach(model => {
      if (!model.stage) return;
      model.section.classList.remove('compact-program','compact-details');
      function layoutPages() {
        model.pools.forEach(pool => pool.items.forEach(item => item.remove()));
        model.stage.replaceChildren();
        model.pages = model.pools.map(pool => paginate(model,pool));
      }
      layoutPages();
      if (model.horizontal && model.pages.flat().some(page => page.dataset.fits === 'false')) {
        model.section.classList.add(model.section.id === 'weekend' ? 'compact-program' : 'compact-details');
        layoutPages();
      }
    });
    state.day = Math.min(state.day,Math.max(0,models[state.section].pools.length-1));
    state.page = Math.min(state.page,pageCount(state.section,state.day)-1);
    show(state,{noHistory:true,noFocus:true,noAnimation:true});
  }
  function scheduleLayout() { cancelAnimationFrame(layoutFrame); layoutFrame = requestAnimationFrame(rebuild); }
  function go(direction) { const next = adjacent(direction); if (next) show(next); }
  function goSchedule(direction) { const next = scheduleAdjacent(direction); if (next) show(next,{noFocus:true,horizontalDirection:direction}); }
  up.addEventListener('click',() => go(-1));
  down.addEventListener('click',() => go(1));
  models.forEach(model => {
    model.prev?.addEventListener('click',() => goSchedule(-1));
    model.next?.addEventListener('click',() => goSchedule(1));
  });
  models.forEach((model,index) => model.tabs?.forEach((tab,day) => {
    tab.addEventListener('click',() => show({section:index,day,page:0},{noFocus:true}));
    tab.addEventListener('keydown',event => {
      let next;
      if (event.key === 'ArrowRight') next = (day+1)%model.tabs.length;
      if (event.key === 'ArrowLeft') next = (day+model.tabs.length-1)%model.tabs.length;
      if (next !== undefined) { event.preventDefault(); show({section:index,day:next,page:0},{noFocus:true}); model.tabs[next].focus(); }
    });
  }));
  document.addEventListener('click',event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const index = models.findIndex(model => model.section.id === anchor.getAttribute('href').slice(1));
    if (index < 0) return;
    event.preventDefault();
    show({section:index,day:0,page:0});
  });
  window.addEventListener('popstate',() => {
    const index = models.findIndex(model => model.section.id === location.hash.slice(1));
    show({section:Math.max(0,index),day:0,page:0},{noHistory:true});
  });
  // Consume the whole gesture, including its momentum, after a single transition.
  function createGestureNavigator(onStep, now = () => performance.now(), onHorizontal = null, canHorizontal = () => true) {
    const idleGap = 200;
    const transitionGuard = 450;
    let availableAt = 0;
    let lastWheelAt = -Infinity;
    let wheelTravel = 0;
    let wheelUsed = false;
    let finger = null;
    function step(direction, time, navigate = onStep) {
      if (time < availableAt) return;
      availableAt = time + transitionGuard;
      navigate(direction);
    }
    return {
      wheel(event) {
        if (event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX || 0)) return;
        const time = now();
        if (time - lastWheelAt > idleGap) { wheelTravel = 0; wheelUsed = false; }
        lastWheelAt = time;
        if (wheelUsed) return;
        if (time < availableAt) { wheelUsed = true; return; }
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 800 : 1);
        if (Math.sign(delta) !== Math.sign(wheelTravel)) wheelTravel = 0;
        wheelTravel += delta;
        if (Math.abs(wheelTravel) < 40) return;
        wheelUsed = true;
        step(Math.sign(wheelTravel),time);
      },
      touchstart(event) {
        const touch = event.touches.length === 1 ? event.touches[0] : null;
        finger = touch ? {id:touch.identifier,x:touch.clientX,y:touch.clientY,blocked:now() < availableAt,horizontal:Boolean(onHorizontal && canHorizontal())} : null;
      },
      touchmove(event) {
        if (event.touches.length === 1) event.preventDefault();
        else finger = null;
      },
      touchend(event) {
        const start = finger;
        finger = null;
        if (!start || start.blocked || event.touches.length) return;
        const touch = [...event.changedTouches].find(item => item.identifier === start.id);
        if (!touch) return;
        const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
        if (start.horizontal && Math.abs(dx) >= 55 && Math.abs(dx) >= Math.abs(dy) * 1.25) {
          event.preventDefault();
          step(dx < 0 ? 1 : -1,now(),onHorizontal);
          return;
        }
        if (Math.abs(dy) < 55 || Math.abs(dy) < Math.abs(dx) * 1.25) return;
        event.preventDefault();
        step(dy < 0 ? 1 : -1,now());
      },
      touchcancel() { finger = null; }
    };
  }
  const gestures = createGestureNavigator(
    direction => go(direction),
    undefined,
    direction => goSchedule(direction),
    () => models[state.section].section.id === 'weekend'
  );
  window.addEventListener('wheel',event => { if (!eventDialog.open) gestures.wheel(event); },{passive:false});
  window.addEventListener('touchstart',event => { if (!eventDialog.open) gestures.touchstart(event); },{passive:true});
  window.addEventListener('touchmove',event => { if (!eventDialog.open) gestures.touchmove(event); },{passive:false});
  window.addEventListener('touchend',event => { if (!eventDialog.open) gestures.touchend(event); },{passive:false});
  window.addEventListener('touchcancel',gestures.touchcancel,{passive:true});
  window.addEventListener('keydown',event => {
    if (eventDialog.open) return;
    if (event.target.closest('button,a,input,textarea,select,[role="tab"]')) return;
    if (models[state.section].horizontal && ['ArrowLeft','ArrowRight'].includes(event.key)) {
      event.preventDefault();
      goSchedule(event.key === 'ArrowRight' ? 1 : -1);
    }
    if (['ArrowDown','PageDown','ArrowUp','PageUp',' ','Home','End'].includes(event.key)) event.preventDefault();
    if (['ArrowDown','PageDown'].includes(event.key)) go(1);
    if (['ArrowUp','PageUp'].includes(event.key)) go(-1);
    if (event.key === 'Home') show({section:0,day:0,page:0});
  });
  window.addEventListener('resize',scheduleLayout,{passive:true});
  window.visualViewport?.addEventListener('resize',scheduleLayout,{passive:true});
  window.addEventListener('load',scheduleLayout,{once:true});
  document.fonts?.ready.then(scheduleLayout);
  const initial = models.findIndex(model => model.section.id === location.hash.slice(1));
  state.section = Math.max(0,initial);
  rebuild();
  show(state,{noHistory:true,noFocus:true});
})();
