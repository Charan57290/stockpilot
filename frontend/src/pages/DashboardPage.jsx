import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api/inventoryApi';
import {
  DataTable,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
} from '../components/ui';

const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

export default function DashboardPage() {
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const response = await dashboardApi.stats();
      setState({ loading: false, data: response.data, error: '' });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: error.message }));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader
        eyebrow="Inventory overview"
        title="Good day"
        description="A live snapshot of your stock, value, and recent activity."
        action={<Link className="text-sm font-semibold text-brand-700 hover:text-brand-600" to="/reports/inventory">Open inventory report</Link>}
      />
      <ErrorBanner message={state.error} onRetry={load} />
      {state.loading && !state.data ? (
        <LoadingState label="Loading dashboard..." />
      ) : state.data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Products" value={numberFormat.format(state.data.totalProducts)} detail="Catalog items" />
            <StatCard label="Units in stock" value={numberFormat.format(state.data.totalUnits)} detail="Across all products" tone="green" />
            <StatCard label="Inventory value" value={numberFormat.format(state.data.inventoryValue)} detail="Current stock value" tone="blue" />
            <StatCard label="Low-stock items" value={numberFormat.format(state.data.lowStockCount)} detail="At or below threshold" tone={state.data.lowStockCount ? 'amber' : 'green'} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <Panel
              title="Recent stock activity"
              description="The latest recorded inventory movements."
              action={<Link to="/transactions" className="text-xs font-semibold text-brand-700">View history</Link>}
            >
              <DataTable
                columns={[
                  { key: 'product', label: 'Product', render: (row) => row.product?.name || row.product?.sku || 'Unknown product' },
                  { key: 'type', label: 'Movement', render: (row) => <StatusBadge tone={row.type === 'in' ? 'green' : 'blue'}>{row.type === 'in' ? 'Stock in' : 'Stock out'}</StatusBadge> },
                  { key: 'quantity', label: 'Quantity' },
                  { key: 'transactionDate', label: 'Date', render: (row) => new Date(row.transactionDate).toLocaleDateString() },
                ]}
                rows={state.data.recentTransactions || []}
                empty={<EmptyState title="No stock activity yet" description="Stock movements will appear here once recorded." action={<Link className="text-sm font-semibold text-brand-700" to="/stock-in">Record stock in</Link>} />}
              />
            </Panel>

            <Panel
              title="Needs attention"
              description="Products currently at or below their individual threshold."
              action={<Link to="/alerts" className="text-xs font-semibold text-brand-700">View all</Link>}
            >
              {state.data.lowStockProducts?.length ? (
                <ul className="divide-y divide-line">
                  {state.data.lowStockProducts.map((product) => (
                    <li key={product._id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                        <p className="mt-0.5 text-xs text-muted">{product.sku} · {product.category?.name || 'Uncategorized'}</p>
                      </div>
                      <StatusBadge tone="amber">{product.quantity} / {product.lowStockThreshold}</StatusBadge>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="Stock levels look good" description="There are no products below their thresholds." />
              )}
            </Panel>
          </div>
        </div>
      ) : null}
    </>
  );
}
