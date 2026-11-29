import { useLocation } from 'react-router-dom';
import { useAuth } from '../components/AuthContext';
import { useExperienceMode } from '../components/ExperienceModeContext';
import { HELP, wa } from './data';
import { WhatsAppIcon } from './WhatsAppIcon';
import './whatsapp.css';

// Children's screens and the learning player stay free of outside links.
const APP_VIEWS = ['/play', '/curriculum', '/lesson-planner', '/admin'];

const messageFor = (pathname) => {
  if (pathname === '/home-course') return wa('Hi! I have a question about the Magical Chess Forest.');
  if (pathname === '/login' || pathname === '/signup') return HELP;
  return wa('Hi! I have a question about The Thinking Academy.');
};

/** The "Need Help?" WhatsApp button that floats over every public page. */
export function WhatsAppFloat() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { mode } = useExperienceMode();
  const parentDashboard = pathname === '/' && user && mode === 'parent';
  if (parentDashboard || APP_VIEWS.some((view) => pathname === view || pathname.startsWith(`${view}/`))) return null;
  return (
    <a className="wa-float" href={messageFor(pathname)} target="_blank" rel="noreferrer" aria-label="Need help? Chat with us on WhatsApp">
      <span className="wa-float-label">Need Help?</span>
      <span className="wa-float-button">
        <i aria-hidden="true" />
        <span><WhatsAppIcon size={32} /></span>
      </span>
    </a>
  );
}
