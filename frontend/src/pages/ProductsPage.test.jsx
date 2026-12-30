import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthProvider';
import { SESSION_STORAGE_KEY } from '../api/client';
import ProductsPage from './ProductsPage';

const mocks = vi.hoisted(() => ({
  productList: vi.fn(),
  productCreate: vi.fn(),
  productUpdate: vi.fn(),
  productRemove: vi.fn(),
  categoryList: vi.fn(),
  supplierList: vi.fn(),
}));

vi.mock('../api/inventoryApi', () => ({
  productsApi: {
    list: mocks.productList,
    create: mocks.productCreate,
    update: mocks.productUpdate,
    remove: mocks.productRemove,
  },
  categoriesApi: { list: mocks.categoryList },
  suppliersApi: { list: mocks.supplierList },
}));

const categoryId = '64b000000000000000000001';
const product = {
  _id: '64b000000000000000000002',
  sku: 'GOG-1',
  name: 'Safety goggles',
  category: { _id: categoryId, name: 'Safety' },
  supplier: null,
  price: 12,
  quantity: 5,
  lowStockThreshold: 2,
  isLowStock: false,
};
const pageResponse = {
  data: [product],
  pagination: { page: 1, limit: 20, total: 1, pages: 1 },
};

function renderProducts(role) {
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
    token: `${role}-token`,
    user: { id: 'user-id', name: 'Taylor', role },
  }));
  return render(
    <MemoryRouter>
      <AuthProvider><ProductsPage /></AuthProvider>
    </MemoryRouter>,
  );
}

describe('ProductsPage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    mocks.productList.mockResolvedValue(pageResponse);
    mocks.productCreate.mockResolvedValue({ data: product });
    mocks.productUpdate.mockResolvedValue({ data: product });
    mocks.productRemove.mockResolvedValue(null);
    mocks.categoryList.mockResolvedValue({ data: [{ _id: categoryId, name: 'Safety' }] });
    mocks.supplierList.mockResolvedValue({ data: [] });
  });

  it('renders catalog actions according to the signed-in role', async () => {
    renderProducts('staff');
    expect(await screen.findByText('GOG-1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add product' })).not.toBeInTheDocument();
    expect(screen.getByText('Read only')).toBeInTheDocument();
  });

  it('allows an admin to create a product through the validated catalog form', async () => {
    const user = userEvent.setup();
    renderProducts('admin');

    await screen.findByText('GOG-1');
    await user.click(screen.getByRole('button', { name: 'Add product' }));
    await user.type(screen.getByLabelText('SKU'), 'NEW-2');
    await user.type(screen.getByLabelText('Product name'), 'Work gloves');
    await user.selectOptions(screen.getByLabelText('Category'), categoryId);
    await user.type(screen.getByLabelText('Unit price'), '8.5');
    await user.clear(screen.getByLabelText('Low-stock threshold'));
    await user.type(screen.getByLabelText('Low-stock threshold'), '4');
    await user.click(screen.getByRole('button', { name: 'Create product' }));

    await waitFor(() => expect(mocks.productCreate).toHaveBeenCalledWith({
      sku: 'NEW-2',
      name: 'Work gloves',
      description: '',
      category: categoryId,
      supplier: null,
      price: 8.5,
      lowStockThreshold: 4,
    }));
    expect(await screen.findByRole('button', { name: 'Add product' })).toBeInTheDocument();
  });

  it('shows an empty state and API errors', async () => {
    mocks.productList.mockResolvedValueOnce({
      data: [],
      pagination: { page: 1, limit: 20, total: 0, pages: 0 },
    });
    const emptyPage = renderProducts('admin');
    expect(await screen.findByText('No products yet')).toBeInTheDocument();
    emptyPage.unmount();

    mocks.productList.mockRejectedValueOnce(new Error('Catalog unavailable'));
    renderProducts('admin');
    expect(await screen.findByRole('alert')).toHaveTextContent('Catalog unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('GOG-1')).toBeInTheDocument();
  });
});
