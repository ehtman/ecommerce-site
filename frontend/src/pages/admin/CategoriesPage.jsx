/**
 * src/pages/admin/CategoriesPage.jsx – the category tree (two levels) with add/edit/delete.
 *
 * WHAT: A table of all categories (hidden ones too), parents first and each followed by its
 *       children. "Add category" and the pencil open the same form in a Modal.
 * WHY A MODAL? A category has only five fields. Editing in place keeps the admin on the list,
 *       so the result is visible right after saving.
 * RULES (enforced by the server, explained in the UI): only top-level categories can be a
 *       parent (max two levels); a category that still has products or children can't be deleted.
 * WHERE: AdminLayout → THIS (/admin/categories, lazy-loaded)
 */
import { useCallback, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { categorySchema } from '../../utils/validators';
import { applyServerErrors } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import Input, { Checkbox, Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

// `category` = null → create; an object → edit
function CategoryForm({ category, categories, onSaved, onCancel }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name || '',
      description: category?.description || '',
      parent: category?.parent?._id || category?.parent || '', // populated object or plain id
      sortOrder: category?.sortOrder ?? 0, // `??` keeps a real 0 (|| would not)
      isActive: category?.isActive ?? true,
    },
  });
  // Only top-level categories can be parents (two levels max), and never the category itself
  const parents = categories.filter((c) => !c.parent && c._id !== category?._id);

  const onSubmit = async (values) => {
    const body = { ...values, parent: values.parent || null }; // '' → null = "top level"
    try {
      const res = category
        ? await adminApi.updateCategory(category._id, body)
        : await adminApi.createCategory(body);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      applyServerErrors(err, setError); // e.g. "Category name already exists" under Name
      toast.error(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Input label="Name" error={errors.name?.message} {...register('name')} />
      <Textarea
        label="Description"
        rows={3}
        error={errors.description?.message}
        {...register('description')}
      />
      <Select label="Parent category" error={errors.parent?.message} {...register('parent')}>
        <option value="">None (top level)</option>
        {parents.map((c) => (
          <option key={c._id} value={c._id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Input
        label="Sort order"
        type="number"
        min="0"
        error={errors.sortOrder?.message}
        {...register('sortOrder')}
      />
      <Checkbox label="Active" {...register('isActive')} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
}

export default function CategoriesPage() {
  const request = useCallback(() => adminApi.categories(), []);
  const { data, loading, error, reload } = useRequest(request);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, a category = edit
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const rows = data || [];

  const remove = async () => {
    setBusy(true);
    try {
      await adminApi.deleteCategory(deleting._id);
      toast.success('Category deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      // e.g. "Cannot delete: 3 product(s) use this category" – shown a bit longer to be read
      toast.error(err.message, { duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  // Parents first, each followed by its children: the table reads like a tree
  const parentId = (c) => c.parent?._id || c.parent;
  const sorted = rows
    .filter((c) => !c.parent)
    .flatMap((p) => [p, ...rows.filter((c) => parentId(c) === p._id)]);

  return (
    <div>
      <PageHeader title="Categories">
        <Button onClick={() => setEditing({})}>
          <Plus size={16} aria-hidden="true" /> Add category
        </Button>
      </PageHeader>

      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Categories"
        loading={loading}
        rows={sorted}
        emptyText="No categories yet"
        columns={[
          {
            key: 'name',
            label: 'Name',
            render: (c) => (
              <span className={c.parent ? 'pl-6 text-gray-700' : 'font-semibold'}>
                {c.parent ? '— ' : ''}
                {c.name}
              </span>
            ),
          },
          {
            key: 'slug',
            label: 'Slug',
            render: (c) => <span className="text-gray-500">{c.slug}</span>,
          },
          { key: 'productCount', label: 'Products' },
          {
            key: 'isActive',
            label: 'Status',
            render: (c) => (
              <Badge color={c.isActive ? 'green' : 'gray'}>
                {c.isActive ? 'Active' : 'Hidden'}
              </Badge>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (c) => (
              <div className="flex justify-end gap-1">
                <UIButton
                  type="button"
                  onClick={() => setEditing(c)}
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                  aria-label={`Edit ${c.name}`}
                >
                  <Pencil size={16} />
                </UIButton>
                <UIButton
                  type="button"
                  onClick={() => setDeleting(c)}
                  variant="ghost"
                  size="icon"
                  className="text-danger hover:bg-red-50 hover:text-danger"
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 size={16} />
                </UIButton>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?._id ? 'Edit category' : 'Add category'}
      >
        {editing && (
          <CategoryForm
            category={editing._id ? editing : null}
            categories={rows}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete “${deleting?.name}”?`}
        message="Categories that still have products or sub-categories cannot be deleted."
        confirmText="Delete"
      />
    </div>
  );
}
