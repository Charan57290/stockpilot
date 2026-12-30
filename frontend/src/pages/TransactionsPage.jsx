import { useCallback, useEffect, useMemo, useState } from 'react';
import { productsApi, transactionsApi } from '../api/inventoryApi';
import {
  DataTable,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  Pagination,
  Panel,
  SelectField,
  StatusBadge,
} from '../components/ui';

function endOfDay(value) {
  return value ? `${value}T23:59:59.999Z` : undefined;
}

export default function TransactionsPage() {
  const [rows, setRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [page, setPage] = useState(1);
  const [productId, setProductId] = useState('');
  const [type, setType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = useMemo(() => ({
    page,
    limit: 20,
    sortBy: 'transactionDate',
    sortOrder: 'desc',
    productId: appliedFilters.productId,
    type: appliedFilters.type,
    startDate: appliedFilters.startDate,
    endDate: appliedFilters.endDate,
  }), [page, appliedFilters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await transactionsApi.list(query);
      setRows(response.data);
      setPagination(response.pagination);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    productsApi.list({ limit: 100, sortBy: 'name' })
      .then((response) => setProducts(response.data))
      .catch((requestError) => setError(requestError.message));
  }, []);

  return (
    <>
      <PageHeader eyebrow="Audit trail" title="Transactions" description="Review every stock movement with its product, quantity, date, and user." />
      <ErrorBanner message={error} onRetry={load} />
      <Panel className="mb-5" title="Filter history" description="Narrow the movement log by product, type, and date range.">
        <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setAppliedFilters({
            productId,
            type,
            startDate,
            endDate: endOfDay(endDate),
          });
        }}>
          <SelectField label="Product" value={productId} onChange={(event) => setProductId(event.target.value)}>
            <option value="">All products</option>
            {products.map((product) => <option key={product._id} value={product._id}>{product.name} ({product.sku})</option>)}
          </SelectField>
          <SelectField label="Movement type" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All movements</option>
            <option value="in">Stock in</option>
            <option value="out">Stock out</option>
          </SelectField>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">From</span>
            <input className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">Through</span>
            <input className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <button className="min-h-10 self-end rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700" type="submit">Apply filters</button>
        </form>
      </Panel>

      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-panel">
        {loading ? <LoadingState label="Loading transactions..." /> : (
          <>
            <DataTable
              columns={[
                { key: 'transactionDate', label: 'Date', render: (row) => new Date(row.transactionDate).toLocaleString() },
                { key: 'product', label: 'Product', render: (row) => <div><p className="font-semibold text-ink">{row.product?.name || 'Deleted product'}</p><p className="font-mono text-xs text-muted">{row.product?.sku || '-'}</p></div> },
                { key: 'type', label: 'Type', render: (row) => <StatusBadge tone={row.type === 'in' ? 'green' : 'blue'}>{row.type === 'in' ? 'Stock in' : 'Stock out'}</StatusBadge> },
                { key: 'quantity', label: 'Quantity', render: (row) => <span className="font-semibold text-ink">{row.quantity}</span> },
                { key: 'user', label: 'Recorded by', render: (row) => row.user?.name || 'Unknown user' },
                { key: 'notes', label: 'Notes', render: (row) => row.notes || '-' },
              ]}
              rows={rows}
              empty={<EmptyState title="No transactions found" description="Stock movements will appear here once recorded." />}
            />
            {rows.length > 0 && <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />}
          </>
        )}
      </section>
    </>
  );
}
