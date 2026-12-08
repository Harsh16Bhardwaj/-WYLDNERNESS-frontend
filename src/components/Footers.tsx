import { Link } from 'react-router-dom';
import { RidgeMark } from './Illustrations';

const phone = import.meta.env.VITE_SUPPORT_PHONE as string | undefined;
const email = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined;

const columns = [
  {
    title: 'Shop',
    links: [
      { to: '/shop/wear', label: 'Wear' },
      { to: '/shop/carry', label: 'Carry' },
      { to: '/shop/dwell', label: 'Dwell' },
      { to: '/shop?quick=new', label: 'New arrivals' },
    ],
  },
  {
    title: 'Plan',
    links: [
      { to: '/checklist', label: 'Packing list' },
      { to: '/account/orders', label: 'Track an order' },
      { to: '/help', label: 'Help & contact' },
    ],
  },
  {
    title: 'Account',
    links: [
      { to: '/account/profile', label: 'Your profile' },
      { to: '/account/addresses', label: 'Addresses' },
      { to: '/cart', label: 'Your bag' },
    ],
  },
];

// Navigation and the ridge wordmark provide a quiet close to the page.
export function Footer() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-3 gap-6 border-t border-white/15 px-6 py-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-3 lg:col-span-1">
          <Link to="/" className="flex items-center gap-2">
            <RidgeMark className="h-6 w-7" strokeWidth={9} />
            <span className="font-display text-lg font-extrabold tracking-tight">WYLDERNESS</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">
            Gear for wearing, carrying and making camp. Delivered across India, cash on delivery.
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-white/75">
            {phone && <a href={`tel:${phone.replace(/[^+0-9]/g, '')}`}>{phone}</a>}
            {email && <a href={`mailto:${email}`}>Contact us</a>}
          </div>
        </div>
        {columns.map((column, index) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="label-mono mb-4 text-lichen">
              0{index + 1} / {column.title}
            </h2>
            <ul className="space-y-2.5 text-sm text-white/75">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="overflow-hidden px-6">
        <p
          aria-hidden="true"
          className="mx-auto max-w-7xl select-none text-center font-display text-[15vw] font-extrabold leading-[0.8] tracking-tighter text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.22)] xl:text-[12rem]"
        >
          WYLDERNESS
        </p>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-6 py-5 font-mono text-[10px] tracking-[0.12em] text-white/50 uppercase">
        <span>© {new Date().getFullYear()} WYLDERNESS</span>
        <span>Wear / Carry / Dwell</span>
      </div>
    </footer>
  );
}
