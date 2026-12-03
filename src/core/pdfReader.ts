import * as pdfjsLib from 'pdfjs-dist';

import 'pdfjs-dist/web/pdf_viewer.css';
import { i18n } from '../i18n/i18n';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString();

let activeCleanup: (() => void) | null = null;

export function destroyPdfReader(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

export async function renderPdfReader(
  buffer: ArrayBuffer,
  container: HTMLElement,
  fileName: string
): Promise<void> {
  destroyPdfReader();

  container.innerHTML = '';
  container.className = 'flex flex-col gap-3 w-full';

const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });

  // Permette di annullare il caricamento se l'utente cambia strumento mentre è aperto il prompt password
  activeCleanup = () => {
    loadingTask.destroy().catch(() => {});
  };

  loadingTask.onPassword = (
    updatePassword: (password: string) => void,
    reason: number
  ) => {
    const isWrong = reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD;

const msgKey = isWrong ? 'readerPwdWrong' : 'readerPwdPrompt';

    container.innerHTML = `
      <form id="rdr-pwd-form" class="max-w-sm w-full mx-auto my-8 p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-3 shadow-lg">
        <div class="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <span>🔒</span>
          <span data-i18n="readerPwdTitle">${i18n.t('readerPwdTitle')}</span>
        </div>
        <p class="text-xs ${isWrong ? 'text-rose-400' : 'text-slate-400'}" data-i18n="${msgKey}">
          ${i18n.t(msgKey)}
        </p>
        <input
          id="rdr-pwd-input"
          type="password"
          autocomplete="off"
          required
          placeholder="${i18n.t('protectPasswordPlaceholder')}"
          class="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          data-i18n="readerPwdUnlockBtn"
          class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition cursor-pointer"
        >
          ${i18n.t('readerPwdUnlockBtn')}
        </button>
      </form>
    `;

    const form = container.querySelector<HTMLFormElement>('#rdr-pwd-form')!;
    const input = container.querySelector<HTMLInputElement>('#rdr-pwd-input')!;
    input.focus();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      updatePassword(input.value);
    });
  };

  const pdfDoc = await loadingTask.promise;
  container.innerHTML = ''; // Rimuove il form password prima di montare toolbar e pagine
  const numPages = pdfDoc.numPages;

  let currentScale = 1.25;
  let viewRotation = 0;
  let darkReading = false;
  let renderGeneration = 0;

  // --------------------------------------------------------------------------
  // 1. TOOLBAR DEL READER
  // --------------------------------------------------------------------------
  const wrapper = document.createElement('div');
  wrapper.className =
    'flex flex-col rounded-xl bg-slate-950 border border-slate-800 overflow-hidden h-[72vh]';

  const toolbar = document.createElement('div');
  toolbar.className =
    'px-3 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs select-none';

  toolbar.innerHTML = `
    <div class="flex items-center gap-1.5">
      <button type="button" id="rdr-outline-btn" title="Indice / Bookmarks" class="hidden px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">☰</button>
      <button type="button" id="rdr-prev" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">◀</button>
      <div class="flex items-center gap-1 font-mono text-slate-300">
        <input id="rdr-page-input" type="number" min="1" max="${numPages}" value="1" class="w-12 px-1.5 py-1 rounded bg-slate-950 border border-slate-700 text-center text-slate-100 focus:outline-none focus:border-indigo-500" />
        <span>/ ${numPages}</span>
      </div>
      <button type="button" id="rdr-next" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">▶</button>
      <span class="hidden md:inline-block ml-2 text-slate-400 truncate max-w-[200px]" title="${fileName}">${fileName}</span>
    </div>

    <div class="flex items-center gap-1.5">
      <button type="button" id="rdr-zoom-out" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 font-bold transition cursor-pointer">−</button>
      <span id="rdr-zoom-label" class="w-12 text-center font-mono text-slate-300">125%</span>
      <button type="button" id="rdr-zoom-in" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 font-bold transition cursor-pointer">+</button>
      <button type="button" id="rdr-fit" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">Fit</button>
      <div class="w-px h-5 bg-slate-800 mx-1"></div>
      <button type="button" id="rdr-rotate" title="Ruota vista +90°" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">↻</button>
      <button type="button" id="rdr-dark" title="Modalità Lettura Scura" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">☾</button>
      <button type="button" id="rdr-fullscreen" title="Schermo Intero" class="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 border border-slate-700 transition cursor-pointer">⛶</button>
    </div>
  `;

  // --------------------------------------------------------------------------
  // 2. CORPO: SIDEBAR INDICE (OPZIONALE) + VIEWPORT SCROLLABILE
  // --------------------------------------------------------------------------
  const body = document.createElement('div');
  body.className = 'flex-1 flex overflow-hidden relative';

  const outlineSidebar = document.createElement('aside');
  outlineSidebar.className =
    'hidden w-60 border-r border-slate-800 bg-slate-900/90 overflow-y-auto p-3 flex-col gap-1 text-xs shrink-0';

  const viewportEl = document.createElement('div');
  viewportEl.className =
    'flex-1 overflow-auto p-6 flex flex-col items-center gap-5 bg-slate-950 scroll-smooth';

  body.appendChild(outlineSidebar);
  body.appendChild(viewportEl);
  wrapper.appendChild(toolbar);
  wrapper.appendChild(body);
  container.appendChild(wrapper);

  const pageInput = toolbar.querySelector<HTMLInputElement>('#rdr-page-input')!;
  const zoomLabel = toolbar.querySelector<HTMLSpanElement>('#rdr-zoom-label')!;
  const outlineBtn = toolbar.querySelector<HTMLButtonElement>('#rdr-outline-btn')!;
  const darkBtn = toolbar.querySelector<HTMLButtonElement>('#rdr-dark')!;

  // --------------------------------------------------------------------------
  // 3. SLOT VIRTUALIZZATI DELLE PAGINE (CANVAS + TEXT LAYER)
  // --------------------------------------------------------------------------
  const firstPage = await pdfDoc.getPage(1);
  const defaultVp = firstPage.getViewport({ scale: 1 });
  const defaultRatio = defaultVp.height / defaultVp.width;

  const pageSlots: HTMLElement[] = [];
  for (let i = 1; i <= numPages; i++) {
    const slot = document.createElement('div');
    slot.className =
      'reader-page-slot relative bg-slate-900/60 border border-slate-800 shadow-2xl flex items-center justify-center shrink-0 rounded-sm overflow-hidden';
    slot.dataset.pageNum = String(i);
    slot.style.width = `${Math.round(defaultVp.width * currentScale)}px`;
    slot.style.height = `${Math.round(defaultVp.width * currentScale * defaultRatio)}px`;

    const canvas = document.createElement('canvas');
    canvas.className = 'block';
    slot.appendChild(canvas);

    const textLayerDiv = document.createElement('div');
    textLayerDiv.className = 'textLayer select-text';
    slot.appendChild(textLayerDiv);

    viewportEl.appendChild(slot);
    pageSlots.push(slot);
  }

  const renderPageIntoSlot = async (slot: HTMLElement, gen: number): Promise<void> => {
    const pageNum = parseInt(slot.dataset.pageNum || '1', 10);
    if (slot.dataset.renderedGen === String(gen)) return;
    slot.dataset.renderedGen = String(gen);

    try {
      const page = await pdfDoc.getPage(pageNum);
      if (gen !== renderGeneration) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssViewport = page.getViewport({ scale: currentScale, rotation: viewRotation });
      const renderViewport = page.getViewport({ scale: currentScale * dpr, rotation: viewRotation });

      slot.style.width = `${Math.round(cssViewport.width)}px`;
      slot.style.height = `${Math.round(cssViewport.height)}px`;

      const canvas = slot.querySelector<HTMLCanvasElement>('canvas')!;
      canvas.width = Math.round(renderViewport.width);
      canvas.height = Math.round(renderViewport.height);
      canvas.style.width = `${Math.round(cssViewport.width)}px`;
      canvas.style.height = `${Math.round(cssViewport.height)}px`;
      canvas.style.filter = darkReading ? 'invert(0.9) hue-rotate(180deg)' : '';

      const ctx = canvas.getContext('2d')!;
      await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;
      if (gen !== renderGeneration) return;

      // Renderizza il TextLayer sovrapposto per selezionare e copiare il testo
      const textLayerDiv = slot.querySelector<HTMLDivElement>('.textLayer')!;
      textLayerDiv.innerHTML = '';
      textLayerDiv.style.setProperty('--scale-factor', String(currentScale));
      textLayerDiv.style.setProperty('--total-scale-factor', String(currentScale));

      const textContent = await page.getTextContent();
      if (gen !== renderGeneration) return;

      const textLayer = new pdfjsLib.TextLayer({
        textContentSource: textContent,
        container: textLayerDiv,
        viewport: cssViewport
      });
      await textLayer.render();
    } catch {
      // Ignora se il documento è stato distrutto durante il rendering
    }
  };

  const clearSlotCanvas = (slot: HTMLElement): void => {
    if (!slot.dataset.renderedGen) return;
    delete slot.dataset.renderedGen;
    const canvas = slot.querySelector<HTMLCanvasElement>('canvas');
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    const textLayerDiv = slot.querySelector<HTMLDivElement>('.textLayer');
    if (textLayerDiv) {
      textLayerDiv.innerHTML = '';
    }
  };

  // Observer per caricare le pagine vicine e scaricare dalla RAM quelle lontane
  const observer = new IntersectionObserver(
    (entries) => {
      const gen = renderGeneration;
      for (const entry of entries) {
        const slot = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          renderPageIntoSlot(slot, gen);
        } else {
          clearSlotCanvas(slot);
        }
      }
    },
    { root: viewportEl, rootMargin: '600px 0px' }
  );

  pageSlots.forEach((slot) => observer.observe(slot));

  // Aggiorna numero pagina corrente durante lo scroll
  const onScroll = (): void => {
    const vpTop = viewportEl.scrollTop + viewportEl.clientHeight * 0.3;
    for (let i = 0; i < pageSlots.length; i++) {
      const slot = pageSlots[i];
      if (slot.offsetTop + slot.offsetHeight >= vpTop) {
        if (document.activeElement !== pageInput) {
          pageInput.value = String(i + 1);
        }
        break;
      }
    }
  };
  viewportEl.addEventListener('scroll', onScroll, { passive: true });

  const scrollToPage = (pageNum: number): void => {
    const clamped = Math.max(1, Math.min(numPages, pageNum));
    pageInput.value = String(clamped);
    pageSlots[clamped - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const rerenderAllVisible = (): void => {
    renderGeneration++;
    zoomLabel.textContent = `${Math.round(currentScale * 100)}%`;

    pageSlots.forEach((slot) => {
      delete slot.dataset.renderedGen;
      const w = viewRotation % 180 === 0 ? defaultVp.width : defaultVp.height;
      const h = viewRotation % 180 === 0 ? defaultVp.height : defaultVp.width;
      slot.style.width = `${Math.round(w * currentScale)}px`;
      slot.style.height = `${Math.round(h * currentScale)}px`;
      observer.unobserve(slot);
      observer.observe(slot);
    });
  };

  // --------------------------------------------------------------------------
  // 4. EVENTI TOOLBAR & SCORCIATOIE
  // --------------------------------------------------------------------------
  toolbar.querySelector('#rdr-prev')?.addEventListener('click', () => {
    scrollToPage(parseInt(pageInput.value || '1', 10) - 1);
  });
  toolbar.querySelector('#rdr-next')?.addEventListener('click', () => {
    scrollToPage(parseInt(pageInput.value || '1', 10) + 1);
  });
  pageInput.addEventListener('change', () => {
    scrollToPage(parseInt(pageInput.value || '1', 10));
  });

  toolbar.querySelector('#rdr-zoom-in')?.addEventListener('click', () => {
    currentScale = Math.min(3.0, +(currentScale + 0.25).toFixed(2));
    rerenderAllVisible();
  });
  toolbar.querySelector('#rdr-zoom-out')?.addEventListener('click', () => {
    currentScale = Math.max(0.5, +(currentScale - 0.25).toFixed(2));
    rerenderAllVisible();
  });
  toolbar.querySelector('#rdr-fit')?.addEventListener('click', () => {
    const availW = Math.max(viewportEl.clientWidth - 64, 300);
    const baseW = viewRotation % 180 === 0 ? defaultVp.width : defaultVp.height;
    currentScale = Math.max(0.5, Math.min(3.0, +(availW / baseW).toFixed(2)));
    rerenderAllVisible();
  });

  toolbar.querySelector('#rdr-rotate')?.addEventListener('click', () => {
    viewRotation = (viewRotation + 90) % 360;
    rerenderAllVisible();
  });

  darkBtn.addEventListener('click', () => {
    darkReading = !darkReading;
    darkBtn.classList.toggle('bg-indigo-600', darkReading);
    darkBtn.classList.toggle('bg-slate-800', !darkReading);
    viewportEl.querySelectorAll<HTMLCanvasElement>('canvas').forEach((c) => {
      c.style.filter = darkReading ? 'invert(0.9) hue-rotate(180deg)' : '';
    });
  });

  toolbar.querySelector('#rdr-fullscreen')?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      wrapper.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Zoom con Ctrl + Rotella del mouse
  const onWheel = (e: WheelEvent): void => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    currentScale = Math.max(0.5, Math.min(3.0, +(currentScale + delta).toFixed(2)));
    rerenderAllVisible();
  };
  viewportEl.addEventListener('wheel', onWheel, { passive: false });

  // --------------------------------------------------------------------------
  // 5. INDICE / SEGNALIBRI (SE PRESENTI NEL PDF)
  // --------------------------------------------------------------------------
  try {
    const outline = await pdfDoc.getOutline();
    if (outline && outline.length > 0) {
      outlineBtn.classList.remove('hidden');
      outlineBtn.addEventListener('click', () => {
        outlineSidebar.classList.toggle('hidden');
        outlineSidebar.classList.toggle('flex');
      });

      const buildOutlineItems = (items: any[], depth = 0) => {
        for (const item of items) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            'text-left px-2 py-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white truncate transition cursor-pointer';
          btn.style.paddingLeft = `${8 + depth * 12}px`;
          btn.textContent = item.title || 'Sezione';
          btn.title = item.title || '';

          btn.addEventListener('click', async () => {
            try {
              let dest = item.dest;
              if (typeof dest === 'string') {
                dest = await pdfDoc.getDestination(dest);
              }
              if (Array.isArray(dest) && dest[0]) {
                const idx = await pdfDoc.getPageIndex(dest[0]);
                scrollToPage(idx + 1);
              }
            } catch {
              // Ignora destinazioni malformate
            }
          });

          outlineSidebar.appendChild(btn);
          if (item.items?.length) buildOutlineItems(item.items, depth + 1);
        }
      };
      buildOutlineItems(outline);
    }
  } catch {
    // Nessun indice disponibile
  }

  // Cleanup registrato per liberare RAM al cambio tool/file
  activeCleanup = () => {
    observer.disconnect();
    viewportEl.removeEventListener('scroll', onScroll);
    viewportEl.removeEventListener('wheel', onWheel);
    loadingTask.destroy().catch(() => {});
  };
}