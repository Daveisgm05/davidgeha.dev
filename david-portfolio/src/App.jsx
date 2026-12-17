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
    // Uberdesigner's text motion (src/motion/ud.js; the glass stays off here: every picture is a developing duotone), fetched once the page has loaded and gone quiet
    let live = true;
    const go = () => (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(() => {
      if (!live || reduced() || lowTier()) return;
      import('./motion/ud.js').then((m) => { if (!live) return; m.titles(); m.light(); ScrollTrigger.refresh(); });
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
