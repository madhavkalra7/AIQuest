import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import WaitlistPage from './pages/WaitlistPage';
import AboutPage from './pages/AboutPage';
import FaqPage from './pages/FaqPage';

export default function App() {
  const location = useLocation();

  return (
    <div className="dark min-h-screen">
      {/* Website background image only (blurred subtly to make content pop) */}
      <div
        className="fixed inset-0 -z-20 bg-cover bg-center scale-[1.01] filter blur-[2px]"
        style={{ backgroundImage: 'url(/background.png)' }}
      />

      <SiteHeader />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Routes location={location}>
            <Route path="/" element={<WaitlistPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="*" element={<WaitlistPage />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
      <SiteFooter />
    </div>
  );
}
