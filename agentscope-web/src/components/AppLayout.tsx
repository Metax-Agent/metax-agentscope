import {
  ArrowUpRight,
  BookOpenText,
  List,
  MagnifyingGlass,
  Monitor,
  ShieldCheck,
  User,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { TEXT } from '../constants/text';
import { cn } from '../utils/cn';

const NAV_ITEMS = [
  {
    to: '/explore',
    label: TEXT.nav.explore,
    Icon: MagnifyingGlass,
    match: (path: string) =>
      path === '/' || path.startsWith('/explore') || path.startsWith('/published'),
  },
  {
    to: '/guide',
    label: TEXT.nav.guide,
    Icon: BookOpenText,
    match: (path: string) => path.startsWith('/guide'),
  },
  {
    to: '/community',
    label: TEXT.nav.community,
    Icon: UsersThree,
    match: (path: string) => path.startsWith('/community') || path.startsWith('/published-share'),
  },
  {
    to: '/workspace',
    label: TEXT.nav.workspace,
    Icon: Monitor,
    match: (path: string) => path.startsWith('/workspace'),
  },
];

export function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const explorer = location.pathname === '/' || location.pathname === '/explore';

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname, location.search]);

  const go = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <div className="app-shell managed-public">
      <a
        className="skip-link"
        href="#page-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('page-content')?.focus();
        }}
      >
        {TEXT.nav.skip}
      </a>

      <header className="mobile-header">
        <button
          type="button"
          aria-label={mobileOpen ? TEXT.nav.closeMenu : TEXT.nav.openMenu}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? (
            <X size={24} aria-hidden="true" />
          ) : (
            <List size={24} aria-hidden="true" />
          )}
        </button>
        <strong>
          {TEXT.app.brand} {TEXT.app.product}
        </strong>
      </header>

      <aside
        className={cn('sidebar', mobileOpen && 'is-open')}
        aria-label={TEXT.nav.aria}
      >
        <button
          type="button"
          className="brand"
          aria-label={`${TEXT.app.title} 首页`}
          onClick={() => go('/explore')}
        >
          <img src="/assets/brand-mark.png" alt="" />
          <span>
            <strong>{TEXT.app.brand}</strong>
            <span>{TEXT.app.product}</span>
          </span>
        </button>
        <div className="sidebar-caption">{TEXT.app.caption}</div>

        <nav>
          {NAV_ITEMS.map(({ to, label, Icon, match }) => {
            const active = match(location.pathname);
            return (
              <NavLink
                key={to}
                to={to}
                className={cn('nav-item', active && 'active')}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={25} aria-hidden="true" />
                {label}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="flow-nav"
            onClick={() => go('/member-login')}
          >
            <User size={18} aria-hidden="true" />
            {TEXT.nav.login}
          </button>
          <button
            type="button"
            className="flow-nav"
            onClick={() => go('/admin')}
          >
            <ShieldCheck size={18} aria-hidden="true" />
            {TEXT.nav.admin}
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label={TEXT.nav.closeMenu}
          onClick={() => setMobileOpen(false)}
        />
      )}

      <main
        id="page-content"
        tabIndex={-1}
        className={cn('main-content', explorer && 'explorer')}
      >
        <Outlet />
        {!location.pathname.startsWith('/admin') && (
          <footer className="site-footer">
            <span>{TEXT.app.footer}</span>
          </footer>
        )}
      </main>
    </div>
  );
}
