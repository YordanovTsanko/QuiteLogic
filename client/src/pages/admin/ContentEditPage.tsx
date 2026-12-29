import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Save } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { FieldControl } from '@/components/admin/FieldControl';
import {
  getPath,
  RESOURCES,
  setPath,
  toFormValues,
  toPayload,
  type FieldDef,
  type ResourceConfig,
} from '@/components/admin/resources';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/misc';
import { PageSpinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { AdminPageHeader } from '@/layouts/AdminLayout';
import { adminApi } from '@/services/admin';
import { ApiError } from '@/services/api';
import { cn } from '@/utils/cn';

type Doc = Record<string, unknown>;

export default function ContentEditPage() {
  const { resource = '', id = 'new' } = useParams();
  const cfg = RESOURCES[resource];
  const isNew = id === 'new';
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'content', resource, 'one', id],
    queryFn: () => adminApi.get<Doc>(resource, id),
    enabled: Boolean(cfg) && !isNew,
  });

  if (!cfg) return <Navigate to="/admin" replace />;
  if (!isNew && isLoading) return <PageSpinner />;
  if (!isNew && (error || !data))
    return (
      <ErrorState
        message={error instanceof ApiError ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  return <Editor cfg={cfg} resource={resource} id={id} data={isNew ? undefined : data} />;
}

function Editor({
  cfg,
  resource,
  id,
  data,
}: {
  cfg: ResourceConfig;
  resource: string;
  id: string;
  data?: Doc;
}) {
  const isNew = id === 'new';
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState<Doc>(() => toFormValues(cfg, data));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);

  // Предупреждение при напускане с незапазени промени.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const save = useMutation({
    mutationFn: (payload: Doc) =>
      isNew
        ? adminApi.create<Doc & { _id: string }>(resource, payload)
        : adminApi.update<Doc & { _id: string }>(resource, id, payload),
    onSuccess: (doc) => {
      setDirty(false);
      setErrors({});
      toast.success(isNew ? 'Записът е създаден' : 'Промените са запазени');
      void qc.invalidateQueries({ queryKey: ['admin', 'content', resource] });
      void qc.invalidateQueries({
        queryKey: [resource === 'faq' ? 'faq' : resource === 'blog' ? 'blog' : resource],
      });
      void qc.invalidateQueries({ queryKey: ['categories'] });
      void qc.invalidateQueries({ queryKey: ['seo'] });
      qc.setQueryData(['admin', 'content', resource, 'one', doc._id], doc);
      if (isNew) navigate(`/admin/${resource}/${doc._id}`, { replace: true });
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) setErrors(e.fields);
      toast.error('Записът не е запазен', e instanceof ApiError ? e.message : undefined);
    },
  });

  const groups = useMemo(() => {
    const map = new Map<string, FieldDef[]>();
    for (const f of cfg.fields) {
      const g = f.group ?? 'Основни';
      map.set(g, [...(map.get(g) ?? []), f]);
    }
    return [...map.entries()];
  }, [cfg]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const local: Record<string, string> = {};
    for (const f of cfg.fields) {
      const v = getPath(values, f.name);
      if (f.required && (v === undefined || v === null || String(v).trim() === ''))
        local[f.name] = 'Задължително поле.';
    }
    if (Object.keys(local).length) {
      setErrors(local);
      toast.error('Попълнете задължителните полета');
      document
        .querySelector('[aria-invalid="true"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    save.mutate(toPayload(cfg, values));
  };

  const publicUrl = !isNew && data ? cfg.publicUrl?.(data) : undefined;

  return (
    <form onSubmit={onSubmit} noValidate>
      <Link
        to={`/admin/${resource}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-fg-muted hover:text-fg"
      >
        <ArrowLeft className="size-4" aria-hidden /> {cfg.title}
      </Link>
      <AdminPageHeader
        title={isNew ? `Нов запис: ${cfg.singular}` : cfg.primary(values) || 'Редакция'}
        actions={
          <>
            {publicUrl && (
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 px-4 text-sm font-bold text-fg-muted hover:text-fg"
              >
                <ExternalLink className="size-4" aria-hidden /> Виж на сайта
              </a>
            )}
            <Button type="submit" size="sm" loading={save.isPending} iconLeft={<Save className="size-4" />}>
              Запази
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        {groups.map(([group, fields]) => (
          <fieldset key={group} className="rounded-2xl border border-white/[0.07] bg-ink-800/60 p-5 sm:p-6">
            <legend className="px-2 text-sm font-extrabold tracking-wider text-fg-dim uppercase">
              {group}
            </legend>
            <div className="grid gap-5 md:grid-cols-2">
              {fields.map((f) => (
                <div key={f.name} className={cn(f.full && 'md:col-span-2', f.besideField && 'md:pt-7')}>
                  <FieldControl
                    field={f}
                    value={getPath(values, f.name)}
                    sourceValue={f.source ? String(getPath(values, f.source) ?? '') : undefined}
                    error={errors[f.name]}
                    onChange={(v) => {
                      setDirty(true);
                      setValues((prev) => setPath(prev, f.name, v));
                      if (errors[f.name]) setErrors(({ [f.name]: _removed, ...rest }) => rest);
                    }}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex justify-end gap-2 border-t border-white/[0.06] bg-ink-950/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {dirty && <span className="mr-auto self-center text-sm text-warning">Има незапазени промени</span>}
        <Button type="submit" loading={save.isPending} iconLeft={<Save className="size-4" />}>
          Запази
        </Button>
      </div>
    </form>
  );
}
