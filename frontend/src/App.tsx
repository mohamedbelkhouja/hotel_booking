import { useEffect, useState, type FormEvent } from "react";
import { Button, Spinner } from "@chakra-ui/react";
import {
  BedDouble,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  Menu,
  Search,
  Sparkles,
  Star,
  Tag,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { api, clearSession, getStoredUser, hotelApi, saveSession } from "./api";
import type { Notice, Page, Role, TokenResponse, User } from "./types";
import { formatDate, formatMoney, StatusBadge } from "./ui";
import {
  BillingPage,
  BookingPage,
  ClientsPage,
  type InitialBookingSearch,
  OverviewPage,
  ProfilePage,
  ReservationsPage,
  TeamPage,
  WaitlistPage,
} from "./pages";

const pageLabels: Record<Page, string> = {
  overview: "Explorer",
  booking: "Chambres & Suites",
  reservations: "Mes séjours",
  waitlist: "Liste d’attente",
  billing: "Facturation",
  clients: "Clients",
  team: "Équipe & accès",
  profile: "Mon compte",
};

const roleLabels: Record<Role, string> = {
  CLIENT: "Client",
  RECEPTIONNISTE: "Réception",
  ADMIN: "Administrateur",
};

function isStaff(role?: Role | null): boolean {
  return role === "ADMIN" || role === "RECEPTIONNISTE";
}

function localDate(offset = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function BrandEmblem() {
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="6" transform="rotate(45 18 18)" stroke="#C88A2E" strokeWidth="1.4" />
      <rect x="7" y="7" width="22" height="22" rx="4" stroke="#C88A2E" strokeWidth="1.2" opacity="0.7" />
      <circle cx="18" cy="18" r="4.5" stroke="#D99B38" strokeWidth="1.4" />
      <path d="M18 9V13.5M18 22.5V27M9 18H13.5M22.5 18H27" stroke="#C88A2E" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function AuthModal({
  open,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (result: TokenResponse) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const result =
        mode === "login"
          ? await hotelApi.login(
              String(form.get("username") ?? "").trim(),
              String(form.get("password") ?? ""),
            )
          : await hotelApi.register({
              firstName: String(form.get("firstName") ?? "").trim(),
              lastName: String(form.get("lastName") ?? "").trim(),
              email: String(form.get("email") ?? "").trim(),
              phone: String(form.get("phone") ?? "").trim(),
              password: String(form.get("password") ?? ""),
            });
      onAuthenticated(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connexion impossible.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-modal-backdrop" role="dialog" aria-modal="true" aria-label="Espace membre">
      <div className="auth-modal">
        <button type="button" className="auth-modal-close" onClick={onClose} aria-label="Fermer">
          <X size={18} />
        </button>
        <div className="auth-modal-visual">
          <img src="/images/hero-resort.jpg" alt="Lumière Resort" />
          <div className="auth-modal-visual-overlay">
            <div className="auth-modal-brand">
              <BrandEmblem />
              <div>
                <strong>LUMIÈRE</strong>
                <small>HÔTELS & RÉSIDENCES</small>
              </div>
            </div>
            <div className="auth-modal-copy">
              <span className="eyebrow">PRIVILÈGES MEMBRES</span>
              <h3>Retrouvez vos séjours et tarifs directs.</h3>
              <p>Accédez à vos réservations, factures et offres prioritaires en un instant.</p>
            </div>
          </div>
        </div>
        <div className="auth-modal-panel">
          <span className="eyebrow">ESPACE PERSONNEL</span>
          <h2>{mode === "login" ? "Bienvenue chez Lumière" : "Créer votre compte"}</h2>
          <p className="muted">
            {mode === "login"
              ? "Connectez-vous pour gérer vos réservations ou accéder au pilotage."
              : "Inscrivez-vous pour réserver au meilleur tarif garanti."}
          </p>
          <div className="auth-tabs" role="tablist" aria-label="Accès au compte">
            <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>
              Connexion
            </button>
            <button type="button" className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); }}>
              Inscription
            </button>
          </div>
          <form onSubmit={submit} className="form-stack">
            {mode === "register" && (
              <div className="form-two-col">
                <label className="field"><span>Prénom</span><input name="firstName" autoComplete="given-name" required maxLength={80} /></label>
                <label className="field"><span>Nom</span><input name="lastName" autoComplete="family-name" required maxLength={80} /></label>
              </div>
            )}
            {mode === "register" && (
              <>
                <label className="field"><span>Adresse e-mail</span><input name="email" type="email" autoComplete="email" required /></label>
                <label className="field"><span>Téléphone <small>(facultatif)</small></span><input name="phone" type="tel" autoComplete="tel" /></label>
              </>
            )}
            {mode === "login" && (
              <label className="field">
                <span>Identifiant ou e-mail</span>
                <input name="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
              </label>
            )}
            <label className="field">
              <span>Mot de passe</span>
              <input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "register" ? 8 : undefined} />
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <Button type="submit" className="primary-button auth-submit" disabled={loading}>
              {loading ? <><Spinner size="sm" /> Patientez…</> : mode === "login" ? "Se connecter" : "Créer mon compte"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

const collections = [
  {
    id: "SUITE",
    badge: "BESTSELLER",
    badgeTone: "teal",
    image: "/images/collection-coastal.jpg",
    title: "Suites & Vue Mer",
    price: "À partir de 280 TND/nuit",
    rating: "4.9",
  },
  {
    id: "DOUBLE",
    badge: "EXCLUSIF",
    badgeTone: "amber",
    image: "/images/collection-boutique.jpg",
    title: "Boutique & Charme",
    price: "À partir de 160 TND/nuit",
    rating: "4.8",
  },
  {
    id: "SIMPLE",
    badge: "TENDANCE",
    badgeTone: "coral",
    image: "/images/collection-spa.jpg",
    title: "Bien-être & Calme",
    price: "À partir de 110 TND/nuit",
    rating: "4.9",
  },
] as const;

function StorefrontHome({
  user,
  onSearchRooms,
  onOpenPage,
  onOpenAuth,
}: {
  user: User | null;
  onSearchRooms: (search: InitialBookingSearch) => void;
  onOpenPage: (page: Page) => void;
  onOpenAuth: () => void;
}) {
  const [checkIn, setCheckIn] = useState(localDate(1));
  const [checkOut, setCheckOut] = useState(localDate(3));
  const [type, setType] = useState("");
  const [guests, setGuests] = useState("2");
  const [clientId, setClientId] = useState("");
  const [reservations, setReservations] = useState<Awaited<ReturnType<typeof hotelApi.clientReservations>>>([]);
  const [loadingStays, setLoadingStays] = useState(false);

  useEffect(() => {
    if (!user?.clientId) {
      setReservations([]);
      return;
    }
    setLoadingStays(true);
    hotelApi.clientReservations(user.clientId)
      .then(setReservations)
      .catch(() => setReservations([]))
      .finally(() => setLoadingStays(false));
  }, [user?.clientId]);

  function handleHeroSubmit(event: FormEvent) {
    event.preventDefault();
    onSearchRooms({
      checkIn,
      checkOut,
      type,
      minCapacity: guests,
      clientId: clientId.trim(),
      autoSearch: true,
      nonce: Date.now(),
    });
  }

  const upcoming = reservations.filter((item) => item.status !== "ANNULEE").slice(0, 3);

  return (
    <div className="storefront">
      <section className="hero-section">
        <div className="hero-banner">
          <img className="hero-bg-image" src="/images/hero-resort.jpg" alt="Lumière — Villa & piscine à débordement au crépuscule" />
          <div className="hero-gradient" />
          <div className="hero-inner">
            <div className="hero-copy">
              <h1>
                Où le Luxe Rencontre<br />
                L’Inoubliable
              </h1>
              <p>
                Hôtels d’exception, suites vue mer et retraites de charme pensés pour les voyageurs exigeants.
              </p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="hero-btn-primary"
                  onClick={() =>
                    onSearchRooms({
                      checkIn,
                      checkOut,
                      type: "",
                      minCapacity: guests,
                      autoSearch: true,
                      nonce: Date.now(),
                    })
                  }
                >
                  Explorer nos chambres
                </button>
                <button
                  type="button"
                  className="hero-btn-secondary"
                  onClick={() => (user ? onOpenPage("reservations") : onOpenAuth())}
                >
                  {user ? "Mes séjours" : "Espace membre"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <form className="hero-search-card" onSubmit={handleHeroSubmit}>
          <label className="hero-search-field">
            <span className="hero-field-label">Collection / Type</span>
            <div className="hero-field-control">
              <BedDouble size={16} className="field-icon-teal" />
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Toutes les chambres & suites</option>
                <option value="SUITE">Suite Signature</option>
                <option value="DOUBLE">Chambre Double</option>
                <option value="SIMPLE">Chambre Simple</option>
              </select>
            </div>
          </label>

          <div className="hero-search-divider" />

          <div className="hero-search-field">
            <span className="hero-field-label">Arrivée — Départ</span>
            <div className="hero-field-control hero-dates-pair">
              <CalendarDays size={16} className="field-icon-navy" />
              <input type="date" value={checkIn} min={localDate()} onChange={(e) => setCheckIn(e.target.value)} required aria-label="Date d’arrivée" />
              <span className="date-sep">→</span>
              <input type="date" value={checkOut} min={checkIn || localDate(1)} onChange={(e) => setCheckOut(e.target.value)} required aria-label="Date de départ" />
            </div>
          </div>

          <div className="hero-search-divider" />

          <label className="hero-search-field hero-guests-field">
            <span className="hero-field-label">Voyageurs</span>
            <div className="hero-field-control">
              <Users size={16} className="field-icon-navy" />
              <input type="number" min={1} max={12} value={guests} onChange={(e) => setGuests(e.target.value)} required />
              <span className="guests-unit">pers.</span>
            </div>
          </label>

          <div className="hero-search-divider" />

          <label className="hero-search-field">
            <span className="hero-field-label">{user && !user.clientId ? "ID Client (optionnel)" : "Avantage Direct"}</span>
            <div className="hero-field-control">
              <Tag size={15} className="field-icon-amber" />
              {user && !user.clientId ? (
                <input
                  type="text"
                  placeholder="UUID client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                />
              ) : (
                <span className="promo-static">Tarif privilège inclus</span>
              )}
            </div>
          </label>

          <button type="submit" className="hero-search-submit">
            <Search size={15} /> RECHERCHER
          </button>
        </form>
      </section>

      <section className="collections-section">
        <div className="collections-header">
          <div>
            <h2>Collections Choisies avec Soin</h2>
            <p>Des escapades raffinées adaptées à votre style de voyage.</p>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() =>
              onSearchRooms({
                checkIn,
                checkOut,
                type: "",
                minCapacity: guests,
                autoSearch: true,
                nonce: Date.now(),
              })
            }
          >
            Voir toutes les disponibilités <span>→</span>
          </button>
        </div>

        <div className="collections-grid">
          {collections.map((item) => (
            <button
              key={item.id}
              type="button"
              className="collection-card"
              onClick={() =>
                onSearchRooms({
                  checkIn,
                  checkOut,
                  type: item.id,
                  minCapacity: guests,
                  autoSearch: true,
                  nonce: Date.now(),
                })
              }
            >
              <div className="collection-media">
                <img src={item.image} alt={item.title} loading="lazy" />
                <span className={`collection-pill pill-${item.badgeTone}`}>{item.badge}</span>
              </div>
              <div className="collection-body">
                <h3>{item.title}</h3>
                <div className="collection-meta">
                  <span>{item.price}</span>
                  <span className="collection-rating">
                    {item.rating} <Star size={13} fill="#E59819" stroke="#E59819" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {user?.clientId && (
        <section className="client-stays-strip">
          <div className="collections-header">
            <div>
              <h2>Vos Prochains Séjours</h2>
              <p>Retrouvez vos réservations confirmées ou en attente.</p>
            </div>
            <button type="button" className="text-button" onClick={() => onOpenPage("reservations")}>
              Gérer mes séjours <span>→</span>
            </button>
          </div>
          {loadingStays ? (
            <div className="inline-loading"><Spinner size="sm" /> Chargement de vos séjours…</div>
          ) : upcoming.length === 0 ? (
            <div className="empty-card compact-stays-empty">
              <span className="empty-icon"><CalendarCheck size={20} /></span>
              <strong>Aucun séjour prévu pour le moment</strong>
              <span>Explorez nos collections ci-dessus pour réserver votre prochaine escapade.</span>
            </div>
          ) : (
            <div className="reservation-grid">
              {upcoming.map((item) => (
                <div key={item.id} className="stay-card">
                  <div className="stay-card-top">
                    <span className="stay-icon"><BedDouble size={18} /></span>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="stay-room">Chambre {item.roomId}</div>
                  <div className="stay-dates">{formatDate(item.checkIn)} <span>→</span> {formatDate(item.checkOut)}</div>
                  <div className="stay-total">{formatMoney(item.totalPrice)}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="privileges-bar" aria-label="Privilèges réservation directe">
        <div className="privileges-title">Privilèges Réservation Directe</div>
        <div className="privileges-items">
          <span><CheckCircle2 size={16} className="priv-teal" /> Meilleur Tarif Garanti</span>
          <span><Sparkles size={16} className="priv-amber" /> Crédit Spa & Petit-déjeuner Offerts</span>
          <span><Clock3 size={16} className="priv-coral" /> Annulation Flexible 24h</span>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [booting, setBooting] = useState(() => Boolean(sessionStorage.getItem("hotelbooking.accessToken")));
  const [page, setPage] = useState<Page>("overview");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [reload, setReload] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingSearch, setPendingSearch] = useState<InitialBookingSearch | undefined>(undefined);

  useEffect(() => {
    let active = true;
    if (!sessionStorage.getItem("hotelbooking.accessToken")) {
      setBooting(false);
      return () => { active = false; };
    }
    api<User>("/api/v1/auth/me")
      .then((current) => { if (active) setUser(current); })
      .catch(() => {
        if (active) {
          clearSession();
          setUser(null);
        }
      })
      .finally(() => { if (active) setBooting(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function authenticated(result: TokenResponse) {
    saveSession(result);
    setUser(result.user);
    setAuthOpen(false);
    setNotice({ message: `Bienvenue, ${result.user.username}.`, tone: "success" });
    if (isStaff(result.user.role) && page === "overview") {
      setReload((v) => v + 1);
    }
  }

  function logout() {
    clearSession();
    setUser(null);
    setPage("overview");
    setNotice({ message: "Vous êtes déconnecté(e).", tone: "success" });
  }

  function navigateTo(target: Page) {
    if (!user && target !== "overview" && target !== "booking") {
      setAuthOpen(true);
      return;
    }
    setPage(target);
    setMobileNav(false);
  }

  function handleSearchFromHero(search: InitialBookingSearch) {
    setPendingSearch(search);
    setPage("booking");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const staff = isStaff(user?.role);

  const navItems: Array<{ page: Page; label: string }> = staff
    ? [
        { page: "overview", label: "Tableau de bord" },
        { page: "booking", label: "Réserver" },
        { page: "reservations", label: "Réservations" },
        { page: "waitlist", label: "Liste d’attente" },
        { page: "billing", label: "Facturation" },
        { page: "clients", label: "Clients" },
        ...(user?.role === "ADMIN" ? [{ page: "team" as const, label: "Équipe" }] : []),
      ]
    : [
        { page: "overview", label: "Destinations & Séjours" },
        { page: "booking", label: "Chambres & Suites" },
        { page: "reservations", label: "Mes séjours" },
        { page: "waitlist", label: "Liste d’attente" },
      ];

  const titles: Record<Page, [string, string]> = {
    overview: [staff ? "Pilotage de l’établissement" : "Explorer", staff ? "Occupation en direct, réservations récentes et santé des services." : ""],
    booking: ["Chambres & Suites Disponibles", "Choisissez vos dates et réservez directement au meilleur tarif garanti."],
    reservations: [staff ? "Toutes les réservations" : "Mes Séjours", "Consultez, confirmez ou modifiez vos réservations enregistrées."],
    waitlist: ["Liste d’Attente Prioritaire", "Suivez vos demandes et répondez aux offres dès qu’une suite se libère."],
    billing: ["Facturation & Circuit SOAP", "État des factures en attente et résilience du service comptable."],
    clients: ["Enregistrer un Client", "Créez une fiche client pour effectuer une réservation à la réception."],
    team: ["Équipe & Contrôle d’Accès", "Gérez les comptes clients, réceptionnistes et administrateurs."],
    profile: ["Mon Compte & Sécurité", "Gérez vos coordonnées personnelles et votre mot de passe."],
  };

  if (booting) {
    return (
      <div className="loading-screen">
        <Spinner size="lg" />
        <span>Préparation de votre espace Lumière…</span>
      </div>
    );
  }

  const isStorefront = page === "overview" && !staff;
  const [title, subtitle] = titles[page];

  return (
    <div className="lumiere-app">
      <header className="lumiere-header">
        <div className="header-inner">
          <button type="button" className="brand-logo" onClick={() => navigateTo("overview")}>
            <BrandEmblem />
            <span>
              <strong>LUMIÈRE</strong>
              <small>HÔTELS & RÉSIDENCES</small>
            </span>
          </button>

          <nav className="top-nav" aria-label="Navigation principale">
            {navItems.map((item) => (
              <button
                key={item.page}
                type="button"
                className={`top-nav-link ${page === item.page ? "active" : ""}`}
                onClick={() => navigateTo(item.page)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <span className="currency-pill role-pill-header">{roleLabels[user.role]}</span>
                <button
                  type="button"
                  className="header-user-btn"
                  onClick={() => navigateTo("profile")}
                  title="Mon compte"
                >
                  <span className="header-avatar">{user.username.slice(0, 1).toUpperCase()}</span>
                  <span className="header-username">{user.username}</span>
                </button>
                <button type="button" className="book-now-btn" onClick={() => navigateTo("booking")}>
                  RÉSERVER
                </button>
                <button type="button" className="icon-logout-btn" onClick={logout} title="Se déconnecter" aria-label="Se déconnecter">
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <>
                <span className="currency-pill">TND</span>
                <button type="button" className="login-link-btn" onClick={() => setAuthOpen(true)}>
                  <LogIn size={15} /> Connexion
                </button>
                <button type="button" className="book-now-btn" onClick={() => navigateTo("booking")}>
                  RÉSERVER
                </button>
              </>
            )}
            <button type="button" className="mobile-menu-btn" onClick={() => setMobileNav((v) => !v)} aria-label="Menu">
              {mobileNav ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileNav && (
          <div className="mobile-drawer">
            {navItems.map((item) => (
              <button
                key={item.page}
                type="button"
                className={`mobile-drawer-link ${page === item.page ? "active" : ""}`}
                onClick={() => navigateTo(item.page)}
              >
                {item.label}
              </button>
            ))}
            {user ? (
              <div className="mobile-drawer-footer">
                <button type="button" className="mobile-drawer-link" onClick={() => navigateTo("profile")}>
                  <UserRound size={15} /> Mon compte ({user.username})
                </button>
                <button type="button" className="mobile-drawer-link danger" onClick={logout}>
                  <LogOut size={15} /> Se déconnecter
                </button>
              </div>
            ) : (
              <button type="button" className="mobile-drawer-link" onClick={() => { setMobileNav(false); setAuthOpen(true); }}>
                <LogIn size={15} /> Connexion / Inscription
              </button>
            )}
          </div>
        )}
      </header>

      {notice && (
        <div className={`toast ${notice.tone}`} role="status">
          {notice.tone === "success" ? "✓" : "!"} {notice.message}
          <button type="button" onClick={() => setNotice(null)} aria-label="Fermer">×</button>
        </div>
      )}

      <main className={isStorefront ? "storefront-main" : "workspace-main"}>
        {isStorefront ? (
          <StorefrontHome
            user={user}
            onSearchRooms={handleSearchFromHero}
            onOpenPage={navigateTo}
            onOpenAuth={() => setAuthOpen(true)}
          />
        ) : (
          <section className="page-content">
            <div className="page-intro">
              <div>
                <span className="eyebrow">LUMIÈRE · {pageLabels[page].toUpperCase()}</span>
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
              </div>
              <div className="today-label">
                {new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
              </div>
            </div>

            <div key={`${page}-${reload}`} className="page-body">
              {page === "overview" && staff && user && (
                <OverviewPage user={user} notify={setNotice} onChanged={() => setReload((value) => value + 1)} />
              )}
              {page === "booking" && (
                <BookingPage
                  user={user}
                  notify={setNotice}
                  onChanged={() => setReload((value) => value + 1)}
                  initialSearch={pendingSearch}
                  onRequireAuth={() => setAuthOpen(true)}
                />
              )}
              {page === "reservations" && user && (
                <ReservationsPage user={user} notify={setNotice} onChanged={() => setReload((value) => value + 1)} />
              )}
              {page === "waitlist" && user && (
                <WaitlistPage user={user} notify={setNotice} onChanged={() => setReload((value) => value + 1)} />
              )}
              {page === "billing" && user && <BillingPage notify={setNotice} />}
              {page === "clients" && user && <ClientsPage notify={setNotice} />}
              {page === "team" && user && <TeamPage notify={setNotice} />}
              {page === "profile" && user && <ProfilePage user={user} notify={setNotice} />}
            </div>
          </section>
        )}
      </main>

      <footer className="lumiere-footer">
        <div className="footer-inner">
          <span>© {new Date().getFullYear()} Lumière · Maison Hôtelière · Tous droits réservés</span>
          <div className="footer-links">
            <button type="button" onClick={() => navigateTo("booking")}>Chambres & Suites</button>
            <a href="mailto:support@maison-hoteliere.tn">Conciergerie</a>
          </div>
        </div>
      </footer>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={authenticated} />
    </div>
  );
}
