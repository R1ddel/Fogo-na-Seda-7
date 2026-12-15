"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { departments } from "@/data/products";
import { GestaoShell, Icons, money } from "../_ui";

type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  department: string;
  filter: string;
  active: boolean;
  image?: string;
};

function nicheIcon(filter: string) {
  const f = filter.toLowerCase();
  if (f.includes("seda") || f.includes("essên") || f.includes("essen")) return Icons.drop;
  if (f.includes("pod")) return Icons.device;
  if (f.includes("descart")) return Icons.device;
  if (f.includes("acess") || f.includes("usb") || f.includes("cabo")) return Icons.plug;
  if (f.includes("disposit")) return Icons.device;
  if (f.includes("piteira") || f.includes("dichav") || f.includes("bandeja")) return Icons.box;
  if (f.includes("espet") || f.includes("bebida") || f.includes("combo")) return Icons.bag;
  if (f.includes("mascul") || f.includes("femin") || f.includes("unissex") || f.includes("kit"))
    return Icons.drop;
  return Icons.layers;
}

function filtersForDepartment(department: string) {
  const dept = departments.find((d) => d.slug === department);
  return (dept?.filters ?? []).filter((f) => f !== "Todos");
}

export default function GestaoEstoquePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("todos");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/gestao/estoque", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { products?: Product[] };
    setProducts(data.products ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const niches = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const key = p.filter || "Outros";
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [products]);

  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      for (const n of niches) {
        if (next[n.name] === undefined) next[n.name] = true;
      }
      return next;
    });
  }, [niches]);

  const searched = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query) ||
        p.department.toLowerCase().includes(query) ||
        p.filter.toLowerCase().includes(query),
    );
  }, [products, q]);

  const visible = useMemo(() => {
    if (tab === "todos") return searched;
    return searched.filter((p) => (p.filter || "Outros") === tab);
  }, [searched, tab]);

  const groups = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of visible) {
      const key = p.filter || "Outros";
      const list = map.get(key) ?? [];
      list.push(p);
      map.set(key, list);
    }
    return [...map.entries()]
      .map(([name, items]) => ({
        name,
        items: items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [visible]);

  async function patch(id: string, body: Record<string, unknown>) {
    setSaving(id);
    try {
      const res = await fetch("/api/gestao/estoque", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      });
      if (res.ok) await load();
    } finally {
      setSaving(null);
    }
  }

  function toggleGroup(name: string) {
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  return (
    <GestaoShell
      title="Estoque"
      subtitle="Quantidades e preços alimentam a loja em tempo real."
    >
      <div className="gestao-estoque-toolbar">
        <label className="gestao-search">
          <Icons.search />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar produto..."
          />
        </label>
        <span className="gestao-count-pill">
          {visible.length} ite{visible.length === 1 ? "m" : "ns"}
        </span>
      </div>

      <div className="gestao-cat-bar">
        <button
          type="button"
          className={`gestao-cat-tab${tab === "todos" ? " is-active" : ""}`}
          onClick={() => setTab("todos")}
        >
          <Icons.layers />
          Todos ({products.length})
        </button>
        {niches.map((n) => {
          const Icon = nicheIcon(n.name);
          return (
            <button
              key={n.name}
              type="button"
              className={`gestao-cat-tab${tab === n.name ? " is-active" : ""}`}
              onClick={() => {
                setTab(n.name);
                setOpenGroups((prev) => ({ ...prev, [n.name]: true }));
              }}
            >
              <Icon />
              {n.name} ({n.count})
            </button>
          );
        })}
      </div>

      <div className="gestao-estoque-panel">
        <div className="gestao-estoque-head">
          <span>Nome do produto</span>
          <span>Nicho</span>
          <span>Preço</span>
          <span>Estoque</span>
          <span>Ajuste</span>
          <span>Status</span>
        </div>

        <div className="gestao-estoque-groups">
          {groups.map((group) => {
            const open = openGroups[group.name] !== false;
            const Lead = nicheIcon(group.name);
            return (
              <div key={group.name} className="gestao-estoque-group">
                <button
                  type="button"
                  className="gestao-group-toggle"
                  onClick={() => toggleGroup(group.name)}
                >
                  <Lead className="lead" />
                  <span className="gestao-group-title">{group.name}</span>
                  <span className="gestao-group-count">
                    {group.items.length} ite
                    {group.items.length === 1 ? "m" : "ns"}
                  </span>
                  {open ? (
                    <Icons.chevronUp className="gestao-group-chevron" />
                  ) : (
                    <Icons.chevronDown className="gestao-group-chevron" />
                  )}
                </button>

                {open
                  ? group.items.map((p) => (
                      <ProductRow
                        key={p.id}
                        product={p}
                        saving={saving === p.id}
                        focused={focusId === p.id}
                        onFocus={() => setFocusId(p.id)}
                        onBlurField={() => setFocusId(null)}
                        onPatch={(body) => void patch(p.id, body)}
                      />
                    ))
                  : null}
              </div>
            );
          })}
          {!groups.length ? (
            <p className="gestao-empty">Nenhum produto neste filtro.</p>
          ) : null}
        </div>
      </div>
    </GestaoShell>
  );
}

function ProductRow({
  product: p,
  saving,
  focused,
  onFocus,
  onBlurField,
  onPatch,
}: {
  product: Product;
  saving: boolean;
  focused: boolean;
  onFocus: () => void;
  onBlurField: () => void;
  onPatch: (body: Record<string, unknown>) => void;
}) {
  const nicheOptions = useMemo(() => {
    const fromDept = filtersForDepartment(p.department);
    if (fromDept.includes(p.filter) || !p.filter) return fromDept;
    return [...fromDept, p.filter];
  }, [p.department, p.filter]);

  let thumb: ReactNode;
  if (p.image) {
    thumb = (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.image} alt="" className="gestao-estoque-thumb" />
    );
  } else {
    thumb = (
      <span className="gestao-estoque-thumb-fallback">
        <Icons.bag />
      </span>
    );
  }

  return (
    <div className="gestao-estoque-row">
      <div className="gestao-estoque-name">
        {thumb}
        <label
          className={`gestao-edit-field${focused ? " is-focus" : ""}`}
        >
          <input
            defaultValue={p.name}
            key={`${p.id}-name-${p.name}`}
            onFocus={onFocus}
            onBlur={(e) => {
              onBlurField();
              const name = e.target.value.trim();
              if (name && name !== p.name) onPatch({ name });
            }}
          />
          <Icons.pencil className="pencil" />
        </label>
      </div>

      <div>
        <label className="gestao-edit-field gestao-nicho-field">
          <select
            value={p.filter}
            onChange={(e) => {
              const filter = e.target.value;
              if (filter !== p.filter) onPatch({ filter });
            }}
            aria-label="Nicho"
          >
            {nicheOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="gestao-edit-field gestao-price-field">
        <input
          defaultValue={money(p.price)}
          key={`${p.id}-price-${p.price}`}
          onBlur={(e) => {
            const raw = e.target.value
              .replace(/[^\d,.-]/g, "")
              .replace(/\./g, "")
              .replace(",", ".");
            const price = Number(raw);
            if (Number.isFinite(price) && price !== p.price) {
              onPatch({ price });
            } else {
              e.target.value = money(p.price);
            }
          }}
          aria-label={`Preço ${money(p.price)}`}
        />
      </div>

      <div
        className={`gestao-stock-num${p.stock <= 5 ? " is-low" : ""}`}
      >
        {p.stock}
      </div>

      <div className="gestao-adjust">
        <button
          type="button"
          disabled={saving}
          onClick={() => onPatch({ delta: -1 })}
          aria-label="Diminuir estoque"
        >
          −
        </button>
        <input
          type="number"
          defaultValue={p.stock}
          key={`${p.id}-stock-${p.stock}`}
          disabled={saving}
          onBlur={(e) => {
            const stock = Math.floor(Number(e.target.value));
            if (Number.isFinite(stock) && stock !== p.stock) {
              onPatch({ stock });
            }
          }}
          aria-label="Ajuste de estoque"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => onPatch({ delta: 1 })}
          aria-label="Aumentar estoque"
        >
          +
        </button>
      </div>

      <button
        type="button"
        className={`gestao-active-btn${p.active ? " is-on" : " is-off"}`}
        onClick={() => onPatch({ active: !p.active })}
      >
        {p.active ? (
          <>
            <Icons.check />
            Ativo
          </>
        ) : (
          "Inativo"
        )}
      </button>
    </div>
  );
}
