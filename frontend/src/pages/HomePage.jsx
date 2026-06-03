import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/* ── Navbar ── */
const HomeNavbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {

    localStorage.clear();

    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
      background: scrolled ? 'rgba(30,58,138,.97)' : 'transparent',
      backdropFilter: scrolled ? 'blur(12px)' : 'none',
      transition: 'all .3s ease',
      boxShadow: scrolled ? '0 2px 20px rgba(0,0,0,.2)' : 'none',
      padding: '0 24px',
    }}>
      <div style={{
        maxWidth: 1200, margin: '0 auto',
        display: 'flex', alignItems: 'center',
        height: 66, gap: 20,
      }}>
        {/* Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: 'rgba(255,255,255,.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid rgba(255,255,255,.25)',
            fontSize: 18, fontWeight: 900, color: '#fff',
          }}>AA</div>
          <div>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>ANIYA ADHAR CENTER</div>
            <div style={{ color: 'rgba(255,255,255,.6)', fontSize: 10, letterSpacing: '.8px', textTransform: 'uppercase' }}>Services Portal</div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 6 }} className="d-none d-lg-flex">
          {['Services','Contact'].map(item => (
            <a key={item} href={`#${item.toLowerCase()}`} style={{
              color: 'rgba(255,255,255,.8)', padding: '6px 14px',
              borderRadius: 8, fontSize: 14, fontWeight: 500,
              transition: 'all .2s', textDecoration: 'none',
            }}
            onMouseOver={e => { e.currentTarget.style.background = 'rgba(255,255,255,.1)'; e.currentTarget.style.color = '#fff'; }}
            onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,.8)'; }}
            >{item}</a>
          ))}
        </div>

        {/* CTA Buttons */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }} className="d-none d-md-flex">
          {user ? (
            <Link to="/dashboard" style={{
              background: 'rgba(255,255,255,.15)', color: '#fff',
              border: '1px solid rgba(255,255,255,.3)',
              padding: '8px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
              textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6,
              transition: 'all .2s',
            }}>
              <i className="bx bx-layout"></i>Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" style={{
                color: 'rgba(255,255,255,.85)', padding: '8px 16px',
                fontSize: 13, fontWeight: 500, textDecoration: 'none',
                border: '1px solid rgba(255,255,255,.25)',
                borderRadius: 8, transition: 'all .2s',
              }}>Login</Link>
              <Link to="/registerprice" style={{
                background: '#3B82F6', color: '#fff',
                padding: '8px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5,
                transition: 'all .2s',
              }}>
                Get Started <i className="bx bx-right-arrow-alt"></i>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu btn */}
        <button
          className="d-lg-none"
          onClick={() => setMenuOpen(!menuOpen)}
          style={{ background: 'none', border: 'none', color: '#fff', fontSize: 24, cursor: 'pointer', marginLeft: 'auto' }}
        >
          <i className={`bx ${menuOpen ? 'bx-x' : 'bx-menu'}`}></i>
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div style={{
          background: '#1e3a8a', padding: '16px 24px 20px',
          borderTop: '1px solid rgba(255,255,255,.1)',
        }}>
          {['Services', 'About', 'Contact'].map(item => (
            <a key={item} href={`#${item.toLowerCase()}`}
              style={{ display: 'block', color: 'rgba(255,255,255,.8)', padding: '10px 0', fontSize: 15, fontWeight: 500, textDecoration: 'none', borderBottom: '1px solid rgba(255,255,255,.08)' }}
              onClick={() => setMenuOpen(false)}
            >{item}</a>
          ))}
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <Link to="/login" style={{
              flex: 1, textAlign: 'center', color: '#fff',
              border: '1px solid rgba(255,255,255,.3)', borderRadius: 8,
              padding: '10px', fontSize: 14, fontWeight: 600, textDecoration: 'none',
            }}>Login</Link>
            <Link to="/registerprice" style={{
              flex: 1, textAlign: 'center', background: '#3B82F6', color: '#fff',
              borderRadius: 8, padding: '10px', fontSize: 14, fontWeight: 600, textDecoration: 'none',
            }}>Register</Link>
          </div>
        </div>
      )}
    </nav>
  );
};

