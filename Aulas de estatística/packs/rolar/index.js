// Pacote local do Delta: <rolar/> faz a apresentação rolar até o último passo revelado.
// Útil no iPad em pé, quando um slide é mais alto que a tela. Sem rede e sem globais.
customElements.define(
  "delta-rolar",
  class extends HTMLElement {
    connectedCallback() {
      if (this.dataset.deltaReady) return;
      this.dataset.deltaReady = "1";
      this.style.display = "none";
      let tries = 0;
      const hook = () => {
        const deck = window.Delta && window.Delta.deck;
        if (!deck) { if (tries++ < 50) setTimeout(hook, 100); return; }
        let last = -1;
        deck.onChange((index) => {
          requestAnimationFrame(() => {
            const slide = document.querySelector("delta-slide.is-active");
            if (!slide) return;
            const shown = slide.querySelectorAll(".is-revealed");
            if (index !== last || !shown.length) { slide.scrollTop = 0; window.scrollTo(0, 0); }
            last = index;
            const el = shown[shown.length - 1];
            if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
          });
        });
      };
      hook();
    }
  },
);
