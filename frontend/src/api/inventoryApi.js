import { request, toQueryString } from './client';

function createResourceApi(resource) {
  return {
    list: (params) => request(`/${resource}${toQueryString(params)}`),
    get: (id) => request(`/${resource}/${encodeURIComponent(id)}`),
    create: (values) => request(`/${resource}`, { method: 'POST', body: values }),
    update: (id, values) => request(`/${resource}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: values,
    }),
    remove: (id) => request(`/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  };
}

export const productsApi = createResourceApi('products');
export const categoriesApi = createResourceApi('categories');
export const suppliersApi = createResourceApi('suppliers');

export const transactionsApi = {
  list: (params) => request(`/transactions${toQueryString(params)}`),
  stockIn: (values) => request('/transactions/stock-in', { method: 'POST', body: values }),
  stockOut: (values) => request('/transactions/stock-out', { method: 'POST', body: values }),
};

export const dashboardApi = {
  stats: () => request('/dashboard/stats'),
  inventoryReport: (params) => request(`/reports/inventory${toQueryString(params)}`),
};
