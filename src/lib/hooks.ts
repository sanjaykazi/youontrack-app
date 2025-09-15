import React from 'react';

export function useLocalState<T>(key: string, initial: T) {
  const [state, setState] = React.useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  React.useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState] as const;
}

export type WithId<T> = T & { id: string };

export function useLocalList<T>(key: string, initial: WithId<T>[] = []) {
  const [items, setItems] = useLocalState<WithId<T>[]>(key, initial);

  function add(item: T) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setItems(prev => [ { id, ...item } as WithId<T>, ...(prev || []) ]);
  }

  function update(id: string, patch: Partial<T>) {
    setItems(prev => (prev || []).map(it => it.id === id ? { ...it, ...patch } : it));
  }

  function remove(id: string) {
    setItems(prev => (prev || []).filter(it => it.id !== id));
  }

  function clear() {
    setItems([]);
  }

  return { items, add, update, remove, clear, setItems } as const;
}

