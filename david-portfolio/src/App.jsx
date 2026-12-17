import { useEffect } from 'react';
import { initMotion, ScrollTrigger } from './motion/engine';
import { reduced, lowTier } from './motion/tokens';
import SiteHeader from './components/SiteHeader';
import Header from './components/Header';
import Marquee from './components/Marquee';
import SelectedWork from './components/SelectedWork';
import About from './components/About';
import Services from './components/Services';
import Faq from './components/Faq';
import MyWork from './components/MyWork';
import Contact from './components/Contact';

function App() {
  // One engine for the whole page: smooth scroll, the data-* hooks and their cleanup.
  // Children's effects (the hero beat, the portrait) run before this one.
  useEffect(() => {
    const motion = initMotion();
    // Uberdesigner: its text motion (src/motion/ud.js) and the eclipse redesign (src/motion/umbra.js), fetched once the page has
    // loaded and gone quiet; reduced motion and low-tier phones get only the footer's still eclipse
    let live = true;
    const go = () => (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(() => {
      if (!live) return;
      if (reduced() || lowTier()) { import('./motion/umbra.js').then((u) => live && u.closing()); return; }
      Promise.all([import('./motion/ud.js'), import('./motion/umbra.js')]).then(([m, u]) => {
        if (!live) return;
        m.titles(); m.light();
        u.heroLamp(); u.statement(); u.tunnel('.services__head', [1, 2, 3, 4, 5, 6].map((n) => `/img/service-0${n}-800.webp`)); u.closing();
        ScrollTrigger.refresh();
      });
    }, { timeout: 1500 });
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
    return () => { live = false; motion.destroy(); };
  }, []);

  return (
    <div className="app">
      <SiteHeader />
      <main>
        <Header />
        <Marquee />
        <SelectedWork />
        <About />
        <Services />
        <MyWork />
        <Faq />
        <Contact />
      </main>
    </div>
  );
}

export default App;
