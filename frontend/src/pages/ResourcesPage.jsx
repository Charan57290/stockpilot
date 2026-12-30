import { useCallback, useEffect, useState } from 'react';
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
  TextAreaField,
} from '../components/ui';
import { categoriesApi, suppliersApi } from '../api/inventoryApi';

const resourceConfig = {
  categories: {
    title: 'Categories',
    singular: 'category',
    description: 'Group products into clear, searchable categories.',
    api: categoriesApi,
    fields: [
      { name: 'name', label: 'Category name', required: true, minLength: 2, maxLength: 100 },
      { name: 'description', label: 'Description', multiline: true, maxLength: 500 },
    ],
    columns: [
      { key: 'name', label: 'Category' },
      { key: 'description', label: 'Description', render: (row) => row.description || '-' },
      { key: 'createdAt', label: 'Created', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    ],
  },
  suppliers: {
    title: 'Suppliers',
    singular: 'supplier',
    description: 'Keep supplier contact information easy to find.',
    api: suppliersApi,
    fields: [
      { name: 'name', label: 'Supplier name', required: true, minLength: 2, maxLength: 120 },
      { name: 'contactPerson', label: 'Contact person', maxLength: 100 },
      { name: 'email', label: 'Email', type: 'email', maxLength: 254 },
      { name: 'phone', label: 'Phone', maxLength: 40 },
      { name: 'address', label: 'Address', multiline: true, maxLength: 500 },
    ],
    columns: [
      { key: 'name', label: 'Supplier' },
      { key: 'contactPerson', label: 'Contact', render: (row) => row.contactPerson || '-' },
      { key: 'email', label: 'Email', render: (row) => row.email || '-' },
      { key: 'phone', label: 'Phone', render: (row) => row.phone || '-' },
    ],
  },
};

export default function ResourcesPage({ kind }) {
  const config = resourceConfig[kind];
  const { user } = useAuth();
  const canManage = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await config.api.list({
        page,
        limit: 20,
        search,
        sortBy: 'name',
        sortOrder: 'asc',
      });
      setRows(response.data);
      setPagination(response.pagination);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [config.api, page, search]);

  useEffect(() => { load(); }, [load, revision]);

  async function save(values) {
    if (editing) await config.api.update(editing._id, values);
    else await config.api.create(values);
    setModalOpen(false);
    setEditing(null);
    setRevision((value) => value + 1);
  }

  async function remove(row) {
    if (!window.confirm(`Delete ${row.name}? It may be referenced by inventory records.`)) return;
    try {
      await config.api.remove(row._id);
      setRevision((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title={config.title}
        description={config.description}
        action={<RoleGate roles={['admin']}><Button onClick={() => {
          setEditing(null);
          setModalOpen(true);
        }}>Add {kind === 'categories' ? 'category' : 'supplier'}</Button></RoleGate>}
      />
      <ErrorBanner message={error} onRetry={load} />
      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-panel">
        <form className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row" onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(searchInput.trim());
        }}>
          <Field
            label={`Search ${kind}`}
            className="flex-1"
            placeholder={kind === 'categories' ? 'Name or description' : 'Name, contact, or email'}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <Button type="submit" variant="secondary" className="mt-auto">Search</Button>
          <span className="self-end pb-2 text-xs text-muted">{pagination.total} total</span>
        </form>

        {loading ? <LoadingState label={`Loading ${kind}...`} /> : (
          <>
            <DataTable
              columns={[
                ...config.columns,
                { key: 'actions', label: 'Actions', render: (row) => (
                  <RoleGate roles={['admin']} fallback={<span className="text-xs text-muted">Read only</span>}>
                    <div className="flex gap-1">
                      <Button variant="ghost" className="min-h-8 px-2 text-xs" onClick={() => {
                        setEditing(row);
                        setModalOpen(true);
                      }}>Edit</Button>
                      <Button variant="ghost" className="min-h-8 px-2 text-xs text-rose-600" onClick={() => remove(row)}>Delete</Button>
                    </div>
                  </RoleGate>
                ) },
              ]}
              rows={rows}
              empty={<EmptyState title={search ? `No matching ${kind}` : `No ${kind} yet`} description={search ? 'Try a different search term.' : `Create your first ${kind === 'categories' ? 'category' : 'supplier'} to organize inventory.`} />}
            />
            {rows.length > 0 && <Pagination page={pagination.page} pages={pagination.pages} total={pagination.total} onPageChange={setPage} />}
          </>
        )}
      </section>

      {modalOpen && (
        <ResourceFormModal
          config={config}
          initial={editing}
          onClose={() => setModalOpen(false)}
          onSave={save}
        />
      )}
    </>
  );
}

function ResourceFormModal({ config, initial, onClose, onSave }) {
  const initialValues = Object.fromEntries(
    config.fields.map((field) => [field.name, initial?.[field.name] || '']),
  );
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = Object.fromEntries(
        Object.entries(values).map(([key, value]) => [key, value.trim()]),
      );
      await onSave(payload);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`${initial ? 'Edit' : 'Add'} ${config.singular}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        {config.fields.map((field) => field.multiline ? (
          <TextAreaField
            key={field.name}
            label={field.label}
            maxLength={field.maxLength}
            value={values[field.name]}
            onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
          />
        ) : (
          <Field
            key={field.name}
            label={field.label}
            type={field.type || 'text'}
            minLength={field.minLength}
            maxLength={field.maxLength}
            required={field.required}
            value={values[field.name]}
            onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
          />
        ))}
        <FormError message={error} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving...' : initial ? 'Save changes' : 'Create'}</Button>
        </div>
      </form>
    </Modal>
  );
}
