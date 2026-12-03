class SunmiP3 extends HTMLElement {
  connectedCallback() {
    const glass = this.querySelector('.p3-glass');
    const fit = () => this.style.setProperty('--p3-scale', glass.getBoundingClientRect().width / 360);
    fit();
    this.observer = new ResizeObserver(fit);
    this.observer.observe(glass);
  }
  disconnectedCallback() { this.observer?.disconnect(); }
}
customElements.define('sunmi-p3', SunmiP3);
