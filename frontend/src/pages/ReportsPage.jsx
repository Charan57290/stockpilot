import { useCallback, useEffect, useMemo, useState } from 'react';
import { categoriesApi, dashboardApi, suppliersApi } from '../api/inventoryApi';
import {
  DataTable,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  Pagination,
  Panel,
  SelectField,
  StatCard,
  StatusBadge,
} from '../components/ui';

const formatNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

export default function ReportsPage() {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ totalProducts: 0, totalUnits: 0, inventoryValue: 0, lowStockCount: 0 });
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ category: '', supplier: '', lowStock: '' });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = useMemo(() => ({
    ...appliedFilters,
    page,
    limit: 20,
    sortBy: 'name',
    sortOrder: 'asc',
  }), [appliedFilters, page]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [report, categoryResponse, supplierResponse] = await Promise.all([
        dashboardApi.inventoryReport(query),
        categoriesApi.list({ limit: 100 }),
        suppliersApi.list({ limit: 100 }),
      ]);
      setRows(report.data.data);
      setPagination(report.data.pagination);
      setSummary(report.summary);
      setCategories(categoryResponse.data);
      setSuppliers(supplierResponse.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader eyebrow="Reporting" title="Inventory report" description="Review stock quantity and value across your catalog." />
      <ErrorBanner message={error} onRetry={load} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={formatNumber.format(summary.totalProducts)} />
        <StatCard label="Units in stock" value={formatNumber.format(summary.totalUnits)} tone="green" />
        <StatCard label="Inventory value" value={formatNumber.format(summary.inventoryValue)} />
        <StatCard label="Low-stock products" value={formatNumber.format(summary.lowStockCount)} tone={summary.lowStockCount ? 'amber' : 'green'} />
      </div>

      <Panel className="mb-5" title="Report filters">
        <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]" onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setAppliedFilters(filters);
        }}>
          <SelectField label="Category" value={filters.category} onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
          </SelectField>
          <SelectField label="Supplier" value={filters.supplier} onChange={(event) => setFilters((current) => ({ ...current, supplier: event.target.value }))}>
            <option value="">All suppliers</option>
            {suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
          </SelectField>
          <SelectField label="Stock level" value={filters.lowStock} onChange={(event) => setFilters((current) => ({ ...current, lowStock: event.target.value }))}>
            <option value="">All stock levels</option>
            <option value="true">Low stock</option>
            <option value="false">Above threshold</option>
          </SelectField>
          <button type="submit" className="min-h-10 self-end rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Apply filters</button>
        </form>
      </Panel>

      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-panel">
        {loading ? <LoadingState label="Loading report..." /> : (
          <>
            <DataTable
              columns={[
                { key: 'sku', label: 'SKU', render: (product) => <span className="font-mono text-xs">{product.sku}</span> },
                { key: 'name', label: 'Product', render: (product) => <span className="font-semibold text-ink">{product.name}</span> },
                { key: 'category', label: 'Category', render: (product) => product.category?.name || '-' },
                { key: 'supplier', label: 'Supplier', render: (product) => product.supplier?.name || '-' },
                { key: 'quantity', label: 'Quantity', render: (product) => <span className="font-semibold">{product.quantity}</span> },
                { key: 'price', label: 'Unit price', render: (product) => formatNumber.format(product.price) },
                { key: 'inventoryValue', label: 'Stock value', render: (product) => formatNumber.format(product.price * product.quantity) },
                { key: 'stock', label: 'Status', render: (product) => <StatusBadge tone={product.isLowStock ? 'amber' : 'green'}>{product.isLowStock ? 'Low stock' : 'Healthy'}</StatusBadge> },
              ]}
              rows={rows}
              empty={<EmptyState title="No inventory matches these filters" description="Adjust the filters to see other products." />}
            />
            {rows.length > 0 && <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />}
          </>
        )}
      </section>
    </>
  );
}
