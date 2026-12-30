import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { productsApi, transactionsApi } from '../api/inventoryApi';
import {
  Button,
  EmptyState,
  ErrorBanner,
  Field,
  FormError,
  LoadingState,
  PageHeader,
  Panel,
  SelectField,
  StatusBadge,
  TextAreaField,
} from '../components/ui';

export default function StockMovementPage({ type }) {
  const isStockIn = type === 'in';
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get('productId') || '';
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(initialProductId);
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setError('');
    try {
      const response = await productsApi.list({ limit: 100, sortBy: 'name' });
      let availableProducts = response.data;
      if (initialProductId && !availableProducts.some((product) => product._id === initialProductId)) {
        const selectedProduct = await productsApi.get(initialProductId);
        availableProducts = [selectedProduct.data, ...availableProducts];
      }
      setProducts(availableProducts);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoadingProducts(false);
    }
  }, [initialProductId]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setResult(null);
    try {
      const action = isStockIn ? transactionsApi.stockIn : transactionsApi.stockOut;
      const response = await action({
        productId,
        quantity: Number(quantity),
        notes: notes.trim(),
      });
      setResult(response.data);
      setQuantity('');
      setNotes('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Stock operations"
        title={isStockIn ? 'Record stock in' : 'Record stock out'}
        description={isStockIn
          ? 'Add received inventory and preserve its transaction history.'
          : 'Record inventory leaving stock. Negative quantities are not allowed.'}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(300px,0.7fr)]">
        <Panel title="Movement details" description="The quantity and transaction record are saved atomically.">
          {loadingProducts ? <LoadingState label="Loading products..." /> : products.length ? (
            <form className="space-y-4" onSubmit={submit}>
              <FormError message={error} />
              <SelectField label="Product" value={productId} onChange={(event) => setProductId(event.target.value)} required>
                <option value="">Select a product</option>
                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} ({product.sku}) - {product.quantity} in stock
                  </option>
                ))}
              </SelectField>
              <Field
                label="Quantity"
                type="number"
                min="1"
                max="1000000"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                required
              />
              <TextAreaField label="Notes (optional)" maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a reference or short note" />
              <Button type="submit" disabled={saving}>{saving ? 'Saving movement...' : isStockIn ? 'Record stock in' : 'Record stock out'}</Button>
            </form>
          ) : (
            <>
              <ErrorBanner message={error} onRetry={loadProducts} />
              {!error && <EmptyState title="No products available" description="Create a product before recording stock movements." />}
            </>
          )}
        </Panel>

        <Panel title="Inventory controls" description="StockPilot protects your stock records.">
          <ul className="space-y-3 text-sm leading-6 text-slate-600">
            <li className="flex gap-3"><StatusBadge tone="green">Atomic</StatusBadge><span>Quantity and transaction history are committed together.</span></li>
            <li className="flex gap-3"><StatusBadge tone="blue">Audited</StatusBadge><span>Your account is attached to every movement.</span></li>
            <li className="flex gap-3"><StatusBadge tone="amber">Thresholds</StatusBadge><span>Low-stock alerts use each product's own threshold.</span></li>
          </ul>
          {result && (
            <div role="status" className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="font-semibold text-emerald-800">Stock movement recorded</p>
              <p className="mt-1 text-sm text-emerald-700">{result.product.name}: {result.product.quantity} units now in stock.</p>
              {result.lowStockAlert.active && <p className="mt-2 text-sm font-medium text-amber-800">{result.lowStockAlert.message}</p>}
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
