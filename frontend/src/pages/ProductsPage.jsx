import { useCallback, useEffect, useMemo, useState } from 'react';
import { categoriesApi, productsApi, suppliersApi } from '../api/inventoryApi';
import { useAuth } from '../auth/AuthProvider';
import RoleGate from '../auth/RoleGate';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  FormError,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SelectField,
  StatusBadge,
  TextAreaField,
} from '../components/ui';

const defaultPagination = { page: 1, limit: 20, total: 0, pages: 0 };
const formatNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

export default function ProductsPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin';
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(defaultPagination);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [lowStock, setLowStock] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const filters = useMemo(() => ({
    page,
    limit: 20,
    search,
    lowStock: lowStock || undefined,
    sortBy: 'name',
    sortOrder: 'asc',
  }), [page, search, lowStock]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productResponse, categoryResponse, supplierResponse] = await Promise.all([
        productsApi.list(filters),
        categoriesApi.list({ limit: 100, sortBy: 'name' }),
        suppliersApi.list({ limit: 100, sortBy: 'name' }),
      ]);
      setData(productResponse.data);
      setPagination(productResponse.pagination);
      setCategories(categoryResponse.data);
      setSuppliers(supplierResponse.data);
      setCatalogError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load, revision]);

  function openCreate() {
    setEditing(null);
    setShowForm(true);
  }

  async function removeProduct(product) {
    if (!window.confirm(`Delete ${product.name}? Products with stock or history cannot be deleted.`)) return;
    try {
      await productsApi.remove(product._id);
      setRevision((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveProduct(values) {
    if (editing) await productsApi.update(editing._id, values);
    else await productsApi.create(values);
    setShowForm(false);
    setEditing(null);
    setRevision((value) => value + 1);
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Search, review, and maintain your inventory catalog."
        action={<RoleGate roles={['admin']}><Button onClick={openCreate}>Add product</Button></RoleGate>}
      />
      <ErrorBanner message={error || catalogError} onRetry={load} />

      <div className="mb-4 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-panel sm:grid-cols-[minmax(200px,1fr)_180px_auto]">
        <form className="flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(searchInput.trim());
        }}>
          <Field
            label="Search products"
            className="flex-1"
            placeholder="Name, SKU, or description"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <Button type="submit" variant="secondary" className="mt-auto">Search</Button>
        </form>
        <SelectField label="Stock level" value={lowStock} onChange={(event) => {
          setLowStock(event.target.value);
          setPage(1);
        }}>
          <option value="">All stock levels</option>
          <option value="true">Low stock only</option>
          <option value="false">In stock</option>
        </SelectField>
        <div className="flex items-end text-xs text-muted">{pagination.total} products</div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-panel">
        {loading ? <LoadingState label="Loading products..." /> : (
          <>
            <DataTable
              columns={[
                { key: 'name', label: 'Product', render: (product) => (
                  <div>
                    <p className="font-semibold text-ink">{product.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted">{product.sku}</p>
                  </div>
                ) },
                { key: 'category', label: 'Category', render: (product) => product.category?.name || '-' },
                { key: 'supplier', label: 'Supplier', render: (product) => product.supplier?.name || '-' },
                { key: 'price', label: 'Price', render: (product) => formatNumber.format(product.price) },
                { key: 'quantity', label: 'Quantity', render: (product) => (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">{product.quantity}</span>
                    {product.isLowStock && <StatusBadge tone="amber">Low</StatusBadge>}
                  </div>
                ) },
                { key: 'actions', label: 'Actions', render: (product) => (
                  <RoleGate roles={['admin']} fallback={<span className="text-xs text-muted">Read only</span>}>
                    <div className="flex gap-2">
                      <Button variant="ghost" className="min-h-8 px-2 text-xs" onClick={() => {
                        setEditing(product);
                        setShowForm(true);
                      }}>Edit</Button>
                      <Button variant="ghost" className="min-h-8 px-2 text-xs text-rose-600" onClick={() => removeProduct(product)}>Delete</Button>
                    </div>
                  </RoleGate>
                ) },
              ]}
              rows={data}
              empty={<EmptyState title={search || lowStock ? 'No matching products' : 'No products yet'} description={search || lowStock ? 'Try changing your search or stock filter.' : 'Create a product, then record opening stock with a stock-in movement.'} action={canManage && !search && !lowStock ? <Button onClick={openCreate}>Add first product</Button> : null} />}
            />
            {data.length > 0 && <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />}
          </>
        )}
      </section>

      {showForm && (
        <Modal title={editing ? 'Edit product' : 'Add product'} onClose={() => setShowForm(false)}>
          <ProductForm
            product={editing}
            categories={categories}
            suppliers={suppliers}
            onSave={saveProduct}
            onCancel={() => setShowForm(false)}
            onError={setError}
            catalogError={catalogError}
            setCatalogError={setCatalogError}
          />
        </Modal>
      )}
    </>
  );
}

function referenceId(value) {
  return typeof value === 'object' && value !== null ? value._id : value || '';
}

function ProductForm({ product, categories, suppliers, onSave, onCancel, onError, catalogError, setCatalogError }) {
  const [values, setValues] = useState({
    sku: product?.sku || '',
    name: product?.name || '',
    description: product?.description || '',
    category: referenceId(product?.category),
    supplier: referenceId(product?.supplier),
    price: product?.price ?? '',
    lowStockThreshold: product?.lowStockThreshold ?? 10,
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    onError('');
    setFormError('');
    setCatalogError('');
    if (!categories.length) {
      setCatalogError('Create a category before adding a product.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        sku: values.sku.trim(),
        name: values.name.trim(),
        description: values.description.trim(),
        category: values.category,
        supplier: values.supplier || null,
        price: Number(values.price),
        lowStockThreshold: Number(values.lowStockThreshold),
      });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <FormError message={catalogError} />
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="SKU" value={values.sku} onChange={(event) => update('sku', event.target.value)} minLength={1} maxLength={64} required />
        <Field label="Product name" value={values.name} onChange={(event) => update('name', event.target.value)} minLength={2} maxLength={160} required />
      </div>
      <TextAreaField label="Description" value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={2000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Category" value={values.category} onChange={(event) => update('category', event.target.value)} required>
          <option value="">Select a category</option>
          {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
        </SelectField>
        <SelectField label="Supplier (optional)" value={values.supplier} onChange={(event) => update('supplier', event.target.value)}>
          <option value="">No supplier</option>
          {suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}
        </SelectField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Unit price" type="number" min="0" step="0.01" value={values.price} onChange={(event) => update('price', event.target.value)} required />
        <Field label="Low-stock threshold" type="number" min="0" max="1000000000" step="1" value={values.lowStockThreshold} onChange={(event) => update('lowStockThreshold', event.target.value)} required />
      </div>
      <p className="text-xs text-muted">Quantity is maintained through stock-in and stock-out records.</p>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : product ? 'Save changes' : 'Create product'}</Button>
      </div>
    </form>
  );
}
