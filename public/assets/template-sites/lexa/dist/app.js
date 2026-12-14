(() => {
  // src/client.ts
  var LANGUAGES = [
    { name: "English", nativeName: "English", code: "EN", region: "europe" },
    { name: "French", nativeName: "Fran\xE7ais", code: "FR", region: "europe" },
    { name: "Dutch", nativeName: "Nederlands", code: "NL", region: "europe" },
    { name: "German", nativeName: "Deutsch", code: "DE", region: "europe" },
    { name: "Spanish", nativeName: "Espa\xF1ol", code: "ES", region: "europe" },
    { name: "Italian", nativeName: "Italiano", code: "IT", region: "europe" },
    { name: "Portuguese", nativeName: "Portugu\xEAs", code: "PT", region: "europe" },
    { name: "Polish", nativeName: "Polski", code: "PL", region: "europe" },
    { name: "Swedish", nativeName: "Svenska", code: "SV", region: "europe" },
    { name: "Danish", nativeName: "Dansk", code: "DA", region: "europe" },
    { name: "Norwegian", nativeName: "Norsk", code: "NO", region: "europe" },
    { name: "Finnish", nativeName: "Suomi", code: "FI", region: "europe" },
    { name: "Czech", nativeName: "\u010Ce\u0161tina", code: "CS", region: "europe" },
    { name: "Greek", nativeName: "\u0395\u03BB\u03BB\u03B7\u03BD\u03B9\u03BA\u03AC", code: "EL", region: "europe" },
    { name: "Romanian", nativeName: "Rom\xE2n\u0103", code: "RO", region: "europe" },
    { name: "Hungarian", nativeName: "Magyar", code: "HU", region: "europe" },
    { name: "Ukrainian", nativeName: "\u0423\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0430", code: "UK", region: "europe" },
    { name: "Turkish", nativeName: "T\xFCrk\xE7e", code: "TR", region: "europe" },
    { name: "Japanese", nativeName: "\u65E5\u672C\u8A9E", code: "JA", region: "asia" },
    { name: "Mandarin Chinese", nativeName: "\u7B80\u4F53\u4E2D\u6587", code: "ZH", region: "asia" },
    { name: "Traditional Chinese", nativeName: "\u7E41\u9AD4\u4E2D\u6587", code: "ZH-TW", region: "asia" },
    { name: "Korean", nativeName: "\uD55C\uAD6D\uC5B4", code: "KO", region: "asia" },
    { name: "Indonesian", nativeName: "Bahasa Indonesia", code: "ID", region: "asia" },
    { name: "Malay", nativeName: "Bahasa Melayu", code: "MS", region: "asia" },
    { name: "Vietnamese", nativeName: "Ti\u1EBFng Vi\u1EC7t", code: "VI", region: "asia" },
    { name: "Thai", nativeName: "\u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22", code: "TH", region: "asia" },
    { name: "Hindi", nativeName: "\u0939\u093F\u0928\u094D\u0926\u0940", code: "HI", region: "asia" },
    { name: "Tamil", nativeName: "\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD", code: "TA", region: "asia" },
    { name: "Tagalog", nativeName: "Filipino", code: "TL", region: "asia" },
    { name: "Arabic", nativeName: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", code: "AR", region: "mea" },
    { name: "Hebrew", nativeName: "\u05E2\u05D1\u05E8\u05D9\u05EA", code: "HE", region: "mea" },
    { name: "Persian", nativeName: "\u0641\u0627\u0631\u0633\u06CC", code: "FA", region: "mea" },
    { name: "Swahili", nativeName: "Kiswahili", code: "SW", region: "mea" },
    { name: "Amharic", nativeName: "\u12A0\u121B\u122D\u129B", code: "AM", region: "mea" },
    { name: "Afrikaans", nativeName: "Afrikaans", code: "AF", region: "mea" },
    { name: "Portuguese (Brazil)", nativeName: "Portugu\xEAs (BR)", code: "PT-BR", region: "americas" },
    { name: "Spanish (Latin America)", nativeName: "Espa\xF1ol (LATAM)", code: "ES-419", region: "americas" },
    { name: "French (Canada)", nativeName: "Fran\xE7ais (CA)", code: "FR-CA", region: "americas" },
    { name: "English (US)", nativeName: "English (US)", code: "EN-US", region: "americas" },
    { name: "Haitian Creole", nativeName: "Krey\xF2l Ayisyen", code: "HT", region: "americas" }
  ];
  var SERVICE_CONFIG = {
    certified: { base: 45, perUnit: 0.14, min: 250, max: 15e3, step: 50, defaultVal: 1200, unit: "words" },
    localization: { base: 120, perUnit: 0.16, min: 500, max: 25e3, step: 100, defaultVal: 2500, unit: "words" },
    interpreting: { base: 160, perUnit: 95, min: 2, max: 40, step: 1, defaultVal: 4, unit: "hours" }
  };
  var VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function initApp() {
    const quickSource = document.getElementById("quick-source");
    const quickTarget = document.getElementById("quick-target");
    const quoteSource = document.getElementById("quote-source");
    const quoteTarget = document.getElementById("quote-target");
    const quickPairForm = document.getElementById("quick-pair-form");
    const quoteService = document.getElementById("quote-service");
    const quoteTurnaround = document.getElementById("quote-turnaround");
    const quoteVolume = document.getElementById("quote-volume");
    const volumeLabel = document.getElementById("volume-label");
    const volumeDisplay = document.getElementById("volume-display");
    const liveEstimate = document.getElementById("live-estimate");
    const estimateDelivery = document.getElementById("estimate-delivery");
    const quoteForm = document.getElementById("quote-form");
    const quoteFeedback = document.getElementById("quote-feedback");
    const quoteSubmitBtn = document.getElementById("quote-submit-btn");
    const languagesGrid = document.getElementById("languages-grid");
    const langSearchInput = document.getElementById("lang-search-input");
    const regionTabs = Array.from(document.querySelectorAll(".region-tab"));
    const mobileToggle = document.getElementById("mobile-menu-toggle");
    const mobileDrawer = document.getElementById("mobile-nav-drawer");
    let activeRegion = "all";
    let searchQuery = "";
    const populateLanguageSelect = (selectEl, defaultLang) => {
      if (!selectEl) return;
      selectEl.innerHTML = "";
      for (const lang of LANGUAGES) {
        const option = document.createElement("option");
        option.value = lang.name;
        option.textContent = lang.name;
        if (lang.name === defaultLang) {
          option.selected = true;
        }
        selectEl.appendChild(option);
      }
    };
    populateLanguageSelect(quickSource, "English");
    populateLanguageSelect(quickTarget, "French");
    populateLanguageSelect(quoteSource, "English");
    populateLanguageSelect(quoteTarget, "French");
    const syncLanguagePair = (sourceVal, targetVal) => {
      if (quickSource) quickSource.value = sourceVal;
      if (quickTarget) quickTarget.value = targetVal;
      if (quoteSource) quoteSource.value = sourceVal;
      if (quoteTarget) quoteTarget.value = targetVal;
    };
    const updateEstimateDisplay = () => {
      if (!quoteService || !quoteTurnaround || !quoteVolume) return;
      const serviceKey = quoteService.value || "certified";
      const cfg = SERVICE_CONFIG[serviceKey] ?? SERVICE_CONFIG.certified;
      const volume = Number(quoteVolume.value) || cfg.defaultVal;
      const urgencyMultiplier = quoteTurnaround.value === "express" ? 1.3 : 1;
      const rawEstimate = Math.round((cfg.base + volume * cfg.perUnit) * urgencyMultiplier);
      const low = Math.max(45, Math.round(rawEstimate * 0.94));
      const high = Math.max(low + 15, Math.round(rawEstimate * 1.06));
      if (volumeDisplay) {
        volumeDisplay.textContent = `${volume.toLocaleString("en-US")} ${cfg.unit}`;
      }
      if (liveEstimate) {
        liveEstimate.textContent = `\u20AC${low.toLocaleString("en-US")} \u2013 \u20AC${high.toLocaleString("en-US")}`;
      }
      if (estimateDelivery) {
        estimateDelivery.textContent = quoteTurnaround.value === "express" ? "Within 48 hours (Express)" : "3\u20134 business days";
      }
    };
    const configureVolumeSlider = (serviceKey) => {
      if (!quoteVolume) return;
      const cfg = SERVICE_CONFIG[serviceKey] ?? SERVICE_CONFIG.certified;
      quoteVolume.min = String(cfg.min);
      quoteVolume.max = String(cfg.max);
      quoteVolume.step = String(cfg.step);
      quoteVolume.value = String(cfg.defaultVal);
      if (volumeLabel) {
        volumeLabel.textContent = cfg.unit === "hours" ? "Estimated interpreting duration (hours)" : "Estimated volume (words)";
      }
      updateEstimateDisplay();
    };
    const scrollToQuote = (focusField = false) => {
      const quoteSection = document.getElementById("quote");
      if (quoteSection) {
        quoteSection.scrollIntoView({ behavior: "smooth", block: "start" });
        if (focusField) {
          const nameInput = document.getElementById("quote-name");
          window.setTimeout(() => nameInput?.focus({ preventScroll: true }), 380);
        }
      }
    };
    const showFeedback = (type, htmlMessage) => {
      if (!quoteFeedback) return;
      quoteFeedback.hidden = false;
      quoteFeedback.className = `form-feedback ${type === "success" ? "is-success" : "is-error"}`;
      quoteFeedback.innerHTML = htmlMessage;
    };
    const renderLanguages = () => {
      if (!languagesGrid) return;
      const q = searchQuery.trim().toLowerCase();
      const filtered = LANGUAGES.filter((lang) => {
        const regionMatch = activeRegion === "all" || lang.region === activeRegion;
        const queryMatch = !q || lang.name.toLowerCase().includes(q) || lang.nativeName.toLowerCase().includes(q) || lang.code.toLowerCase().includes(q);
        return regionMatch && queryMatch;
      });
      languagesGrid.innerHTML = "";
      if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "languages-empty";
        empty.textContent = "No matching languages found. Try clearing your filter or search term.";
        languagesGrid.appendChild(empty);
        return;
      }
      for (const lang of filtered) {
        const card = document.createElement("article");
        card.className = "language-card";
        const top = document.createElement("div");
        top.className = "lang-card-top";
        const nameEl = document.createElement("span");
        nameEl.className = "lang-name";
        nameEl.textContent = lang.name;
        const codeEl = document.createElement("span");
        codeEl.className = "lang-code";
        codeEl.textContent = lang.code;
        top.append(nameEl, codeEl);
        const nativeEl = document.createElement("span");
        nativeEl.className = "lang-native";
        nativeEl.textContent = lang.nativeName;
        const actions = document.createElement("div");
        actions.className = "lang-actions";
        const setSourceBtn = document.createElement("button");
        setSourceBtn.type = "button";
        setSourceBtn.className = "lang-set-btn";
        setSourceBtn.textContent = "Set source";
        setSourceBtn.addEventListener("click", () => {
          const currentTarget = quoteTarget?.value || "French";
          const nextTarget = currentTarget === lang.name ? "English" : currentTarget;
          syncLanguagePair(lang.name, nextTarget);
          scrollToQuote(false);
        });
        const setTargetBtn = document.createElement("button");
        setTargetBtn.type = "button";
        setTargetBtn.className = "lang-set-btn";
        setTargetBtn.textContent = "Set target";
        setTargetBtn.addEventListener("click", () => {
          const currentSource = quoteSource?.value || "English";
          const nextSource = currentSource === lang.name ? "French" : currentSource;
          syncLanguagePair(nextSource, lang.name);
          scrollToQuote(false);
        });
        actions.append(setSourceBtn, setTargetBtn);
        card.append(top, nativeEl, actions);
        languagesGrid.appendChild(card);
      }
    };
    renderLanguages();
    for (const tab of regionTabs) {
      tab.addEventListener("click", () => {
        activeRegion = tab.dataset.region || "all";
        for (const btn of regionTabs) {
          const isSelected = btn === tab;
          btn.classList.toggle("is-active", isSelected);
          btn.setAttribute("aria-selected", isSelected ? "true" : "false");
        }
        renderLanguages();
      });
    }
    langSearchInput?.addEventListener("input", () => {
      searchQuery = langSearchInput.value;
      renderLanguages();
    });
    quickSource?.addEventListener("change", () => {
      if (quoteSource) quoteSource.value = quickSource.value;
    });
    quickTarget?.addEventListener("change", () => {
      if (quoteTarget) quoteTarget.value = quickTarget.value;
    });
    quoteSource?.addEventListener("change", () => {
      if (quickSource) quickSource.value = quoteSource.value;
    });
    quoteTarget?.addEventListener("change", () => {
      if (quickTarget) quickTarget.value = quoteTarget.value;
    });
    quickPairForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (quickSource && quickTarget) {
        syncLanguagePair(quickSource.value, quickTarget.value);
      }
      scrollToQuote(true);
    });
    document.querySelectorAll("[data-open-quote]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (mobileDrawer && !mobileDrawer.hidden) {
          mobileDrawer.hidden = true;
          mobileToggle?.setAttribute("aria-expanded", "false");
        }
        scrollToQuote(true);
      });
    });
    document.querySelectorAll("[data-select-service]").forEach((card) => {
      card.addEventListener("click", () => {
        const selected = card.dataset.selectService || "certified";
        if (quoteService) {
          quoteService.value = selected;
          configureVolumeSlider(selected);
        }
        scrollToQuote(true);
      });
    });
    quoteService?.addEventListener("change", () => {
      configureVolumeSlider(quoteService.value || "certified");
    });
    quoteTurnaround?.addEventListener("change", updateEstimateDisplay);
    quoteVolume?.addEventListener("input", updateEstimateDisplay);
    mobileToggle?.addEventListener("click", () => {
      if (!mobileDrawer) return;
      const isHidden = mobileDrawer.hidden;
      mobileDrawer.hidden = !isHidden;
      mobileToggle.setAttribute("aria-expanded", isHidden ? "true" : "false");
    });
    document.querySelectorAll(".mobile-nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        if (mobileDrawer) {
          mobileDrawer.hidden = true;
          mobileToggle?.setAttribute("aria-expanded", "false");
        }
      });
    });
    quoteForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!quoteService || !quoteSource || !quoteTarget || !quoteVolume || !quoteTurnaround) return;
      const fullNameInput = document.getElementById("quote-name");
      const emailInput = document.getElementById("quote-email");
      const notesInput = document.getElementById("quote-notes");
      const fullName = fullNameInput?.value.trim() ?? "";
      const email = emailInput?.value.trim() ?? "";
      const notes = notesInput?.value.trim() ?? "";
      if (quoteSource.value === quoteTarget.value) {
        showFeedback("error", "Please choose two different languages for your translation pair.");
        return;
      }
      if (fullName.length < 2) {
        showFeedback("error", "Please enter your full name.");
        fullNameInput?.focus();
        return;
      }
      if (!VALID_EMAIL_RE.test(email)) {
        showFeedback("error", "Please enter a valid email address so we can send your quote.");
        emailInput?.focus();
        return;
      }
      if (quoteSubmitBtn) {
        quoteSubmitBtn.disabled = true;
      }
      try {
        const response = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            serviceType: quoteService.value,
            sourceLang: quoteSource.value,
            targetLang: quoteTarget.value,
            volume: Number(quoteVolume.value),
            turnaround: quoteTurnaround.value,
            fullName,
            email,
            notes
          })
        });
        const data = await response.json();
        if (!response.ok) {
          showFeedback("error", data.error || "Unable to submit quote request. Please try again.");
          return;
        }
        const ref = document.createElement("strong");
        ref.textContent = data.referenceId || "LEX-2026";
        showFeedback(
          "success",
          `Quote request confirmed (${ref.outerHTML}) for ${data.sourceLang} \u2192 ${data.targetLang}. Reference estimate: ${data.estimateRange}. Our Brussels project desk will follow up with ${email}.`
        );
        quoteForm.reset();
        syncLanguagePair("English", "French");
        configureVolumeSlider("certified");
      } catch {
        showFeedback("error", "Network issue while sending your request. Please try again.");
      } finally {
        if (quoteSubmitBtn) {
          quoteSubmitBtn.disabled = false;
        }
      }
    });
    updateEstimateDisplay();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
