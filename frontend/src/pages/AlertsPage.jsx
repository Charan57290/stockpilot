import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { productsApi } from '../api/inventoryApi';
import {
  DataTable,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  Pagination,
  Panel,
  StatusBadge,
} from '../components/ui';

export default function AlertsPage() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 100, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await productsApi.list({
        page: pagination.page,
        limit: 100,
        lowStock: true,
        sortBy: 'quantity',
        sortOrder: 'asc',
      });
      setRows(response.data);
      setPagination(response.pagination);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [pagination.page]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader eyebrow="Attention" title="Low-stock alerts" description="Products at or below the threshold configured on each product." />
      <ErrorBanner message={error} onRetry={load} />
      <Panel title={`${pagination.total} products need attention`} description="Restock products using a stock-in movement to preserve history.">
        {loading ? <LoadingState label="Checking stock levels..." /> : (
          <>
            <DataTable
              columns={[
                { key: 'name', label: 'Product', render: (product) => <div><p className="font-semibold text-ink">{product.name}</p><p className="font-mono text-xs text-muted">{product.sku}</p></div> },
                { key: 'category', label: 'Category', render: (product) => product.category?.name || '-' },
                { key: 'quantity', label: 'Available', render: (product) => <StatusBadge tone="red">{product.quantity}</StatusBadge> },
                { key: 'lowStockThreshold', label: 'Threshold' },
                { key: 'restock', label: 'Action', render: (product) => <Link className="text-sm font-semibold text-brand-700 hover:text-brand-600" to={`/stock-in?productId=${encodeURIComponent(product._id)}`}>Restock</Link> },
              ]}
              rows={rows}
              empty={<EmptyState title="No low-stock items" description="Products at or below their thresholds will appear here." />}
            />
            {rows.length > 0 && <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={(page) => setPagination((current) => ({ ...current, page }))} />}
          </>
        )}
      </Panel>
    </>
  );
}
