import { useEffect, useState } from 'react';
import { Home, LogOut, Mic, Search, Shield, UserCheck } from 'lucide-react';
import { LanguagePicker } from './components/LanguagePicker';
import { Admin } from './pages/Admin';
import { Login, type CitizenAuthUser, type OfficerAuthUser } from './pages/Login';
import { Talk } from './pages/Talk';
import { Track } from './pages/Track';
import { Welcome } from './pages/Welcome';
import { api, type HealthResponse } from './utils/api';
import { UI_STRINGS, type LanguageCode } from './utils/i18n';

type PageRoute = 'welcome' | 'login_citizen' | 'login_officer' | 'talk' | 'track' | 'admin';

const LANG_KEY = 'prajavaani_lang';
const CITIZEN_KEY = 'prajavaani_citizen_user';
const OFFICER_KEY = 'prajavaani_officer_user';

function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function routeFromPath(pathname: string): PageRoute {
  if (pathname.startsWith('/officer') || pathname.startsWith('/login-officer')) return 'login_officer';
  if (pathname.startsWith('/login')) return 'login_citizen';
  if (pathname.startsWith('/talk')) return 'talk';
  if (pathname.startsWith('/track')) return 'track';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'welcome';
}

function pathForRoute(route: PageRoute): string {
  if (route === 'welcome') return '/';
  if (route === 'login_citizen') return '/login';
  if (route === 'login_officer') return '/officer';
  return `/${route}`;
}