/* ── Service Card ── */
const ServiceItem = ({ icon, title, desc, color, img }) => (
  <div style={{
    background: '#fff', borderRadius: 14, overflow: 'hidden',
    border: '1px solid #e5e7eb', transition: 'all .25s',
    cursor: 'pointer', boxShadow: '0 2px 12px rgba(0,0,0,.05)',
  }}
  onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(30,58,138,.12)'; e.currentTarget.style.borderColor = '#3B82F6'; }}
  onMouseOut={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,.05)'; e.currentTarget.style.borderColor = '#e5e7eb'; }}
  >
    <div style={{
      height: 6, background: color || 'linear-gradient(90deg, #1E3A8A, #3B82F6)',
    }} />
    <div style={{ padding: '20px 18px' }}>
      <div style={{
        width: 44, height: 44, borderRadius: 10,
        background: `${color || '#3B82F6'}18`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 22, marginBottom: 12, color: color || '#3B82F6',
      }}>
        <i className={`bx ${icon}`}></i>
      </div>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 6, lineHeight: 1.4 }}>{title}</h3>
      <p style={{ fontSize: 12.5, color: '#64748b', margin: 0, lineHeight: 1.6 }}>{desc}</p>
    </div>
  </div>
);

/* ── Feature Item ── */
const Feature = ({ icon, title, desc }) => (
  <div style={{ display: 'flex', gap: 16, padding: '18px 0', borderBottom: '1px solid #f1f5f9' }}>
    <div style={{
      width: 46, height: 46, borderRadius: 12, flexShrink: 0,
      background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 20, color: '#fff',
    }}>
      <i className={`bx ${icon}`}></i>
    </div>
    <div>
      <h4 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{title}</h4>
      <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.6 }}>{desc}</p>
    </div>
  </div>
);

