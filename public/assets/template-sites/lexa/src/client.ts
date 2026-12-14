type RegionKey = 'all' | 'europe' | 'asia' | 'mea' | 'americas';
type ServiceKey = 'certified' | 'localization' | 'interpreting';

interface LanguageItem {
  name: string;
  nativeName: string;
  code: string;
  region: Exclude<RegionKey, 'all'>;
}

const LANGUAGES: LanguageItem[] = [
  {name: 'English', nativeName: 'English', code: 'EN', region: 'europe'},
  {name: 'French', nativeName: 'Français', code: 'FR', region: 'europe'},
  {name: 'Dutch', nativeName: 'Nederlands', code: 'NL', region: 'europe'},
  {name: 'German', nativeName: 'Deutsch', code: 'DE', region: 'europe'},
  {name: 'Spanish', nativeName: 'Español', code: 'ES', region: 'europe'},
  {name: 'Italian', nativeName: 'Italiano', code: 'IT', region: 'europe'},
  {name: 'Portuguese', nativeName: 'Português', code: 'PT', region: 'europe'},
  {name: 'Polish', nativeName: 'Polski', code: 'PL', region: 'europe'},
  {name: 'Swedish', nativeName: 'Svenska', code: 'SV', region: 'europe'},
  {name: 'Danish', nativeName: 'Dansk', code: 'DA', region: 'europe'},
  {name: 'Norwegian', nativeName: 'Norsk', code: 'NO', region: 'europe'},
  {name: 'Finnish', nativeName: 'Suomi', code: 'FI', region: 'europe'},
  {name: 'Czech', nativeName: 'Čeština', code: 'CS', region: 'europe'},
  {name: 'Greek', nativeName: 'Ελληνικά', code: 'EL', region: 'europe'},
  {name: 'Romanian', nativeName: 'Română', code: 'RO', region: 'europe'},
  {name: 'Hungarian', nativeName: 'Magyar', code: 'HU', region: 'europe'},
  {name: 'Ukrainian', nativeName: 'Українська', code: 'UK', region: 'europe'},
  {name: 'Turkish', nativeName: 'Türkçe', code: 'TR', region: 'europe'},
  {name: 'Japanese', nativeName: '日本語', code: 'JA', region: 'asia'},
  {name: 'Mandarin Chinese', nativeName: '简体中文', code: 'ZH', region: 'asia'},
  {name: 'Traditional Chinese', nativeName: '繁體中文', code: 'ZH-TW', region: 'asia'},
  {name: 'Korean', nativeName: '한국어', code: 'KO', region: 'asia'},
  {name: 'Indonesian', nativeName: 'Bahasa Indonesia', code: 'ID', region: 'asia'},
  {name: 'Malay', nativeName: 'Bahasa Melayu', code: 'MS', region: 'asia'},
  {name: 'Vietnamese', nativeName: 'Tiếng Việt', code: 'VI', region: 'asia'},
  {name: 'Thai', nativeName: 'ภาษาไทย', code: 'TH', region: 'asia'},
  {name: 'Hindi', nativeName: 'हिन्दी', code: 'HI', region: 'asia'},
  {name: 'Tamil', nativeName: 'தமிழ்', code: 'TA', region: 'asia'},
  {name: 'Tagalog', nativeName: 'Filipino', code: 'TL', region: 'asia'},
  {name: 'Arabic', nativeName: 'العربية', code: 'AR', region: 'mea'},
  {name: 'Hebrew', nativeName: 'עברית', code: 'HE', region: 'mea'},
  {name: 'Persian', nativeName: 'فارسی', code: 'FA', region: 'mea'},
  {name: 'Swahili', nativeName: 'Kiswahili', code: 'SW', region: 'mea'},
  {name: 'Amharic', nativeName: 'አማርኛ', code: 'AM', region: 'mea'},
  {name: 'Afrikaans', nativeName: 'Afrikaans', code: 'AF', region: 'mea'},
  {name: 'Portuguese (Brazil)', nativeName: 'Português (BR)', code: 'PT-BR', region: 'americas'},
  {name: 'Spanish (Latin America)', nativeName: 'Español (LATAM)', code: 'ES-419', region: 'americas'},
  {name: 'French (Canada)', nativeName: 'Français (CA)', code: 'FR-CA', region: 'americas'},
  {name: 'English (US)', nativeName: 'English (US)', code: 'EN-US', region: 'americas'},
  {name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', code: 'HT', region: 'americas'},
];

const SERVICE_CONFIG: Record<
  ServiceKey,
  {base: number; perUnit: number; min: number; max: number; step: number; defaultVal: number; unit: string}
> = {
  certified: {base: 45, perUnit: 0.14, min: 250, max: 15000, step: 50, defaultVal: 1200, unit: 'words'},
  localization: {base: 120, perUnit: 0.16, min: 500, max: 25000, step: 100, defaultVal: 2500, unit: 'words'},
  interpreting: {base: 160, perUnit: 95, min: 2, max: 40, step: 1, defaultVal: 4, unit: 'hours'},
};

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initApp(): void {
  const quickSource = document.getElementById('quick-source') as HTMLSelectElement | null;
  const quickTarget = document.getElementById('quick-target') as HTMLSelectElement | null;
  const quoteSource = document.getElementById('quote-source') as HTMLSelectElement | null;
  const quoteTarget = document.getElementById('quote-target') as HTMLSelectElement | null;
  const quickPairForm = document.getElementById('quick-pair-form') as HTMLFormElement | null;

  const quoteService = document.getElementById('quote-service') as HTMLSelectElement | null;
  const quoteTurnaround = document.getElementById('quote-turnaround') as HTMLSelectElement | null;
  const quoteVolume = document.getElementById('quote-volume') as HTMLInputElement | null;
  const volumeLabel = document.getElementById('volume-label');
  const volumeDisplay = document.getElementById('volume-display');
  const liveEstimate = document.getElementById('live-estimate');
  const estimateDelivery = document.getElementById('estimate-delivery');
  const quoteForm = document.getElementById('quote-form') as HTMLFormElement | null;
  const quoteFeedback = document.getElementById('quote-feedback');
  const quoteSubmitBtn = document.getElementById('quote-submit-btn') as HTMLButtonElement | null;

  const languagesGrid = document.getElementById('languages-grid');
  const langSearchInput = document.getElementById('lang-search-input') as HTMLInputElement | null;
  const regionTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.region-tab'));

  const mobileToggle = document.getElementById('mobile-menu-toggle') as HTMLButtonElement | null;
  const mobileDrawer = document.getElementById('mobile-nav-drawer');

  let activeRegion: RegionKey = 'all';
  let searchQuery = '';

  const populateLanguageSelect = (selectEl: HTMLSelectElement | null, defaultLang: string): void => {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    for (const lang of LANGUAGES) {
      const option = document.createElement('option');
      option.value = lang.name;
      option.textContent = lang.name;
      if (lang.name === defaultLang) {
        option.selected = true;
      }
      selectEl.appendChild(option);
    }
  };

  populateLanguageSelect(quickSource, 'English');
  populateLanguageSelect(quickTarget, 'French');
  populateLanguageSelect(quoteSource, 'English');
  populateLanguageSelect(quoteTarget, 'French');

  const syncLanguagePair = (sourceVal: string, targetVal: string): void => {
    if (quickSource) quickSource.value = sourceVal;
    if (quickTarget) quickTarget.value = targetVal;
    if (quoteSource) quoteSource.value = sourceVal;
    if (quoteTarget) quoteTarget.value = targetVal;
  };

  const updateEstimateDisplay = (): void => {
    if (!quoteService || !quoteTurnaround || !quoteVolume) return;
    const serviceKey = (quoteService.value as ServiceKey) || 'certified';
    const cfg = SERVICE_CONFIG[serviceKey] ?? SERVICE_CONFIG.certified;
    const volume = Number(quoteVolume.value) || cfg.defaultVal;
    const urgencyMultiplier = quoteTurnaround.value === 'express' ? 1.3 : 1;

    const rawEstimate = Math.round((cfg.base + volume * cfg.perUnit) * urgencyMultiplier);
    const low = Math.max(45, Math.round(rawEstimate * 0.94));
    const high = Math.max(low + 15, Math.round(rawEstimate * 1.06));

    if (volumeDisplay) {
      volumeDisplay.textContent = `${volume.toLocaleString('en-US')} ${cfg.unit}`;
    }
    if (liveEstimate) {
      liveEstimate.textContent = `€${low.toLocaleString('en-US')} – €${high.toLocaleString('en-US')}`;
    }
    if (estimateDelivery) {
      estimateDelivery.textContent =
        quoteTurnaround.value === 'express' ? 'Within 48 hours (Express)' : '3–4 business days';
    }
  };

  const configureVolumeSlider = (serviceKey: ServiceKey): void => {
    if (!quoteVolume) return;
    const cfg = SERVICE_CONFIG[serviceKey] ?? SERVICE_CONFIG.certified;
    quoteVolume.min = String(cfg.min);
    quoteVolume.max = String(cfg.max);
    quoteVolume.step = String(cfg.step);
    quoteVolume.value = String(cfg.defaultVal);
    if (volumeLabel) {
      volumeLabel.textContent =
        cfg.unit === 'hours' ? 'Estimated interpreting duration (hours)' : 'Estimated volume (words)';
    }
    updateEstimateDisplay();
  };

  const scrollToQuote = (focusField = false): void => {
    const quoteSection = document.getElementById('quote');
    if (quoteSection) {
      quoteSection.scrollIntoView({behavior: 'smooth', block: 'start'});
      if (focusField) {
        const nameInput = document.getElementById('quote-name') as HTMLInputElement | null;
        window.setTimeout(() => nameInput?.focus({preventScroll: true}), 380);
      }
    }
  };

  const showFeedback = (type: 'success' | 'error', htmlMessage: string): void => {
    if (!quoteFeedback) return;
    quoteFeedback.hidden = false;
    quoteFeedback.className = `form-feedback ${type === 'success' ? 'is-success' : 'is-error'}`;
    quoteFeedback.innerHTML = htmlMessage;
  };

  const renderLanguages = (): void => {
    if (!languagesGrid) return;
    const q = searchQuery.trim().toLowerCase();

    const filtered = LANGUAGES.filter((lang) => {
      const regionMatch = activeRegion === 'all' || lang.region === activeRegion;
      const queryMatch =
        !q ||
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q);
      return regionMatch && queryMatch;
    });

    languagesGrid.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'languages-empty';
      empty.textContent = 'No matching languages found. Try clearing your filter or search term.';
      languagesGrid.appendChild(empty);
      return;
    }

    for (const lang of filtered) {
      const card = document.createElement('article');
      card.className = 'language-card';

      const top = document.createElement('div');
      top.className = 'lang-card-top';

      const nameEl = document.createElement('span');
      nameEl.className = 'lang-name';
      nameEl.textContent = lang.name;

      const codeEl = document.createElement('span');
      codeEl.className = 'lang-code';
      codeEl.textContent = lang.code;

      top.append(nameEl, codeEl);

      const nativeEl = document.createElement('span');
      nativeEl.className = 'lang-native';
      nativeEl.textContent = lang.nativeName;

      const actions = document.createElement('div');
      actions.className = 'lang-actions';

      const setSourceBtn = document.createElement('button');
      setSourceBtn.type = 'button';
      setSourceBtn.className = 'lang-set-btn';
      setSourceBtn.textContent = 'Set source';
      setSourceBtn.addEventListener('click', () => {
        const currentTarget = quoteTarget?.value || 'French';
        const nextTarget = currentTarget === lang.name ? 'English' : currentTarget;
        syncLanguagePair(lang.name, nextTarget);
        scrollToQuote(false);
      });

      const setTargetBtn = document.createElement('button');
      setTargetBtn.type = 'button';
      setTargetBtn.className = 'lang-set-btn';
      setTargetBtn.textContent = 'Set target';
      setTargetBtn.addEventListener('click', () => {
        const currentSource = quoteSource?.value || 'English';
        const nextSource = currentSource === lang.name ? 'French' : currentSource;
        syncLanguagePair(nextSource, lang.name);
        scrollToQuote(false);
      });

      actions.append(setSourceBtn, setTargetBtn);
      card.append(top, nativeEl, actions);
      languagesGrid.appendChild(card);
    }
  };

  renderLanguages();

  // Region tabs
  for (const tab of regionTabs) {
    tab.addEventListener('click', () => {
      activeRegion = (tab.dataset.region as RegionKey) || 'all';
      for (const btn of regionTabs) {
        const isSelected = btn === tab;
        btn.classList.toggle('is-active', isSelected);
        btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      }
      renderLanguages();
    });
  }

  langSearchInput?.addEventListener('input', () => {
    searchQuery = langSearchInput.value;
    renderLanguages();
  });

  // Hero quick-pair form sync
  quickSource?.addEventListener('change', () => {
    if (quoteSource) quoteSource.value = quickSource.value;
  });
  quickTarget?.addEventListener('change', () => {
    if (quoteTarget) quoteTarget.value = quickTarget.value;
  });
  quoteSource?.addEventListener('change', () => {
    if (quickSource) quickSource.value = quoteSource.value;
  });
  quoteTarget?.addEventListener('change', () => {
    if (quickTarget) quickTarget.value = quoteTarget.value;
  });

  quickPairForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (quickSource && quickTarget) {
      syncLanguagePair(quickSource.value, quickTarget.value);
    }
    scrollToQuote(true);
  });

  // Quote triggers in header & hero
  document.querySelectorAll<HTMLElement>('[data-open-quote]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (mobileDrawer && !mobileDrawer.hidden) {
        mobileDrawer.hidden = true;
        mobileToggle?.setAttribute('aria-expanded', 'false');
      }
      scrollToQuote(true);
    });
  });

  // Service cards click to pre-select service in quote form
  document.querySelectorAll<HTMLElement>('[data-select-service]').forEach((card) => {
    card.addEventListener('click', () => {
      const selected = (card.dataset.selectService as ServiceKey) || 'certified';
      if (quoteService) {
        quoteService.value = selected;
        configureVolumeSlider(selected);
      }
      scrollToQuote(true);
    });
  });

  quoteService?.addEventListener('change', () => {
    configureVolumeSlider((quoteService.value as ServiceKey) || 'certified');
  });

  quoteTurnaround?.addEventListener('change', updateEstimateDisplay);
  quoteVolume?.addEventListener('input', updateEstimateDisplay);

  // Mobile navigation toggle
  mobileToggle?.addEventListener('click', () => {
    if (!mobileDrawer) return;
    const isHidden = mobileDrawer.hidden;
    mobileDrawer.hidden = !isHidden;
    mobileToggle.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
  });

  document.querySelectorAll<HTMLAnchorElement>('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobileDrawer) {
        mobileDrawer.hidden = true;
        mobileToggle?.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Quote form submission
  quoteForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!quoteService || !quoteSource || !quoteTarget || !quoteVolume || !quoteTurnaround) return;

    const fullNameInput = document.getElementById('quote-name') as HTMLInputElement | null;
    const emailInput = document.getElementById('quote-email') as HTMLInputElement | null;
    const notesInput = document.getElementById('quote-notes') as HTMLTextAreaElement | null;

    const fullName = fullNameInput?.value.trim() ?? '';
    const email = emailInput?.value.trim() ?? '';
    const notes = notesInput?.value.trim() ?? '';

    if (quoteSource.value === quoteTarget.value) {
      showFeedback('error', 'Please choose two different languages for your translation pair.');
      return;
    }

    if (fullName.length < 2) {
      showFeedback('error', 'Please enter your full name.');
      fullNameInput?.focus();
      return;
    }

    if (!VALID_EMAIL_RE.test(email)) {
      showFeedback('error', 'Please enter a valid email address so we can send your quote.');
      emailInput?.focus();
      return;
    }

    if (quoteSubmitBtn) {
      quoteSubmitBtn.disabled = true;
    }

    try {
      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          serviceType: quoteService.value,
          sourceLang: quoteSource.value,
          targetLang: quoteTarget.value,
          volume: Number(quoteVolume.value),
          turnaround: quoteTurnaround.value,
          fullName,
          email,
          notes,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        referenceId?: string;
        estimateRange?: string;
        estimatedDelivery?: string;
        sourceLang?: string;
        targetLang?: string;
      };

      if (!response.ok) {
        showFeedback('error', data.error || 'Unable to submit quote request. Please try again.');
        return;
      }

      const ref = document.createElement('strong');
      ref.textContent = data.referenceId || 'LEX-2026';
      showFeedback(
        'success',
        `Quote request confirmed (${ref.outerHTML}) for ${data.sourceLang} → ${data.targetLang}. Reference estimate: ${data.estimateRange}. Our Brussels project desk will follow up with ${email}.`,
      );
      quoteForm.reset();
      syncLanguagePair('English', 'French');
      configureVolumeSlider('certified');
    } catch {
      showFeedback('error', 'Network issue while sending your request. Please try again.');
    } finally {
      if (quoteSubmitBtn) {
        quoteSubmitBtn.disabled = false;
      }
    }
  });

  updateEstimateDisplay();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