export function App() {
  const [route, setRoute] = useState<PageRoute>(() => routeFromPath(window.location.pathname));
  const [language, setLanguage] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'te' || saved === 'hi' || saved === 'en' ? saved : 'en';
  });
  const [citizenUser, setCitizenUser] = useState<CitizenAuthUser | null>(() =>
    loadJson<CitizenAuthUser>(CITIZEN_KEY),
  );
  const [officerUser, setOfficerUser] = useState<OfficerAuthUser | null>(() =>
    loadJson<OfficerAuthUser>(OFFICER_KEY),
  );
  const [autoStartTalk, setAutoStartTalk] = useState(false);
  const [trackId, setTrackId] = useState<string | undefined>(undefined);
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, language);
  }, [language]);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: PageRoute) => {
    const nextPath = pathForRoute(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(next);
  };

  const openCitizenFlow = () => {
    if (citizenUser) {
      setAutoStartTalk(true);
      navigate('talk');
    } else {
      navigate('login_citizen');
    }
  };

  const openOfficerPortal = () => {
    if (officerUser) {
      navigate('admin');
    } else {
      navigate('login_officer');
    }
  };

  const handleCitizenSuccess = (user: CitizenAuthUser) => {
    setCitizenUser(user);
    localStorage.setItem(CITIZEN_KEY, JSON.stringify(user));
    setAutoStartTalk(true);
    navigate('talk');
  };

  const handleOfficerSuccess = (user: OfficerAuthUser) => {
    setOfficerUser(user);
    localStorage.setItem(OFFICER_KEY, JSON.stringify(user));
    navigate('admin');
  };

  const handleLogoutCitizen = () => {
    localStorage.removeItem(CITIZEN_KEY);
    setCitizenUser(null);
    if (route === 'talk') navigate('welcome');
  };

  const handleLogoutOfficer = () => {
    localStorage.removeItem(OFFICER_KEY);
    setOfficerUser(null);
    navigate('welcome');
  };

  const t = UI_STRINGS[language];
  const isOfficerWorkspace = route === 'admin' && Boolean(officerUser);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Separate Officer Workspace Header vs Citizen Header */}
      {isOfficerWorkspace ? (
        <header className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-6 py-3 sticky top-0 z-30">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center">
                <Shield size={18} />
              </span>
              <div>
                <span className="block text-sm font-bold leading-none">PrajaVaani · Officer Console</span>
                <span className="block text-[11px] text-slate-400 mt-0.5">{officerUser?.email}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('welcome')}
                className="min-h-[38px] px-3 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer bg-transparent border-0"
              >
                Citizen Portal
              </button>
              <button
                type="button"
                onClick={handleLogoutOfficer}
                className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>
      ) : (
        <header className="bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 sticky top-0 z-30">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate('welcome')}
              className="flex items-center gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer"
            >
              <span className="w-9 h-9 rounded-xl bg-indigo-700 text-white flex items-center justify-center">
                <Mic size={19} strokeWidth={2.3} />
              </span>
              <span>
                <span className="block text-base font-bold tracking-tight text-slate-900 leading-none">
                  {t.appName}
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-slate-500 mt-0.5">
                  Voice-First Civic Portal
                </span>
              </span>
            </button>

            <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Citizen navigation">
              <button
                type="button"
                onClick={() => navigate('welcome')}
                className={`min-h-[40px] px-3 rounded-lg font-semibold text-sm flex items-center gap-1.5 cursor-pointer transition-colors ${
                  route === 'welcome' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Home size={16} />
                <span className="hidden md:inline">{t.navHome}</span>
              </button>

              <button
                type="button"
                onClick={openCitizenFlow}
                className={`min-h-[40px] px-3 rounded-lg font-semibold text-sm flex items-center gap-1.5 cursor-pointer transition-colors ${
                  route === 'talk' || route === 'login_citizen'
                    ? 'bg-indigo-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Mic size={16} />
                <span>{t.navTalk}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('track')}
                className={`min-h-[40px] px-3 rounded-lg font-semibold text-sm flex items-center gap-1.5 cursor-pointer transition-colors ${
                  route === 'track' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Search size={16} />
                <span>{t.navTrack}</span>
              </button>

              <div className="hidden sm:block pl-1">
                <LanguagePicker language={language} onChange={setLanguage} compact />
              </div>

              <button
                type="button"
                onClick={openOfficerPortal}
                title="Officer Portal Login"
                className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  route === 'login_officer'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <Shield size={14} />
                <span className="hidden sm:inline">Officer Portal</span>
              </button>

              {citizenUser && (
                <button
                  type="button"
                  onClick={handleLogoutCitizen}
                  title={`Signed in: ${citizenUser.name} (${citizenUser.phone}). Click to sign out`}
                  className="min-h-[38px] px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck size={14} />
                  <span className="hidden sm:inline">{citizenUser.name}</span>
                  <LogOut size={13} />
                </button>
              )}
            </nav>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 py-6">
        {route === 'welcome' && (
          <Welcome
            language={language}
            loggedInPhone={citizenUser?.phone || ''}
            loggedInName={citizenUser?.name}
            onLanguageChange={setLanguage}
            onCitizenPortal={openCitizenFlow}
            onGoTrack={() => navigate('track')}
          />
        )}

        {(route === 'login_citizen' || route === 'login_officer') && (
          <Login
            mode={route === 'login_officer' ? 'officer' : 'citizen'}
            language={language}
            initialPhone={citizenUser?.phone || ''}
            initialName={citizenUser?.name || ''}
            initialArea={citizenUser?.area || ''}
            onLanguageChange={setLanguage}
            onBack={() => navigate('welcome')}
            onSwitchMode={(m) => navigate(m === 'officer' ? 'login_officer' : 'login_citizen')}
            onCitizenSuccess={handleCitizenSuccess}
            onOfficerSuccess={handleOfficerSuccess}
          />
        )}

        {route === 'talk' &&
          (!citizenUser ? (
            <Login
              mode="citizen"
              language={language}
              initialPhone=""
              initialName=""
              initialArea=""
              onLanguageChange={setLanguage}
              onBack={() => navigate('welcome')}
              onSwitchMode={(m) => navigate(m === 'officer' ? 'login_officer' : 'login_citizen')}
              onCitizenSuccess={handleCitizenSuccess}
              onOfficerSuccess={handleOfficerSuccess}
            />
          ) : (
            <Talk
              language={language}
              phone={citizenUser.phone}
              citizenName={citizenUser.name}
              defaultArea={citizenUser.area}
              autoStart={autoStartTalk}
              onConsumedAutoStart={() => setAutoStartTalk(false)}
              onLanguageChange={setLanguage}
              onTrackId={(id) => {
                setTrackId(id);
                navigate('track');
              }}
            />
          ))}

        {route === 'track' && (
          <Track language={language} initialId={trackId} citizenPhone={citizenUser?.phone} />
        )}

        {route === 'admin' &&
          (!officerUser ? (
            <Login
              mode="officer"
              language={language}
              initialPhone={citizenUser?.phone || ''}
              initialName={citizenUser?.name || ''}
              initialArea={citizenUser?.area || ''}
              onLanguageChange={setLanguage}
              onBack={() => navigate('welcome')}
              onSwitchMode={(m) => navigate(m === 'officer' ? 'login_officer' : 'login_citizen')}
              onCitizenSuccess={handleCitizenSuccess}
              onOfficerSuccess={handleOfficerSuccess}
            />
          ) : (
            <Admin language={language} officerEmail={officerUser.email} />
          ))}
      </main>

      {/* Quiet Footer with discreet Official Portal link */}
      {!isOfficerWorkspace && (
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-4">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              PrajaVaani · {t.simulatedRoutingNote} · Smart AI:{' '}
              {health?.gemini === 'ready' ? t.smartAiReadyLabel : t.keyNotSetLabel}
            </span>
            <button
              type="button"
              onClick={openOfficerPortal}
              className="text-slate-500 hover:text-slate-900 font-medium underline bg-transparent border-0 cursor-pointer"
            >
              Officer Portal
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}

export default App;