/* ══════════════════════════════
   HOMEPAGE MAIN
══════════════════════════════ */
const HomePage = () => {
  const { user } = useAuth();
  const navigate  = useNavigate();

  const services = [
    { icon: 'bx-id-card', title: 'Aadhaar Card Services', desc: 'Instant Aadhaar PDF download, biometric update and OTP-based downloads.', color: '#1E3A8A' },
    { icon: 'bx-credit-card', title: 'PAN Card Services', desc: 'PAN find, PAN to Aadhaar link, manual PDF generation and new PAN apply.', color: '#3B82F6' },
    { icon: 'bx-car', title: 'Driving Licence', desc: 'Instant DL PDF find, new DL application and challan check.', color: '#8b5cf6' },
    { icon: 'bx-vote', title: 'Voter ID Services', desc: 'Original voter PDF, new voter apply, voter mobile number linking.', color: '#f59e0b' },
    { icon: 'bx-food-menu', title: 'Ration Card Services', desc: 'Aadhaar to ration, ration card PDF and ration to Aadhaar linkage.', color: '#22C55E' },
    { icon: 'bx-health', title: 'Ayushman Card', desc: 'Instant Ayushman Bharat PMJAY card generation and PDF download.', color: '#ef4444' },
    { icon: 'bx-car', title: 'RC & Vehicle Check', desc: 'Instant RC PDF find and comprehensive vehicle details check.', color: '#06b6d4' },
    { icon: 'bx-badge-check', title: 'Job Card (MGNREGA)', desc: 'Instant MGNREGA job card find and status verification.', color: '#d946ef' },
  ];

  const features = [
    { icon: 'bx-zap', title: 'Instant Processing', desc: 'Get your documents processed in real-time with our high-speed API integration.' },
    { icon: 'bx-shield-check', title: 'Secure & Verified', desc: 'All data is encrypted and processed through official government APIs securely.' },
    { icon: 'bx-devices', title: 'Works on All Devices', desc: 'Fully responsive portal works seamlessly on phones, tablets and desktops.' },
    { icon: 'bx-support', title: '24/7 WhatsApp Support', desc: 'Dedicated support team available round the clock to help you instantly.' },
    { icon: 'bx-wallet', title: 'Easy Wallet System', desc: 'Add balance to your wallet once and use it for unlimited service requests.' },
    { icon: 'bx-group', title: 'Distributor Network', desc: 'Build your own team of retailers and earn commissions on their transactions.' },
  ];

  const stats = [
    { value: '50,000+', label: 'Documents Processed' },
    { value: '5,000+', label: 'Active Users' },
    { value: '25+', label: 'Government Services' },
    { value: '99.9%', label: 'Uptime Guarantee' },
  ];

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <HomeNavbar />

      {/* ── Hero Section ── */}
      <section style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1E3A8A 45%, #1e40af 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '100px 24px 60px',
        position: 'relative', overflow: 'hidden',
      }}>
        {/* Background decorative circles */}
        <div style={{
          position: 'absolute', top: -100, right: -100,
          width: 500, height: 500, borderRadius: '50%',
          background: 'rgba(59,130,246,.12)', pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: -80, left: -80,
          width: 400, height: 400, borderRadius: '50%',
          background: 'rgba(255,255,255,.04)', pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center', position: 'relative' }}>
     
          <p style={{
            fontSize: 'clamp(15px, 2vw, 19px)', color: 'rgba(255,255,255,.7)',
            maxWidth: 640, margin: '0 auto 36px', lineHeight: 1.7,
          }}>
            Instant access to Aadhaar, PAN, Voter ID, Driving Licence, Ration Card and 20+ more services — all in one powerful portal.
          </p>

          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            {user ? (
              <Link to="/dashboard" style={{
                background: '#3B82F6', color: '#fff',
                padding: '14px 32px', borderRadius: 10, fontSize: 15, fontWeight: 700,
                textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8,
                boxShadow: '0 8px 24px rgba(59,130,246,.4)',
                transition: 'all .2s',
              }}>
                <i className="bx bx-layout"></i>Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/registerprice" style={{
                  background: '#3B82F6', color: '#fff',
                  padding: '14px 32px', borderRadius: 10, fontSize: 15, fontWeight: 700,
                  textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8,
                  boxShadow: '0 8px 24px rgba(59,130,246,.4)',
                }}>
                  Start Free Today <i className="bx bx-right-arrow-alt"></i>
                </Link>
                <Link to="/login" style={{
                  background: 'rgba(255,255,255,.1)', color: '#fff',
                  padding: '14px 28px', borderRadius: 10, fontSize: 15, fontWeight: 600,
                  textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8,
                  border: '1px solid rgba(255,255,255,.2)',
                }}>
                  <i className="bx bx-log-in"></i>Login
                </Link>
              </>
            )}
          </div>

          {/* Stats */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 16, marginTop: 56,
            background: 'rgba(255,255,255,.06)', borderRadius: 16,
            padding: '24px 32px',
            border: '1px solid rgba(255,255,255,.1)',
          }}>
            {stats.map((s) => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 'clamp(22px, 3vw, 32px)', fontWeight: 900, color: '#fff', lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,.5)', marginTop: 4, fontWeight: 500, letterSpacing: '.3px' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Marquee bar ── */}
      <div className="marquee-bar" style={{ overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 40, animation: 'marquee 30s linear infinite', whiteSpace: 'nowrap', width: 'max-content' }}>
          {[...Array(3)].map((_, i) => (
            <span key={i}>
              🏛️ Aadhaar Services &nbsp;|&nbsp; 💳 PAN Card &nbsp;|&nbsp; 🚗 Driving Licence &nbsp;|&nbsp; 🗳️ Voter ID &nbsp;|&nbsp; 🍱 Ration Card &nbsp;|&nbsp; 🏥 Ayushman Card &nbsp;|&nbsp; 🚙 RC Check &nbsp;|&nbsp; 💼 Job Card &nbsp;|&nbsp; 🔗 Mobile Link &nbsp;|&nbsp;
            </span>
          ))}
        </div>
      </div>

      {/* ── Services Section ── */}
      <section id="services" style={{ padding: '72px 24px', background: '#f8fafc' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{
              display: 'inline-block', background: '#dbeafe', color: '#1d4ed8',
              padding: '4px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700,
              letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 12,
            }}>Our Services</div>
            <h2 style={{ fontSize: 'clamp(24px, 4vw, 38px)', fontWeight: 900, color: '#0f172a', marginBottom: 14 }}>
              25+  Services
            </h2>
            <p style={{ fontSize: 15, color: '#64748b', maxWidth: 560, margin: '0 auto' }}>
              All major  document services under one roof — instant, reliable, and affordable.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 18 }}>
            {services.map((s) => <ServiceItem key={s.title} {...s} />)}
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" style={{ padding: '72px 24px', background: '#fff' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
          <div>
            <div style={{
              display: 'inline-block', background: '#dcfce7', color: '#15803d',
              padding: '4px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700,
              letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 14,
            }}>Why Choose Us</div>
            <h2 style={{ fontSize: 'clamp(24px, 3.5vw, 36px)', fontWeight: 900, color: '#0f172a', marginBottom: 16, lineHeight: 1.2 }}>
              Built for Speed,<br />Trusted by Thousands
            </h2>
            <p style={{ fontSize: 15, color: '#64748b', lineHeight: 1.7, marginBottom: 28 }}>
              Our platform is designed for Aadhaar Center operators, CSC agents, and government service providers who need fast, reliable document processing.
            </p>
            <Link to="/registerprice" style={{
              background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)',
              color: '#fff', padding: '12px 28px', borderRadius: 10,
              fontSize: 14, fontWeight: 700, textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: 7,
            }}>
              View Plans & Pricing <i className="bx bx-right-arrow-alt"></i>
            </Link>
          </div>
          <div>
            {features.map((f) => <Feature key={f.title} {...f} />)}
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section style={{
        padding: '72px 24px',
        background: 'linear-gradient(135deg, #1E3A8A 0%, #1e40af 100%)',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(255,255,255,.1)', color: 'rgba(255,255,255,.85)',
            borderRadius: 20, padding: '6px 16px', fontSize: 13, fontWeight: 600, marginBottom: 22,
          }}>
            <i className="bx bx-star"></i>Join 5000+ Active Operators
          </div>
          <h2 style={{ fontSize: 'clamp(26px, 4vw, 42px)', fontWeight: 900, color: '#fff', marginBottom: 16, lineHeight: 1.2 }}>
            Ready to Start Your<br />Digital Service Center?
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,.7)', marginBottom: 32, lineHeight: 1.7 }}>
            Register today and get instant access to all government services. Choose a plan that fits your business and start earning.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/registerprice" style={{
              background: '#22C55E', color: '#fff',
              padding: '14px 32px', borderRadius: 10, fontSize: 15, fontWeight: 700,
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 7,
              boxShadow: '0 8px 24px rgba(34,197,94,.35)',
            }}>
              Register Now <i className="bx bx-right-arrow-alt"></i>
            </Link>
            <a href="https://wa.me/919997090779" target="_blank" rel="noopener noreferrer" style={{
              background: 'rgba(255,255,255,.1)', color: '#fff',
              padding: '14px 28px', borderRadius: 10, fontSize: 15, fontWeight: 600,
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 7,
              border: '1px solid rgba(255,255,255,.2)',
            }}>
              <i className="bx bxl-whatsapp"></i>WhatsApp Us
            </a>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer id="contact" style={{ background: '#0f172a', padding: '48px 24px 24px', color: 'rgba(255,255,255,.6)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 36, marginBottom: 40 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: 'rgba(59,130,246,.2)', border: '1px solid rgba(59,130,246,.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 900, color: '#60a5fa', fontSize: 14,
                }}>AA</div>
                <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>ANIYA ADHAR CENTER</div>
              </div>
              <p style={{ fontSize: 13, lineHeight: 1.7, maxWidth: 240 }}>
                India's trusted government document service portal for Aadhaar Centers and CSC operators.
              </p>
              <a href="https://wa.me/919997090779" target="_blank" rel="noopener" style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: '#22C55E', color: '#fff',
                padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                textDecoration: 'none', marginTop: 14,
              }}>
                <i className="bx bxl-whatsapp"></i>WhatsApp Support
              </a>
            </div>

            <div>
              <h4 style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Services</h4>
              {['Aadhaar Services', 'PAN Card', 'Voter ID', 'Driving Licence', 'Ration Card', 'Ayushman Card'].map(s => (
                <div key={s} style={{ marginBottom: 8 }}>
                  <Link to="/login" style={{ fontSize: 13, color: 'rgba(255,255,255,.5)', textDecoration: 'none', transition: 'color .2s' }}
                    onMouseOver={e => e.target.style.color = '#60a5fa'}
                    onMouseOut={e => e.target.style.color = 'rgba(255,255,255,.5)'}
                  >{s}</Link>
                </div>
              ))}
            </div>

            <div>
              <h4 style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Quick Links</h4>
              {[['Login', '/login'], ['Register', '/registerprice'], ['Dashboard', '/dashboard'], ['Wallet', '/wallet'], ['Profile', '/profile']].map(([label, path]) => (
                <div key={label} style={{ marginBottom: 8 }}>
                  <Link to={path} style={{ fontSize: 13, color: 'rgba(255,255,255,.5)', textDecoration: 'none' }}
                    onMouseOver={e => e.target.style.color = '#60a5fa'}
                    onMouseOut={e => e.target.style.color = 'rgba(255,255,255,.5)'}
                  >{label}</Link>
                </div>
              ))}
            </div>

            <div>
              <h4 style={{ color: '#e2e8f0', fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Contact Us</h4>
              <div style={{ fontSize: 13, lineHeight: 2 }}>
                <div><i className="bx bxl-whatsapp me-2" style={{ color: '#22C55E' }}></i>+91 9997090779</div>
                <div><i className="bx bx-envelope me-2" style={{ color: '#3B82F6' }}></i>support@aaniyapanfind.shop</div>
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.4)', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.5px' }}>We Accept</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {['UPI', 'NEFT', 'IMPS', 'RTGS'].map(m => (
                      <span key={m} style={{
                        background: 'rgba(255,255,255,.08)', color: 'rgba(255,255,255,.6)',
                        padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                        border: '1px solid rgba(255,255,255,.1)',
                      }}>{m}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,.08)', paddingTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 12 }}>
              © {new Date().getFullYear()} Aniya Adhar Center. All rights reserved.
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
              <span>Privacy Policy</span>
              <span>Terms of Service</span>
              <span>Refund Policy</span>
            </div>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-33.33%); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .4; }
        }
      `}</style>
    </div>
  );
};

export default HomePage;
