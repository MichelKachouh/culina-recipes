import { useState, type FormEvent } from 'react'
import { ArrowLeft, ShoppingBasket, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { readShoppingList, storeShoppingList, type ShoppingItem } from '../features/shopping/shoppingRepository'
import { Header, type ThemeProps } from '../components/ui'

export function ShoppingPage({
  count,
  theme,
  toggleTheme,
}: { count: number } & ThemeProps) {
  const [items, setItems] = useState<ShoppingItem[]>(readShoppingList);
  const [draft, setDraft] = useState("");
  const updateItems = (next: ShoppingItem[]) =>
    setItems(storeShoppingList(next));
  const addCustom = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    updateItems([
      ...items,
      {
        id: `custom-${Date.now()}`,
        text: draft.trim(),
        recipeName: "Other",
        checked: false,
      },
    ]);
    setDraft("");
  };
  const groups = Object.entries(
    items.reduce<Record<string, ShoppingItem[]>>(
      (all, item) => ({
        ...all,
        [item.recipeName]: [...(all[item.recipeName] ?? []), item],
      }),
      {},
    ),
  );
  return (
    <>
      <Header count={count} theme={theme} toggleTheme={toggleTheme} />
      <main className="utility-page">
        <Link className="back" to="/">
          <ArrowLeft size={17} /> Back to recipes
        </Link>
        <section className="utility-panel">
          <div className="utility-title">
            <div>
              <p className="section-label">PLAN YOUR SHOP</p>
              <h1>Shopping list</h1>
              <p>Ingredients from every recipe, together in one place.</p>
            </div>
            {items.some((item) => item.checked) && (
              <button
                onClick={() =>
                  updateItems(items.filter((item) => !item.checked))
                }
              >
                Clear checked
              </button>
            )}
          </div>
          <form className="quick-add" onSubmit={addCustom}>
            <input
              aria-label="Add shopping item"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Add another item…"
            />
            <button className="primary">Add</button>
          </form>
          {items.length === 0 ? (
            <div className="state">
              <div className="state-icon">
                <ShoppingBasket />
              </div>
              <h2>Your list is ready.</h2>
              <p>Add ingredients from any recipe, or type an item above.</p>
            </div>
          ) : (
            <div className="shopping-groups">
              {groups.map(([group, groupItems]) => (
                <section key={group}>
                  <h2>{group}</h2>
                  {groupItems?.map((item) => (
                    <label
                      className={item.checked ? "checked" : ""}
                      key={item.id}
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() =>
                          updateItems(
                            items.map((current) =>
                              current.id === item.id
                                ? { ...current, checked: !current.checked }
                                : current,
                            ),
                          )
                        }
                      />
                      <span>{item.text}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${item.text}`}
                        onClick={() =>
                          updateItems(
                            items.filter((current) => current.id !== item.id),
                          )
                        }
                      >
                        <X size={15} />
                      </button>
                    </label>
                  ))}
                </section>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
