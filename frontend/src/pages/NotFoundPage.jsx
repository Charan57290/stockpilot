import { Link } from 'react-router-dom';
import { Button } from '../components/ui';

export default function NotFoundPage() {
  return (
    <div className="rounded-3xl border border-line bg-white px-6 py-16 text-center shadow-panel">
      <p className="text-sm font-bold uppercase tracking-widest text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-muted">The page you requested isn’t available.</p>
      <Link className="mt-5 inline-flex" to="/"><Button>Back to overview</Button></Link>
    </div>
  );
}
