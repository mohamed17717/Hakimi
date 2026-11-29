/* Hakim — Patient dashboard interactions */
(() => {
  const qs = (selector, root = document) => root.querySelector(selector);
  const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const isMobile = () => window.matchMedia('(max-width: 1240px)').matches;
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = () => (reducedMotion() ? 'auto' : 'smooth');

  const body = document.body;
  const portalMainShell = document.getElementById('portalMainShell');
  const sidebar = document.getElementById('sidebar');
  const sidebarScrim = document.getElementById('sidebarScrim');
  const menuToggle = document.getElementById('menuToggle');
  const sidebarClose = document.getElementById('sidebarClose');
  const sideLinks = qsa('[data-side-link]');

  let activeDrawer = null;
  let drawerReturnFocus = null;
  let bookingOpen = false;
  let bookingReturnFocus = null;

  const updateBodyLock = () => {
    const sidebarOpen = isMobile() && sidebar && sidebar.classList.contains('is-open');
    body.classList.toggle('no-scroll', Boolean(activeDrawer || sidebarOpen || bookingOpen));
  };

  /* ------------------------------------------------------------------------
     Sidebar (mobile drawer)
     ------------------------------------------------------------------------ */
  const openSidebar = () => {
    if (!isMobile() || !sidebar) return;
    closeDrawer({ restoreFocus: false });
    closeSearchSuggestions();
    sidebar.classList.add('is-open');
    sidebarScrim.classList.add('is-visible');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close navigation');
    portalMainShell.inert = true;
    updateBodyLock();
    window.setTimeout(() => sidebarClose && sidebarClose.focus({ preventScroll: true }), 120);
  };

  const closeSidebar = ({ restoreFocus = true } = {}) => {
    if (!sidebar) return;
    const wasOpen = sidebar.classList.contains('is-open');
    sidebar.classList.remove('is-open');
    sidebarScrim.classList.remove('is-visible');
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation');
    }
    portalMainShell.inert = Boolean(activeDrawer);
    updateBodyLock();
    if (restoreFocus && wasOpen && menuToggle) {
      window.setTimeout(() => menuToggle.focus({ preventScroll: true }), 50);
    }
  };

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      if (sidebar.classList.contains('is-open')) closeSidebar();
      else openSidebar();
    });
  }
  if (sidebarClose) sidebarClose.addEventListener('click', () => closeSidebar());
  if (sidebarScrim) sidebarScrim.addEventListener('click', () => closeSidebar());
  sideLinks.forEach((link) => link.addEventListener('click', () => closeSidebar({ restoreFocus: false })));

  window.addEventListener('resize', () => {
    if (!isMobile()) {
      sidebar.classList.remove('is-open');
      sidebarScrim.classList.remove('is-visible');
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
      portalMainShell.inert = Boolean(activeDrawer);
      updateBodyLock();
    }
  });

  /* ------------------------------------------------------------------------
     Search
     ------------------------------------------------------------------------ */
  const searchCard = document.getElementById('care-search');
  const searchForm = document.getElementById('careSearch');
  const searchInput = document.getElementById('searchInput');
  const searchSuggestions = document.getElementById('searchSuggestions');
  const suggestionsLabel = document.getElementById('suggestionsLabel');
  const suggestionsEmpty = document.getElementById('suggestionsEmpty');
  const closeSuggestionsBtn = document.getElementById('closeSuggestions');
  const suggestionItems = qsa('.suggestion');
  const categoryButtons = qsa('.search-cats .cat');
  const defaultPlaceholder = 'Search doctors, services, or symptoms…';
  let activeCategory = 'all';

  const categoryLabels = {
    all: 'Suggested care',
    doctors: 'Doctors near you',
    hospitals: 'Hospitals near you',
    laboratories: 'Labs & tests near you',
    radiology: 'Imaging centers near you',
    pharmacies: 'Pharmacies near you',
  };

  const syncCategoryButtons = () => {
    categoryButtons.forEach((button) => {
      const isActive = button.getAttribute('data-category') === activeCategory;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  };

  const renderSuggestions = () => {
    const query = searchInput.value.trim().toLowerCase();
    let visible = 0;

    suggestionItems.forEach((item) => {
      const category = item.getAttribute('data-category');
      const inCategory = activeCategory === 'all' || category === activeCategory;
      const isFeatured = item.getAttribute('data-featured') === 'true';
      const textMatch = !query || item.textContent.toLowerCase().includes(query);
      const shouldShow = inCategory && textMatch && (query ? true : activeCategory !== 'all' || isFeatured);
      const allowed = visible < 6;

      if (shouldShow && allowed) {
        item.hidden = false;
        visible += 1;
      } else {
        item.hidden = true;
      }
    });

    if (suggestionsLabel) suggestionsLabel.textContent = categoryLabels[activeCategory] || 'Suggested care';
    if (suggestionsEmpty) suggestionsEmpty.hidden = visible !== 0;
  };

  const openSearchSuggestions = () => {
    if (!searchSuggestions) return;
    renderSuggestions();
    searchSuggestions.hidden = false;
  };

  const closeSearchSuggestions = () => {
    if (!searchSuggestions) return;
    searchSuggestions.hidden = true;
  };

  const setCategory = (category, { focus = false } = {}) => {
    activeCategory = category;
    syncCategoryButtons();
    if (!searchSuggestions.hidden) {
      renderSuggestions();
    }
    if (focus) searchInput.focus({ preventScroll: true });
  };

  const highlightSearch = () => {
    if (!searchCard) return;
    searchCard.classList.remove('is-highlighted');
    // restart the animation
    void searchCard.offsetWidth;
    searchCard.classList.add('is-highlighted');
    window.setTimeout(() => searchCard.classList.remove('is-highlighted'), 1500);
  };

  const focusSearch = (category = 'all', mode = '', value = '') => {
    if (!searchInput || !searchCard) return;
    if (isMobile()) closeSidebar({ restoreFocus: false });
    closeDrawer({ restoreFocus: false });
    setCategory(category);
    searchInput.value = value;
    searchInput.placeholder = mode === 'book' ? 'Search for a provider to book…' : defaultPlaceholder;
    searchCard.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    highlightSearch();
    window.setTimeout(() => {
      searchInput.focus({ preventScroll: true });
      openSearchSuggestions();
    }, reducedMotion() ? 0 : 260);
  };

  if (searchInput) {
    searchInput.addEventListener('focus', openSearchSuggestions);
    searchInput.addEventListener('input', () => {
      if (searchSuggestions.hidden) openSearchSuggestions();
      else renderSuggestions();
    });
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeSearchSuggestions();
        searchInput.blur();
      }
    });
  }

  categoryButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setCategory(button.getAttribute('data-category'), { focus: true });
      openSearchSuggestions();
    });
  });

  if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      openSearchSuggestions();
      searchInput.focus();
    });
  }

  if (closeSuggestionsBtn) closeSuggestionsBtn.addEventListener('click', () => {
    closeSearchSuggestions();
    searchInput.focus();
  });

  suggestionItems.forEach((item) => {
    item.addEventListener('click', () => {
      searchInput.value = item.getAttribute('data-search-name') || '';
      closeSearchSuggestions();
      searchInput.focus();
    });
  });

  document.addEventListener('click', (event) => {
    if (!searchCard || searchSuggestions.hidden) return;
    if (searchCard.contains(event.target)) return;
    closeSearchSuggestions();
  });

  /* ------------------------------------------------------------------------
     Scroll targets & highlights
     ------------------------------------------------------------------------ */
  const scrollToTarget = (selector) => {
    const target = document.querySelector(selector);
    if (!target) return;

    target.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    target.classList.remove('is-highlighted');
    void target.offsetWidth;
    target.classList.add('is-highlighted');
    window.setTimeout(() => target.classList.remove('is-highlighted'), 1600);
  };

  /* ------------------------------------------------------------------------
     Appointment details
     ------------------------------------------------------------------------ */
  const apptDetailsBtn = document.getElementById('apptDetailsBtn');
  const apptDetails = document.getElementById('apptDetails');

  if (apptDetailsBtn && apptDetails) {
    apptDetailsBtn.addEventListener('click', () => {
      const isOpen = apptDetailsBtn.getAttribute('aria-expanded') === 'true';
      apptDetailsBtn.setAttribute('aria-expanded', String(!isOpen));
      apptDetails.hidden = isOpen;
    });
  }

  /* ------------------------------------------------------------------------
     Notifications
     ------------------------------------------------------------------------ */
  const notifItems = qsa('[data-notif]');
  const bellBtn = document.getElementById('bellBtn');
  const bellBadge = document.getElementById('bellBadge');
  const notifCount = document.getElementById('notifCount');
  const notifStatus = document.getElementById('notifStatus');
  const markAllBtn = document.getElementById('markAllBtn');
  const statUpdates = document.getElementById('statUpdates');

  const syncNotifications = (announce = false) => {
    const unread = notifItems.filter((item) => item.classList.contains('is-unread')).length;
    if (bellBadge) {
      bellBadge.textContent = String(unread);
      bellBadge.classList.toggle('is-hidden', unread === 0);
    }
    if (bellBtn) {
      bellBtn.setAttribute('aria-label', unread === 0 ? 'View notifications, no unread' : `View notifications, ${unread} unread`);
    }
    if (notifCount) notifCount.textContent = unread === 0 ? 'All caught up' : `${unread} new`;
    if (statUpdates) statUpdates.textContent = unread === 0 ? 'All caught up' : `${unread} unread`;
    if (markAllBtn) {
      markAllBtn.disabled = unread === 0;
      markAllBtn.textContent = unread === 0 ? 'All read' : 'Mark all read';
    }
    if (announce && notifStatus) {
      notifStatus.textContent = unread === 0
        ? 'All notifications marked as read.'
        : `${unread} unread notification${unread === 1 ? '' : 's'} remaining.`;
    }
  };

  notifItems.forEach((item) => {
    item.addEventListener('click', () => {
      if (item.classList.contains('is-unread')) {
        item.classList.remove('is-unread');
        syncNotifications(true);
      }
      const target = item.getAttribute('data-target');
      if (target) scrollToTarget(target);
    });
  });

  if (markAllBtn) {
    markAllBtn.addEventListener('click', () => {
      notifItems.forEach((item) => item.classList.remove('is-unread'));
      syncNotifications(true);
    });
  }

  if (bellBtn) {
    bellBtn.addEventListener('click', () => scrollToTarget('#notifications'));
  }

  /* ------------------------------------------------------------------------
     Today's care
     ------------------------------------------------------------------------ */
  const careInputs = qsa('.care-task input');
  const careCount = document.getElementById('careCount');
  const careBar = document.getElementById('careBar');
  const careStatus = document.getElementById('careStatus');
  const statCare = document.getElementById('statCare');
  const sideInstructionCount = document.getElementById('sideInstructionCount');

  const syncCare = (announce = false) => {
    const total = careInputs.length;
    const done = careInputs.filter((input) => input.checked).length;
    const remaining = total - done;
    const percent = total ? Math.round((done / total) * 100) : 0;

    careInputs.forEach((input) => {
      const task = input.closest('.care-task');
      if (task) task.classList.toggle('is-done', input.checked);
    });

    if (careCount) careCount.textContent = done === total ? 'All done' : `${done} of ${total} done`;
    if (careBar) careBar.style.width = `${percent}%`;
    if (statCare) statCare.textContent = done === total ? 'All done today' : `${done} of ${total} done`;
    if (sideInstructionCount) {
      sideInstructionCount.textContent = String(remaining);
      sideInstructionCount.hidden = remaining === 0;
    }
    if (announce && careStatus) {
      careStatus.textContent = done === total
        ? 'All of today’s care tasks are complete.'
        : `${done} of ${total} care tasks complete. ${remaining} remaining.`;
    }
  };

  careInputs.forEach((input) => {
    input.addEventListener('change', () => syncCare(true));
  });

  /* ------------------------------------------------------------------------
     Drawers
     ------------------------------------------------------------------------ */
  const drawerScrim = document.getElementById('drawerScrim');
  const profileDrawer = document.getElementById('profileDrawer');
  const hakimDrawer = document.getElementById('hakimDrawer');

  const updateScrim = () => {
    drawerScrim.classList.toggle('is-visible', Boolean(activeDrawer));
  };

  const openDrawer = (drawer, trigger, focusSelector = '.drawer-close') => {
    if (!drawer) return;
    if (activeDrawer && activeDrawer !== drawer) {
      activeDrawer.classList.remove('is-open');
      activeDrawer.inert = true;
    }
    if (isMobile()) closeSidebar({ restoreFocus: false });
    closeSearchSuggestions();

    drawerReturnFocus = trigger || document.activeElement;
    if (trigger && isMobile() && sidebar.contains(trigger)) drawerReturnFocus = menuToggle;

    activeDrawer = drawer;
    drawer.inert = false;
    drawer.classList.add('is-open');
    portalMainShell.inert = true;
    updateScrim();
    updateBodyLock();

    window.setTimeout(() => {
      const focusTarget = focusSelector === '#aiChatInput'
        ? document.getElementById('aiChatInput')
        : drawer.querySelector(focusSelector);
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }, 260);
  };

  const closeDrawer = ({ restoreFocus = true } = {}) => {
    if (!activeDrawer) return;
    const drawer = activeDrawer;
    const returnFocusTarget = drawerReturnFocus;
    activeDrawer = null;
    drawer.classList.remove('is-open');
    drawer.inert = true;
    portalMainShell.inert = false;
    updateScrim();
    updateBodyLock();

    if (restoreFocus && returnFocusTarget && typeof returnFocusTarget.focus === 'function') {
      window.setTimeout(() => returnFocusTarget.focus({ preventScroll: true }), 80);
    }
    drawerReturnFocus = null;
  };

  if (drawerScrim) drawerScrim.addEventListener('click', () => closeDrawer());
  qsa('[data-close-drawer]').forEach((button) => button.addEventListener('click', () => closeDrawer()));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (activeDrawer) {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (isMobile() && sidebar.classList.contains('is-open')) {
        event.preventDefault();
        closeSidebar();
        return;
      }
      if (!searchSuggestions.hidden) {
        closeSearchSuggestions();
        searchInput.focus();
      }
    }

    if (event.key !== 'Tab' || !activeDrawer) return;
    const focusable = qsa('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', activeDrawer)
      .filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const openProfile = (trigger) => {
    openDrawer(profileDrawer, trigger);
  };

  const aiChat = document.getElementById('aiChat');
  const aiChatForm = document.getElementById('aiChatForm');
  const aiChatInput = document.getElementById('aiChatInput');
  const aiBusy = { value: false };

  const scrollChatToEnd = () => {
    if (aiChat) aiChat.scrollTop = aiChat.scrollHeight;
  };

  const appendChatMessage = (role, text) => {
    if (!aiChat) return;
    const row = document.createElement('div');
    row.className = `chat-row ${role === 'user' ? 'chat-user' : 'chat-assistant'}`;

    if (role === 'assistant') {
      const avatar = document.createElement('span');
      avatar.className = 'chat-avatar';
      avatar.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sparkles"></use></svg>';
      row.appendChild(avatar);
    }

    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble';
    if (role === 'assistant') {
      const meta = document.createElement('span');
      meta.className = 'chat-meta';
      meta.textContent = 'Ask Hakim';
      bubble.appendChild(meta);
    }
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    bubble.appendChild(paragraph);
    row.appendChild(bubble);
    aiChat.appendChild(row);
    scrollChatToEnd();
  };

  const showTyping = () => {
    if (!aiChat) return null;
    const row = document.createElement('div');
    row.className = 'chat-row chat-assistant';
    row.id = 'hakimTyping';
    const avatar = document.createElement('span');
    avatar.className = 'chat-avatar';
    avatar.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sparkles"></use></svg>';
    const typing = document.createElement('span');
    typing.className = 'typing';
    typing.innerHTML = '<i></i><i></i><i></i>';
    row.appendChild(avatar);
    row.appendChild(typing);
    aiChat.appendChild(row);
    scrollChatToEnd();
    return row;
  };

  const getAiResponse = (text) => {
    const lower = text.toLowerCase();
    if (/(emergency|severe|sudden|breath|unwell|faint|urgent)/.test(lower)) {
      return 'If you have severe or sudden symptoms right now, seek urgent medical care or call your local emergency number. I can’t assess emergencies or replace your care team.';
    }
    if (/(result|lab|cholesterol|lipid|blood)/.test(lower)) {
      return 'Your latest lipid panel is attached to your Chest pain evaluation case. Total cholesterol was 212 mg/dL, which is above the target range. Dr. Haddad will review it at your follow-up tomorrow. I can help you note questions for that visit, but I can’t diagnose or give treatment advice.';
    }
    if (/(prepare|visit|appointment|follow|tomorrow|ready)/.test(lower)) {
      return 'Your follow-up with Dr. Haddad is tomorrow at 10:00 AM at Ibn Sina Medical Center. Bring your medication list and your latest lab report, and plan to arrive around 9:50 AM. You can open the appointment details on your dashboard to add it to your calendar.';
    }
    if (/(specialist|doctor|find|cardio|endocrin|dermat)/.test(lower)) {
      return 'Based on your current care, a cardiologist or endocrinologist may be a helpful next step. You can search nearby providers from the care search on your dashboard. I can’t decide which specialty is right for you — your care team can guide that.';
    }
    if (/(medication|atorvastatin|pill|dose|side effect)/.test(lower)) {
      return 'Atorvastatin 20 mg is listed in your active case, with one tablet nightly. If you have questions about the dose or side effects, message Dr. Haddad’s clinic. I can’t advise you to change a medication.';
    }
    return 'I can help you find care, understand your portal, or prepare for an appointment. I can’t diagnose or prescribe — for medical decisions, your care team is the best next step.';
  };

  const sendAiPrompt = (text) => {
    const message = (text || '').trim();
    if (!message || aiBusy.value) return;
    aiBusy.value = true;
    appendChatMessage('user', message);
    if (aiChatInput) aiChatInput.value = '';
    const typing = showTyping();
    window.setTimeout(() => {
      if (typing) typing.remove();
      appendChatMessage('assistant', getAiResponse(message));
      aiBusy.value = false;
      if (aiChatInput) aiChatInput.focus({ preventScroll: true });
    }, 720);
  };

  const openHakim = (trigger, prompt = '') => {
    openDrawer(hakimDrawer, trigger, '#aiChatInput');
    if (prompt) {
      window.setTimeout(() => sendAiPrompt(prompt), 420);
    }
  };

  if (aiChatForm) {
    aiChatForm.addEventListener('submit', (event) => {
      event.preventDefault();
      sendAiPrompt(aiChatInput.value);
    });
  }

  qsa('#hakimDrawer [data-ai-prompt]').forEach((button) => {
    button.addEventListener('click', () => sendAiPrompt(button.getAttribute('data-ai-prompt')));
  });

  /* ------------------------------------------------------------------------
     Global click handling for actions
     ------------------------------------------------------------------------ */
  document.addEventListener('click', (event) => {
    const profileTrigger = event.target.closest('[data-open-profile]');
    if (profileTrigger) {
      event.preventDefault();
      openProfile(profileTrigger);
      return;
    }

    const aiTrigger = event.target.closest('[data-open-ai]');
    if (aiTrigger) {
      event.preventDefault();
      openHakim(aiTrigger);
      return;
    }

    const aiPrompt = event.target.closest('[data-ai-prompt]');
    if (aiPrompt) {
      event.preventDefault();
      if (hakimDrawer.contains(aiPrompt)) return;
      openHakim(aiPrompt, aiPrompt.getAttribute('data-ai-prompt') || '');
      return;
    }

    const searchTrigger = event.target.closest('[data-search-launch]');
    if (searchTrigger) {
      event.preventDefault();
      focusSearch(
        searchTrigger.getAttribute('data-search-launch') || 'all',
        searchTrigger.getAttribute('data-search-mode') || ''
      );
      return;
    }

    const providerSearch = event.target.closest('[data-provider-search]');
    if (providerSearch) {
      event.preventDefault();
      focusSearch('doctors', '', providerSearch.getAttribute('data-provider-search') || '');
      return;
    }

    const providerBook = event.target.closest('[data-provider-book]');
    if (providerBook) {
      event.preventDefault();
      const parts = (providerBook.getAttribute('data-provider-book') || '').split('|');
      openProviderBooking(providerBook, parts);
      return;
    }

    const scrollTrigger = event.target.closest('[data-scroll-target]');
    if (scrollTrigger) {
      event.preventDefault();
      scrollToTarget(scrollTrigger.getAttribute('data-scroll-target'));
    }
  });

  /* ------------------------------------------------------------------------
     Quick provider booking
     ------------------------------------------------------------------------ */
  const bookLayer = document.getElementById('bookLayer');
  const bookDialog = bookLayer ? bookLayer.querySelector('.book-dialog') : null;
  const bookFormView = document.getElementById('bookFormView');
  const bookSuccess = document.getElementById('bookSuccess');
  const bookSuccessTitle = document.getElementById('bookSuccessTitle');
  const bookSuccessCopy = document.getElementById('bookSuccessCopy');
  const bookDoctor = document.getElementById('bookDoctor');
  const bookSpecialty = document.getElementById('bookSpecialty');
  const bookAvatar = document.getElementById('bookAvatar');
  const bookConfirm = document.getElementById('bookConfirm');
  const bookDates = qsa('#bookDates button');
  const bookTimes = qsa('#bookTimes button');
  let selectedBookingDate = '';
  let selectedBookingTime = '';

  const updateBookingConfirm = () => {
    if (bookConfirm) bookConfirm.disabled = !(selectedBookingDate && selectedBookingTime);
  };

  const selectBookingChip = (buttons, selectedButton, datasetKey) => {
    buttons.forEach((button) => {
      const selected = button === selectedButton;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    return selectedButton.getAttribute(datasetKey) || '';
  };

  const resetBooking = (parts) => {
    const [name = 'Provider', specialty = '', image = '', nextDate = ''] = parts;

    if (bookDoctor) bookDoctor.textContent = name;
    if (bookSpecialty) bookSpecialty.textContent = specialty;
    if (bookAvatar) {
      bookAvatar.replaceChildren();
      if (image) {
        const imageElement = document.createElement('img');
        imageElement.src = image;
        imageElement.alt = '';
        bookAvatar.appendChild(imageElement);
      } else {
        const initials = name.replace(/^Dr\.\s*/i, '').split(/\s+/).map((word) => word[0] || '').slice(0, 2).join('').toUpperCase();
        bookAvatar.textContent = initials;
      }
    }

    if (bookFormView) bookFormView.hidden = false;
    if (bookSuccess) bookSuccess.hidden = true;
    selectedBookingDate = '';
    selectedBookingTime = '';
    bookDates.forEach((button) => {
      const isNext = button.getAttribute('data-book-date') === nextDate;
      button.classList.toggle('is-selected', isNext);
      button.setAttribute('aria-pressed', String(isNext));
      if (isNext) selectedBookingDate = button.getAttribute('data-book-date') || '';
    });
    bookTimes.forEach((button) => {
      button.classList.remove('is-selected');
      button.setAttribute('aria-pressed', 'false');
    });
    updateBookingConfirm();
  };

  const openBooking = (trigger, parts) => {
    if (!bookLayer) return;
    closeDrawer({ restoreFocus: false });
    if (isMobile()) closeSidebar({ restoreFocus: false });
    closeSearchSuggestions();
    resetBooking(parts);
    bookingReturnFocus = trigger || document.activeElement;
    bookingOpen = true;
    bookLayer.inert = false;
    bookLayer.classList.add('is-open');
    portalMainShell.inert = true;
    updateBodyLock();
    window.setTimeout(() => {
      const closeButton = bookLayer.querySelector('.book-close');
      if (closeButton) closeButton.focus({ preventScroll: true });
    }, 220);
  };

  const closeBooking = ({ restoreFocus = true } = {}) => {
    if (!bookLayer || !bookingOpen) return;
    const returnTarget = bookingReturnFocus;
    bookingOpen = false;
    bookLayer.classList.remove('is-open');
    bookLayer.inert = true;
    portalMainShell.inert = Boolean(activeDrawer);
    updateBodyLock();
    if (restoreFocus && returnTarget && typeof returnTarget.focus === 'function') {
      window.setTimeout(() => returnTarget.focus({ preventScroll: true }), 80);
    }
    bookingReturnFocus = null;
  };

  if (bookLayer) {
    qsa('[data-close-booking]').forEach((button) => button.addEventListener('click', () => closeBooking()));

    bookDates.forEach((button) => {
      button.addEventListener('click', () => {
        selectedBookingDate = selectBookingChip(bookDates, button, 'data-book-date');
        updateBookingConfirm();
      });
    });

    bookTimes.forEach((button) => {
      button.addEventListener('click', () => {
        selectedBookingTime = selectBookingChip(bookTimes, button, 'data-book-time');
        updateBookingConfirm();
      });
    });

    if (bookConfirm) {
      bookConfirm.addEventListener('click', () => {
        if (!selectedBookingDate || !selectedBookingTime) return;
        const payment = qs('input[name="bookPayment"]:checked')?.value || 'Pay online';
        if (bookFormView) bookFormView.hidden = true;
        if (bookSuccess) bookSuccess.hidden = false;
        if (bookSuccessCopy) {
          bookSuccessCopy.textContent = `${bookDoctor.textContent} · ${bookSpecialty.textContent}. ${selectedBookingDate} at ${selectedBookingTime}. Payment: ${payment}.`;
        }
        if (bookSuccessTitle) bookSuccessTitle.focus({ preventScroll: true });
      });
    }

    document.addEventListener('keydown', (event) => {
      if (!bookingOpen) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeBooking();
        return;
      }
      if (event.key !== 'Tab' || !bookDialog) return;
      const focusable = qsa('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])', bookDialog)
        .filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  const openProviderBooking = (trigger, parts) => {
    openBooking(trigger, parts);
  };

  /* ------------------------------------------------------------------------
     Initial state
     ------------------------------------------------------------------------ */
  syncCategoryButtons();
  syncNotifications(false);
  syncCare(false);
  if (searchSuggestions) closeSearchSuggestions();
})();
