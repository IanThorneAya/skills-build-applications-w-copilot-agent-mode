import { useEffect, useState, type ReactNode } from 'react';

type Props<T> = {
  title: string;
  description: string;
  load: () => Promise<T[]>;
  emptyText: string;
  renderItem: (item: T, index: number) => ReactNode;
};

type State<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'success'; items: T[] };

export function CapabilityCard<T>({ title, description, load, emptyText, renderItem }: Props<T>) {
  const [state, setState] = useState<State<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });
    load()
      .then((items) => { if (active) setState({ status: 'success', items }); })
      .catch(() => { if (active) setState({ status: 'error', message: `Unable to load ${title.toLowerCase()}. Please try again later.` }); });
    return () => { active = false; };
  }, [load]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {state.status === 'loading' && <p role="status">Loading {title.toLowerCase()}…</p>}
        {state.status === 'error' && <p role="alert" className="text-danger">{state.message}</p>}
        {state.status === 'success' && state.items.length === 0 && <p>{emptyText}</p>}
        {state.status === 'success' && state.items.length > 0 && (
          <ul className="list-group list-group-flush">
            {state.items.map((item, index) => <li className="list-group-item" key={index}>{renderItem(item, index)}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
